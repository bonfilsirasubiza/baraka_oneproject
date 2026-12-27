package rw.baraka.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.auth.AuthUser;
import rw.baraka.common.ApiException;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Audit;
import rw.baraka.common.Db;
import rw.baraka.common.Hashing;
import rw.baraka.notify.EmailPolicy;
import rw.baraka.notify.Notify;

/** Users, roles, expense approval, settings and audit log. */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
    public record NewUser(@NotBlank @Email String email, @NotBlank @Size(min = 10, max = 72) String password,
                          @NotBlank String fullName, String phone, List<String> roles, String confirmPassword) {
    }

    public record Status(@NotBlank String status) {
    }

    public record Roles(List<String> roles, @NotBlank String confirmPassword) {
    }

    public record Permissions(List<String> permissions, @NotBlank String confirmPassword) {
    }

    public record NewRole(@NotBlank String code, @NotBlank String name) {
    }

    public record Decision(boolean approve) {
    }

    public record UpdateUser(@NotBlank @Size(max = 100) String fullName, @NotBlank @Email String email, String phone) {
    }

    public record PasswordReset(@NotBlank @Size(min = 10, max = 72) String password) {
    }

    private final Db db;
    private final Audit audit;
    private final PasswordEncoder encoder;
    private final Notify notify;
    private final EmailPolicy policy;

    public AdminController(Db db, Audit audit, PasswordEncoder encoder, Notify notify, EmailPolicy policy) {
        this.db = db;
        this.audit = audit;
        this.encoder = encoder;
        this.notify = notify;
        this.policy = policy;
    }

    private String roleOf(long userId) {
        List<String> codes = db.list("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?", userId)
                .stream().map(m -> String.valueOf(m.get("code"))).toList();
        return codes.contains("SUPER_ADMIN") ? "SUPER_ADMIN" : codes.contains("ADMIN") ? "ADMIN" : "CUSTOMER";
    }

    private String newToken(long userId, String purpose) {
        String token = Hashing.randomToken();
        db.update("INSERT INTO user_tokens(token_hash,user_id,purpose,expires_at) VALUES(?,?,?,now()+interval '1 hour')",
                Hashing.sha256(token), userId, purpose);
        return token;
    }

    @GetMapping("/users")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    public ApiResponse<Map<String, Object>> users(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String role, @RequestParam(defaultValue = "") String status,
            @RequestParam(defaultValue = "id") String sort, @RequestParam(defaultValue = "desc") String dir,
            @RequestParam(defaultValue = "0") int page) {
        String like = "%" + q.trim() + "%";
        List<Object> args = new ArrayList<>(List.of(like, like, like));
        String from = "FROM users u WHERE (u.email ILIKE ? OR u.full_name ILIKE ? OR coalesce(u.phone,'') ILIKE ?)";
        if (!role.isBlank()) {
            from += " AND EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.code=?)";
            args.add(role);
        }
        if (!status.isBlank()) {
            from += " AND u.status=?";
            args.add(status);
        }
        String order = switch (sort) {
            case "fullName" -> "u.full_name";
            case "email" -> "u.email";
            case "phone" -> "u.phone";
            case "status" -> "u.status";
            case "createdAt" -> "u.created_at";
            default -> "u.id";
        };
        order += dir.equals("asc") ? " ASC NULLS LAST" : " DESC NULLS LAST";
        return ApiResponse.ok(db.page("SELECT u.id,u.email,u.full_name,u.phone,u.status,u.created_at,(SELECT string_agg(r.code, ',') FROM user_roles ur "
                + "JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id) AS roles", from, order, page, 20, args));
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Transactional
    public ApiResponse<Void> deleteUser(@PathVariable long id, @AuthenticationPrincipal AuthUser actor) {
        if (id == actor.id()) throw ApiException.bad("You cannot delete your own account");
        protect(id, actor);
        if (isSuperAdminUser(id)) ensureAnotherSuperAdmin(id);
        Map<String, Object> before = db.one("SELECT id,email,status,full_name FROM users WHERE id=?", id);
        db.update("UPDATE users SET status='DEACTIVATED', token_version=token_version+1, updated_at=now() WHERE id=?", id);
        db.update("DELETE FROM refresh_tokens WHERE user_id=?", id);
        audit.log(actor.id(), "DELETE", "user", id, before, Map.of("status", "DEACTIVATED"));
        String email = String.valueOf(before.get("email"));
        Notify.Event e = notify.event("USER_DELETED", Notify.Actor.of(actor), "User deleted: " + email)
                .status("DEACTIVATED").link("/admin/users").row("Account", email)
                .oldNew("Status", before.get("status"), "DEACTIVATED");
        notify.adminActor(e, "User deleted: " + email, "You deleted (deactivated) a user account.");
        notify.user(notify.event("ACCOUNT_DEACTIVATED", Notify.Actor.of(actor), "Account deactivated by an administrator")
                        .row("Account", email),
                id, String.valueOf(before.get("fullName")), email, roleOf(id),
                "Your BARAKA account was deactivated", "An administrator deactivated your account. You can no longer sign in.");
        return ApiResponse.done("User deleted. The account is deactivated and its history is kept.");
    }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Transactional
    public ApiResponse<Void> updateUser(@PathVariable long id, @Valid @RequestBody UpdateUser r, @AuthenticationPrincipal AuthUser actor) {
        protect(id, actor);
        if (r.phone() != null && !r.phone().isBlank() && !r.phone().trim().matches("^\\+2507[0-9]{8}$")) {
            throw ApiException.bad("Phone must use the format +2507XXXXXXXX");
        }
        String newEmail = policy.require(r.email());
        Map<String, Object> before = db.one("SELECT id,email,full_name,phone FROM users WHERE id=?", id);
        String oldEmail = String.valueOf(before.get("email"));
        boolean emailChanged = !newEmail.equalsIgnoreCase(oldEmail);
        if (emailChanged) {
            Long taken = db.value(Long.class, "SELECT count(*) FROM users WHERE id<>? AND (lower(email)=? OR lower(pending_email)=?)",
                    id, newEmail, newEmail);
            if (taken != null && taken > 0) throw ApiException.bad("An account with this email already exists");
        }
        db.update("UPDATE users SET full_name=?,email=?,phone=?,pending_email=NULL,"
                + "email_verified=CASE WHEN lower(email)=? THEN email_verified ELSE false END,updated_at=now() WHERE id=?",
                r.fullName().trim(), newEmail, r.phone() == null || r.phone().isBlank() ? null : r.phone().trim(), newEmail, id);
        audit.log(actor.id(), "UPDATE", "user", id, before, Map.of("fullName", r.fullName().trim(), "email", newEmail));
        String name = r.fullName().trim();
        Notify.Event e = notify.event("USER_UPDATED", Notify.Actor.of(actor), "User updated: " + oldEmail)
                .link("/admin/users").row("User", name).row("Email", newEmail)
                .oldNew("Full name", before.get("fullName"), name)
                .oldNew("Email", oldEmail, newEmail)
                .oldNew("Phone", before.get("phone"), r.phone());
        if (emailChanged) e.status("PENDING VERIFICATION");
        notify.adminActor(e, "User updated: " + oldEmail, "You changed a user account.");
        if (emailChanged) {
            db.update("DELETE FROM refresh_tokens WHERE user_id=?", id);
            db.update("UPDATE user_tokens SET used_at=now() WHERE user_id=? AND used_at IS NULL", id);
            String token = newToken(id, "VERIFY");
            Map<String, String> details = new LinkedHashMap<>();
            details.put("Name", name);
            details.put("New email", newEmail);
            notify.sendSensitive("EMAIL_CHANGED_BY_ADMIN", id, newEmail, "Verify your new BARAKA email",
                    "BARAKA changed the email on your account. Confirm this address to sign in again. This link works for one hour.",
                    details, "/verify?token=" + token, "Verify my email");
            notify.customer(e, id, name, oldEmail, "Your BARAKA sign-in email was changed",
                    "An administrator changed the email on your account. The new address must be verified before you can sign in again.");
        } else {
            notify.customer(e, id, name, newEmail, "Your BARAKA profile was updated", "An administrator updated your account details.");
        }
        return ApiResponse.done("User updated");
    }

    @PostMapping("/users/{id}/reset-password")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Transactional
    public ApiResponse<Void> resetPassword(@PathVariable long id, @Valid @RequestBody PasswordReset r, @AuthenticationPrincipal AuthUser actor) {
        protect(id, actor);
        int n = db.update("UPDATE users SET password_hash=?, token_version=token_version+1, failed_logins=0, locked_until=NULL, updated_at=now() WHERE id=?",
                encoder.encode(r.password()), id);
        if (n == 0) throw ApiException.notFound();
        db.update("DELETE FROM refresh_tokens WHERE user_id=?", id);
        Map<String, Object> before = db.one("SELECT email,full_name FROM users WHERE id=?", id);
        audit.log(actor.id(), "PASSWORD_RESET_BY_ADMIN", "user", id, before, null);
        String email = String.valueOf(before.get("email"));
        Notify.Event e = notify.event("PASSWORD_RESET_BY_ADMIN", Notify.Actor.of(actor), "Password reset by an administrator for " + email)
                .status("RESET").link("/admin/users").row("Account", email);
        notify.adminActor(e, "Password reset for " + email, "You reset a user password.");
        notify.user(e, id, String.valueOf(before.get("fullName")), email, roleOf(id), "Your BARAKA password was reset",
                "An administrator set a new password for your account. Sign in with the new password you were given, then change it. Passwords are never sent by email.");
        return ApiResponse.done("Password reset. The user must sign in with the new password");
    }

    @PostMapping("/users")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Transactional
    public ApiResponse<Void> createUser(@Valid @RequestBody NewUser r, @AuthenticationPrincipal AuthUser actor) {
        String email = policy.require(r.email());
        Long exists = db.value(Long.class, "SELECT count(*) FROM users WHERE lower(email)=? OR lower(pending_email)=?", email, email);
        if (exists != null && exists > 0) throw ApiException.bad("An account with this email already exists");
        Long id = db.value(Long.class, "INSERT INTO users(email,password_hash,full_name,phone) VALUES(?,?,?,?) RETURNING id",
                email, encoder.encode(r.password()), r.fullName().trim(),
                r.phone() == null || r.phone().isBlank() ? null : r.phone());
        List<String> roles = r.roles() == null || r.roles().isEmpty() ? List.of("CUSTOMER") : r.roles();
        if (!roles.equals(List.of("CUSTOMER"))) {
            if (!actor.can("ROLE_MANAGE")) throw ApiException.forbidden();
            reauthenticate(actor, r.confirmPassword());
        }
        assign(id, roles, actor);
        audit.log(actor.id(), "CREATE", "user", id, null, Map.of("email", email, "roles", roles));
        String token = newToken(id, "VERIFY");
        Map<String, String> details = new LinkedHashMap<>();
        details.put("Name", r.fullName().trim());
        details.put("Email", email);
        details.put("Roles", String.join(", ", roles));
        notify.sendSensitive("ACCOUNT_CREATED", id, email, "Activate your BARAKA account",
                "BARAKA created an account for you. Confirm your email address to sign in. This link works for one hour.",
                details, "/verify?token=" + token, "Verify my email");
        Notify.Event e = notify.event("USER_CREATED", Notify.Actor.of(actor), "User created: " + email)
                .status("PENDING VERIFICATION").link("/admin/users").row("User", r.fullName().trim())
                .row("Email", email).row("Roles", String.join(", ", roles));
        notify.adminActor(e, "User created: " + email, "You created a user. A verification link was sent to the new user.");
        return ApiResponse.done("User created. A verification link was sent to the new user.");
    }

    @PutMapping("/users/{id}/status")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Transactional
    public ApiResponse<Void> status(@PathVariable long id, @Valid @RequestBody Status s, @AuthenticationPrincipal AuthUser actor) {
        if (id == actor.id()) throw ApiException.bad("You cannot change your own status");
        if (!"ACTIVE".equals(s.status()) && isSuperAdminUser(id)) ensureAnotherSuperAdmin(id);
        protect(id, actor);
        Map<String, Object> before = db.one("SELECT status,email,full_name FROM users WHERE id=?", id);
        db.update("UPDATE users SET status=?, token_version=token_version+1, updated_at=now() WHERE id=?", s.status(), id);
        db.update("DELETE FROM refresh_tokens WHERE user_id=?", id);
        audit.log(actor.id(), "STATUS_CHANGE", "user", id, before, s);
        String email = String.valueOf(before.get("email"));
        Notify.Event e = notify.event("STATUS_CHANGE", Notify.Actor.of(actor), "Account status changed for " + email)
                .status(s.status()).link("/admin/users").row("Account", email)
                .oldNew("Status", before.get("status"), s.status());
        notify.adminActor(e, "User status changed: " + email, "You changed an account status.");
        notify.user(notify.event("STATUS_CHANGE", Notify.Actor.of(actor), "Account status changed by an administrator")
                        .status(s.status()).row("Account", email).oldNew("Status", before.get("status"), s.status()),
                id, String.valueOf(before.get("fullName")), email, roleOf(id),
                "Your BARAKA account status changed", "Your account status is now " + s.status().replace('_', ' ') + ".");
        return ApiResponse.done("Status updated");
    }

    @PutMapping("/users/{id}/roles")
    @PreAuthorize("hasAuthority('ROLE_MANAGE')")
    @Transactional
    public ApiResponse<Void> roles(@PathVariable long id, @Valid @RequestBody Roles r, @AuthenticationPrincipal AuthUser actor) {
        if (id == actor.id()) throw ApiException.bad("You cannot change your own roles");
        reauthenticate(actor, r.confirmPassword());
        protect(id, actor);
        List<String> newRoles = r.roles() == null ? List.of() : r.roles();
        if (isSuperAdminUser(id) && !newRoles.contains("SUPER_ADMIN")) ensureAnotherSuperAdmin(id);
        List<Object> before = db.list("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?", id)
                .stream().map(m -> m.get("code")).toList();
        db.update("DELETE FROM user_roles WHERE user_id=?", id);
        assign(id, r.roles(), actor);
        audit.log(actor.id(), "ROLE_CHANGE", "user", id, before, r.roles());
        Map<String, Object> target = db.one("SELECT email,full_name FROM users WHERE id=?", id);
        String email = String.valueOf(target.get("email"));
        Notify.Event e = notify.event("ROLE_CHANGE", Notify.Actor.of(actor), "Roles changed for " + email)
                .link("/admin/users").row("Account", email).oldNew("Roles", before, newRoles);
        notify.adminActor(e, "User roles changed: " + email, "You changed the roles of a user.");
        notify.user(notify.event("ROLE_CHANGE", Notify.Actor.of(actor), "Account roles changed by an administrator")
                        .link("/admin/users").row("Account", email).oldNew("Roles", before, newRoles),
                id, String.valueOf(target.get("fullName")), email, roleOf(id),
                "Your BARAKA roles changed", "Your account roles are now: " + String.join(", ", newRoles) + ".");
        return ApiResponse.done("Roles updated");
    }

    @GetMapping("/roles")
    @PreAuthorize("hasAnyAuthority('ROLE_MANAGE','USER_MANAGE')")
    public ApiResponse<Map<String, Object>> roleList() {
        return ApiResponse.ok(Map.of(
                "roles", db.list("SELECT r.id,r.code,r.name,r.system,coalesce(string_agg(rp.permission, ','),'') AS permissions FROM roles r "
                        + "LEFT JOIN role_permissions rp ON rp.role_id=r.id WHERE r.code IN ('SUPER_ADMIN','ADMIN','CUSTOMER') GROUP BY r.id ORDER BY r.id"),
                "permissions", db.list("SELECT code,description FROM permissions ORDER BY code")));
    }

    @PostMapping("/roles")
    @PreAuthorize("hasAuthority('ROLE_MANAGE')")
    public ApiResponse<Void> newRole(@Valid @RequestBody NewRole r, @AuthenticationPrincipal AuthUser actor) {
        throw ApiException.bad("Custom roles are disabled. The platform has three roles: Super Admin, Admin and Customer.");
    }

    @DeleteMapping("/roles/{id}")
    @PreAuthorize("hasAuthority('ROLE_MANAGE')")
    @Transactional
    public ApiResponse<Void> deleteRole(@PathVariable long id, @AuthenticationPrincipal AuthUser actor) {
        Map<String, Object> role = db.one("SELECT code,system FROM roles WHERE id=?", id);
        if (Boolean.TRUE.equals(role.get("system"))) throw ApiException.bad("System roles cannot be deleted");
        Long used = db.value(Long.class, "SELECT count(*) FROM user_roles WHERE role_id=?", id);
        if (used != null && used > 0) throw ApiException.bad("This role is assigned to users. Remove it from them first");
        db.update("DELETE FROM roles WHERE id=?", id);
        audit.log(actor.id(), "DELETE", "role", id, role, null);
        notify.adminActor(notify.event("ROLE_DELETE", Notify.Actor.of(actor), "Role deleted: " + role.get("code"))
                        .status("DELETED").link("/admin/users").row("Role", String.valueOf(role.get("code"))),
                "Role deleted: " + role.get("code"), "You deleted a role.");
        return ApiResponse.done("Role deleted");
    }

    @PutMapping("/roles/{id}/permissions")
    @PreAuthorize("hasAuthority('ROLE_MANAGE')")
    @Transactional
    public ApiResponse<Void> permissions(@PathVariable long id, @Valid @RequestBody Permissions p, @AuthenticationPrincipal AuthUser actor) {
        reauthenticate(actor, p.confirmPassword());
        Map<String, Object> role = db.one("SELECT code FROM roles WHERE id=?", id);
        if ("SUPER_ADMIN".equals(role.get("code"))) throw ApiException.bad("The Super Admin role cannot be edited");
        if (actor.roles().contains((String) role.get("code"))) throw ApiException.bad("You cannot edit your own role");
        if (!p.permissions().stream().allMatch(actor::can)) throw ApiException.forbidden();
        List<Object> before = db.list("SELECT permission FROM role_permissions WHERE role_id=? ORDER BY permission", id)
                .stream().map(m -> m.get("permission")).toList();
        db.update("DELETE FROM role_permissions WHERE role_id=?", id);
        p.permissions().forEach(x -> db.update("INSERT INTO role_permissions VALUES(?,?)", id, x));
        audit.log(actor.id(), "PERMISSION_CHANGE", "role", id, before, p.permissions());
        notify.adminActor(notify.event("PERMISSION_CHANGE", Notify.Actor.of(actor),
                        "Permissions changed for role " + role.get("code"))
                        .link("/admin/users").row("Role", String.valueOf(role.get("code")))
                        .oldNew("Permissions", before, p.permissions()),
                "Permissions changed: " + role.get("code"), "You changed the permissions of a role.");
        return ApiResponse.done("Permissions updated");
    }

    @PostMapping("/expenses/{id}/decision")
    @PreAuthorize("hasAuthority('EXPENSE_APPROVE')")
    @Transactional
    public ApiResponse<Void> expense(@PathVariable long id, @RequestBody Decision d, @AuthenticationPrincipal AuthUser actor) {
        int n = db.update("UPDATE expenses SET status=?, approved_by=? WHERE id=? AND status='PENDING' AND (created_by IS DISTINCT FROM ? OR ?)",
                d.approve() ? "APPROVED" : "REJECTED", actor.id(), id, actor.id(), actor.isSuperAdmin());
        if (n == 0) throw ApiException.bad("Already decided, or you created this expense");
        audit.log(actor.id(), d.approve() ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED", "expense", id, null, null);
        Map<String, Object> exp = db.one("SELECT category,amount,created_by FROM expenses WHERE id=?", id);
        String status = d.approve() ? "APPROVED" : "REJECTED";
        Notify.Event e = notify.event(d.approve() ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED", Notify.Actor.of(actor),
                        "Expense " + status.toLowerCase() + ": " + exp.get("category"))
                .status(status).link("/admin/manage/expenses").row("Expense", String.valueOf(exp.get("category")))
                .row("Amount", "RWF " + exp.get("amount")).oldNew("Status", "PENDING", status);
        notify.adminActor(e, "Expense " + status.toLowerCase(), "You decided on an expense.");
        if (exp.get("createdBy") != null && ((Number) exp.get("createdBy")).longValue() != actor.id()) {
            notify.byUserId(e, exp.get("createdBy"), "Your expense was " + status.toLowerCase(),
                    "An expense you created was " + status.toLowerCase() + ".");
        }
        return ApiResponse.done("Saved");
    }

    @GetMapping("/settings")
    @PreAuthorize("hasAuthority('SYSTEM_SETTINGS_MANAGE')")
    public ApiResponse<List<Map<String, Object>>> settings() {
        return ApiResponse.ok(db.list("SELECT key,value,description FROM system_settings ORDER BY key"));
    }

    @PutMapping("/settings")
    @PreAuthorize("hasAuthority('SYSTEM_SETTINGS_MANAGE')")
    @Transactional
    public ApiResponse<Void> saveSettings(@RequestBody Map<String, String> values, @AuthenticationPrincipal AuthUser actor) {
        if (values == null) throw ApiException.bad("Nothing to save");
        Map<String, String> oldValues = new LinkedHashMap<>();
        Map<String, String> newValues = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : values.entrySet()) {
            String k = entry.getKey();
            String v = entry.getValue() == null ? "" : entry.getValue().trim();
            Long exists = db.value(Long.class, "SELECT count(*) FROM system_settings WHERE key=?", k);
            if (exists == null || exists == 0) throw ApiException.bad("Unknown setting: " + k);
            if (v.length() > 500) throw ApiException.bad(k + " is too long");
            if ((k.equals("vat_rate") || k.equals("reservation_minutes")) && !v.matches("[0-9]{1,4}")) {
                throw ApiException.bad(k + " must be a whole number");
            }
            if ((k.equals("business_phone") || k.equals("whatsapp_number")) && !v.isEmpty() && !v.matches("^\\+2507[0-9]{8}$")) {
                throw ApiException.bad((k.equals("business_phone") ? "Business phone" : "WhatsApp number") + " must use the format +2507XXXXXXXX");
            }
            if (k.equals("business_email") && !v.isEmpty() && !v.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
                throw ApiException.bad("Enter a valid business email, for example info@baraka.rw");
            }
            if (k.startsWith("social_") && !v.isEmpty() && !v.matches("^https?://[^\\s]+$")) {
                throw ApiException.bad(k + " must start with http:// or https://");
            }
            Map<String, Object> before = db.one("SELECT value FROM system_settings WHERE key=?", k);
            db.update("UPDATE system_settings SET value=? WHERE key=?", v, k);
            audit.log(actor.id(), "SETTING_CHANGE", "setting", k, before, v);
            if (!v.equals(String.valueOf(before.get("value")))) {
                oldValues.put(k, String.valueOf(before.get("value")));
                newValues.put(k, v);
            }
        }
        if (!oldValues.isEmpty()) {
            Notify.Event e = notify.event("SETTING_CHANGE", Notify.Actor.of(actor), "System settings updated")
                    .link("/admin/settings");
            oldValues.forEach((k, oldV) -> e.oldNew(k, oldV, newValues.get(k)));
            notify.adminActor(e, "System settings updated", "You changed system settings.");
        }
        return ApiResponse.done("Settings saved");
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAuthority('ROLE_MANAGE') and hasAuthority('AUDIT_LOG_READ')")
    public ApiResponse<Map<String, Object>> auditLogs(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String action, @RequestParam(defaultValue = "") String entity,
            @RequestParam(required = false) String from, @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "0") int page) {
        StringBuilder where = new StringBuilder("FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (!q.isBlank()) {
            where.append(" AND (coalesce(u.email,'') ILIKE ? OR coalesce(u.full_name,'') ILIKE ? OR a.action ILIKE ? OR a.entity ILIKE ? "
                    + "OR coalesce(a.after_value,'') ILIKE ? OR coalesce(a.before_value,'') ILIKE ? OR coalesce(a.entity_id,'') ILIKE ?)");
            String like = "%" + q.trim() + "%";
            for (int i = 0; i < 7; i++) args.add(like);
        }
        if (!action.isBlank()) {
            where.append(" AND a.action ILIKE ?");
            args.add("%" + action.trim() + "%");
        }
        if (!entity.isBlank()) {
            where.append(" AND a.entity ILIKE ?");
            args.add("%" + entity.trim() + "%");
        }
        if (from != null && !from.isBlank()) {
            where.append(" AND (a.created_at AT TIME ZONE 'Africa/Kigali')::date >= ?::date");
            args.add(from);
        }
        if (to != null && !to.isBlank()) {
            where.append(" AND (a.created_at AT TIME ZONE 'Africa/Kigali')::date <= ?::date");
            args.add(to);
        }
        return ApiResponse.ok(db.page("SELECT a.id,a.created_at,u.email AS actor,a.action,a.entity,a.entity_id,a.before_value,a.after_value",
                where.toString(), "a.id DESC", page, 30, args));
    }

    private void reauthenticate(AuthUser actor, String password) {
        String hash = db.value(String.class, "SELECT password_hash FROM users WHERE id=?", actor.id());
        if (password == null || !encoder.matches(password, hash)) throw ApiException.bad("Your password is incorrect");
    }

    /** Only a Super Admin may touch a Super Admin account. */
    private void protect(long targetId, AuthUser actor) {
        if (isSuperAdminUser(targetId) && !actor.isSuperAdmin()) throw ApiException.forbidden();
    }

    private boolean isSuperAdminUser(long targetId) {
        Long n = db.value(Long.class, "SELECT count(*) FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=? AND r.code='SUPER_ADMIN'", targetId);
        return n != null && n > 0;
    }

    /** The shop must always keep at least one active Super Admin. */
    private void ensureAnotherSuperAdmin(long targetId) {
        Long n = db.value(Long.class, "SELECT count(*) FROM user_roles ur JOIN roles r ON r.id=ur.role_id JOIN users u ON u.id=ur.user_id "
                + "WHERE r.code='SUPER_ADMIN' AND ur.user_id<>? AND u.status='ACTIVE'", targetId);
        if (n == null || n == 0) throw ApiException.bad("You cannot remove the last active Super Admin");
    }

    /** The platform has exactly three roles. */
    private static final List<String> FIXED_ROLES = List.of("SUPER_ADMIN", "ADMIN", "CUSTOMER");

    private void assign(long userId, List<String> roles, AuthUser actor) {
        for (String code : roles) {
            if (!FIXED_ROLES.contains(code)) {
                throw ApiException.bad("This platform has three roles: Super Admin, Admin and Customer");
            }
            if (code.equals("SUPER_ADMIN") && !actor.isSuperAdmin()) throw ApiException.forbidden();
            if (db.update("INSERT INTO user_roles SELECT ?, id FROM roles WHERE code=?", userId, code) == 0) {
                throw ApiException.bad("Unknown role " + code);
            }
        }
    }
}
