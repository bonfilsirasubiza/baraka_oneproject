package rw.baraka.notify;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.auth.AuthUser;
import rw.baraka.common.ApiException;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Audit;
import rw.baraka.common.Db;
import rw.baraka.common.Hashing;

/** Profile, email change, notifications, and personal data access and deletion. */
@RestController
@RequestMapping("/api/v1/account")
public class AccountController {
    public record Profile(@NotBlank String fullName, @Pattern(regexp = "^\\+2507[0-9]{8}$") String phone, String district,
                          String address, boolean marketingConsent, boolean emailNotifications) {
    }

    public record EmailChange(@NotBlank @Email String newEmail, @NotBlank String password) {
    }

    public record Confirm(@NotBlank String password) {
    }

    private final Db db;
    private final Audit audit;
    private final PasswordEncoder encoder;
    private final Notify notify;
    private final EmailPolicy policy;

    public AccountController(Db db, Audit audit, PasswordEncoder encoder, Notify notify, EmailPolicy policy) {
        this.db = db;
        this.audit = audit;
        this.encoder = encoder;
        this.notify = notify;
        this.policy = policy;
    }

    @GetMapping
    public ApiResponse<Map<String, Object>> me(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(db.one("SELECT u.email,u.email_verified,u.pending_email,u.full_name,u.phone,u.marketing_consent,c.district,c.address,"
                + "coalesce(p.email_enabled,true) AS email_notifications FROM users u LEFT JOIN customer_profiles c ON c.user_id=u.id "
                + "LEFT JOIN notification_preferences p ON p.user_id=u.id WHERE u.id=?", user.id()));
    }

    @PutMapping
    @Transactional
    public ApiResponse<Void> update(@Valid @RequestBody Profile p, @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> before = db.one("SELECT full_name,phone,marketing_consent FROM users WHERE id=?", user.id());
        db.update("UPDATE users SET full_name=?, phone=?, marketing_consent=?, updated_at=now() WHERE id=?", p.fullName(), p.phone(), p.marketingConsent(), user.id());
        db.update("INSERT INTO customer_profiles(user_id,district,address) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET district=excluded.district, address=excluded.address",
                user.id(), p.district(), p.address());
        db.update("INSERT INTO notification_preferences VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET email_enabled=excluded.email_enabled", user.id(), p.emailNotifications());
        Notify.Event e = notify.event("PROFILE_UPDATED", Notify.Actor.of(user), "Profile details updated")
                .link("/account?tab=profile")
                .oldNew("Full name", before.get("fullName"), p.fullName())
                .oldNew("Phone", before.get("phone"), p.phone())
                .oldNew("Marketing consent", Boolean.TRUE.equals(before.get("marketingConsent")) ? "Yes" : "No", p.marketingConsent() ? "Yes" : "No")
                .row("District", p.district()).row("Address", p.address())
                .row("Email notifications", p.emailNotifications() ? "On" : "Off");
        notify.customer(e, user.id(), user.name(), user.email(), "Your BARAKA profile was updated",
                "Your profile details were changed from your account page.");
        return ApiResponse.done("Saved");
    }

    /** A new sign-in email is saved as pending until the link sent to it is opened. */
    @PutMapping("/email")
    @Transactional
    public ApiResponse<Void> changeEmail(@Valid @RequestBody EmailChange r, @AuthenticationPrincipal AuthUser user) {
        String currentHash = db.value(String.class, "SELECT password_hash FROM users WHERE id=?", user.id());
        if (!encoder.matches(r.password(), currentHash)) throw ApiException.bad("Your password is incorrect");
        String newEmail = policy.require(r.newEmail());
        Map<String, Object> me = db.one("SELECT email,full_name FROM users WHERE id=?", user.id());
        String oldEmail = String.valueOf(me.get("email"));
        if (newEmail.equalsIgnoreCase(oldEmail)) throw ApiException.bad("This is already your email address");
        Long taken = db.value(Long.class, "SELECT count(*) FROM users WHERE id<>? AND (lower(email)=? OR lower(pending_email)=?)",
                user.id(), newEmail, newEmail);
        if (taken != null && taken > 0) throw ApiException.bad("An account with this email already exists");
        db.update("UPDATE users SET pending_email=?, updated_at=now() WHERE id=?", newEmail, user.id());
        db.update("UPDATE user_tokens SET used_at=now() WHERE user_id=? AND purpose='CHANGE_EMAIL' AND used_at IS NULL", user.id());
        String token = Hashing.randomToken();
        db.update("INSERT INTO user_tokens(token_hash,user_id,purpose,expires_at) VALUES(?,?,?,now()+interval '1 hour')",
                Hashing.sha256(token), user.id(), "CHANGE_EMAIL");
        Map<String, String> details = new LinkedHashMap<>();
        details.put("Name", String.valueOf(me.get("fullName")));
        details.put("New email", newEmail);
        notify.sendSensitive("EMAIL_CHANGE", user.id(), newEmail, "Verify your new BARAKA email",
                "Confirm this new address to use it for sign-in. This link works for one hour. Your current email stays active until you confirm.",
                details, "/verify?token=" + token, "Verify my new email");
        Notify.Event e = notify.event("EMAIL_CHANGE_REQUESTED", Notify.Actor.of(user), "Email address change requested")
                .status("PENDING VERIFICATION").link("/account?tab=profile")
                .oldNew("Email", oldEmail, newEmail).row("New email", newEmail)
                .row("Notice", "A verification link was sent to the new address. The sign-in email does not change until it is confirmed.");
        notify.customer(e, user.id(), user.name(), oldEmail, "Your BARAKA sign-in email is being changed",
                "We received a request to change the email on your account. A confirmation link was sent to the new address. The change happens only after that link is opened.");
        return ApiResponse.done("Check your new inbox for the verification link.");
    }

    @GetMapping("/notifications")
    public ApiResponse<List<Map<String, Object>>> notifications(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(db.list("SELECT id,title,body,read,created_at FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 50", user.id()));
    }

    @PostMapping("/notifications/read")
    public ApiResponse<Void> read(@AuthenticationPrincipal AuthUser user) {
        db.update("UPDATE notifications SET read=true WHERE user_id=?", user.id());
        return ApiResponse.done("Marked as read");
    }

    @GetMapping("/export")
    public ApiResponse<Map<String, Object>> export(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(Map.of("profile", me(user).data(),
                "orders", db.list("SELECT number,status,total,created_at,contact_name,contact_phone,address FROM orders WHERE customer_id=?", user.id()),
                "serviceRequests", db.list("SELECT reference,status,details,created_at FROM service_requests WHERE customer_id=?", user.id()),
                "tickets", db.list("SELECT subject,status,created_at FROM support_tickets WHERE customer_id=?", user.id())));
    }

    /** Anonymises the account. Financial records are retained without the login identity. */
    @PostMapping("/delete")
    @Transactional
    public ApiResponse<Void> delete(@Valid @RequestBody Confirm c, @AuthenticationPrincipal AuthUser user) {
        if (!user.roles().equals(java.util.Set.of("CUSTOMER"))) throw ApiException.bad("Staff accounts are removed by an administrator");
        String hash = db.value(String.class, "SELECT password_hash FROM users WHERE id=?", user.id());
        if (!encoder.matches(c.password(), hash)) throw ApiException.bad("Your password is incorrect");
        String email = user.email();
        if (email == null) email = db.value(String.class, "SELECT email FROM users WHERE id=?", user.id());
        Notify.Event e = notify.event("ACCOUNT_DELETED", Notify.Actor.of(user), "Customer deleted their account")
                .status("DELETED").row("Account", email);
        notify.customer(e, user.id(), user.name(), email, "Your BARAKA account was deleted",
                "Your account was deleted and you can no longer sign in. Sales records are kept without your login identity.");
        db.update("UPDATE users SET email='deleted-'||id||'@invalid', full_name='Deleted user', phone=NULL, status='DEACTIVATED', "
                + "pending_email=NULL, marketing_consent=false, token_version=token_version+1 WHERE id=?", user.id());
        db.update("DELETE FROM customer_profiles WHERE user_id=?", user.id());
        db.update("DELETE FROM refresh_tokens WHERE user_id=?", user.id());
        audit.log(user.id(), "ACCOUNT_DELETED", "user", user.id(), null, null);
        return ApiResponse.done("Your account has been deleted");
    }

    @SuppressWarnings("unused")
    private static boolean changed(Object a, Object b) {
        return !Objects.equals(a == null ? null : String.valueOf(a), b == null ? null : String.valueOf(b));
    }
}
