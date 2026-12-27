package rw.baraka.auth;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.common.ApiException;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Audit;
import rw.baraka.common.Db;
import rw.baraka.common.Hashing;
import rw.baraka.notify.EmailPolicy;
import rw.baraka.notify.Notify;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private static final String COOKIE = "brk_refresh";
    private static final String PHONE = "^\\+2507[0-9]{8}$";

    public record Register(@NotBlank @Email String email, @NotBlank @Size(min = 8, max = 72) String password,
                           @NotBlank @Size(max = 100) String fullName, @Pattern(regexp = PHONE) String phone,
                           boolean marketingConsent) {
    }

    public record Login(@NotBlank String email, @NotBlank String password) {
    }

    public record EmailOnly(@NotBlank @Email String email) {
    }

    public record Token(@NotBlank String token) {
    }

    public record Reset(@NotBlank String token, @NotBlank @Size(min = 8, max = 72) String password) {
    }

    private record Account(long id, String email, String name, String role) {
    }

    private final Db db;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final Notify notify;
    private final EmailPolicy policy;
    private final Audit audit;
    private final boolean secureCookie;
    private final String publicUrl;
    private final String dummyHash;

    public AuthController(Db db, PasswordEncoder encoder, JwtService jwt, Notify notify, EmailPolicy policy, Audit audit,
                          @Value("${app.cookie-secure}") boolean secureCookie, @Value("${app.public-url}") String publicUrl) {
        this.db = db;
        this.encoder = encoder;
        this.jwt = jwt;
        this.notify = notify;
        this.policy = policy;
        this.audit = audit;
        this.secureCookie = secureCookie;
        this.publicUrl = publicUrl;
        this.dummyHash = encoder.encode("timing-equaliser");
    }

    @PostMapping("/register")
    public ApiResponse<Void> register(@Valid @RequestBody Register r) {
        String email = policy.require(r.email());
        Long exists = db.value(Long.class, "SELECT count(*) FROM users WHERE lower(email)=?", email);
        if (exists != null && exists > 0) {
            throw ApiException.bad("An account with this email already exists. Sign in or reset your password.");
        }
        String name = r.fullName().trim();
        Long id = db.value(Long.class, "INSERT INTO users(email,password_hash,full_name,phone,marketing_consent) VALUES(?,?,?,?,?) RETURNING id",
                email, encoder.encode(r.password()), name, r.phone(), r.marketingConsent());
        db.update("INSERT INTO user_roles SELECT ?, id FROM roles WHERE code='CUSTOMER'", id);
        db.update("INSERT INTO customer_profiles(user_id) VALUES(?)", id);
        String token = newToken(id, "VERIFY");
        Map<String, String> rows = new LinkedHashMap<>();
        rows.put("Name", name);
        rows.put("Email", email);
        if (r.phone() != null) rows.put("Phone", r.phone());
        notify.sendSensitive("REGISTER", id, email, "Verify your BARAKA account",
                "Welcome to BARAKA RWANDA. Confirm your email address to activate your account. This link works for one hour.",
                rows, "/verify?token=" + token, "Verify my email");
        Notify.Event e = notify.event("REGISTER", Notify.Actor.of("CUSTOMER", id, name, email), "New customer account registered")
                .status("PENDING VERIFICATION").link("/admin/users").row("Name", name).row("Email", email).row("Phone", r.phone());
        notify.superAdmin(e, "New customer registered: " + name, "A new customer created an account and received a verification link.");
        return ApiResponse.done("Account created. Check your email for the verification link.");
    }

    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@Valid @RequestBody Login r, HttpServletResponse res) {
        String emailEntered = r.email().trim();
        List<Map<String, Object>> found = db.list("SELECT id,email,full_name,password_hash,status,token_version,email_verified,failed_logins, "
                + "coalesce(locked_until>now(),false) AS locked FROM users WHERE lower(email)=lower(?)", emailEntered);
        if (found.isEmpty()) {
            encoder.matches(r.password(), dummyHash);
            notify.superAdmin(notify.event("LOGIN_FAILED", Notify.Actor.system(), "Failed sign-in attempt")
                            .status("REJECTED").link("/admin/audit").row("Email entered", emailEntered)
                            .row("Reason", "No account uses this email"),
                    "Failed login: " + emailEntered, "A sign-in attempt failed because no account uses this email.");
            throw ApiException.unauthorized("Wrong email or password");
        }
        Map<String, Object> u = found.get(0);
        long id = ((Number) u.get("id")).longValue();
        String email = String.valueOf(u.get("email"));
        String name = String.valueOf(u.get("fullName"));
        if ((Boolean) u.get("locked")) throw ApiException.unauthorized("Too many attempts. Try again in 15 minutes");
        if (!encoder.matches(r.password(), (String) u.get("passwordHash"))) {
            int failed = ((Number) u.get("failedLogins")).intValue();
            boolean locks = failed >= 4;
            int tries = locks ? 5 : failed + 1;
            db.update("UPDATE users SET failed_logins=CASE WHEN failed_logins>=4 THEN 0 ELSE failed_logins+1 END, "
                    + "locked_until=CASE WHEN failed_logins>=4 THEN now()+interval '15 minutes' ELSE locked_until END WHERE id=?", id);
            audit.log(id, "LOGIN_FAILED", "user", id, null, null);
            notify.superAdmin(notify.event("LOGIN_FAILED", Notify.Actor.system(), "Failed sign-in attempt for an existing account")
                            .status(locks ? "LOCKED" : "REJECTED").link("/admin/audit")
                            .row("Account", email).row("Account name", name).row("Reason", "Wrong password")
                            .row("Tries", tries + " of 5").row("Locked", locks ? "Yes, for 15 minutes" : "No"),
                    "Failed login: " + email, "Someone entered a wrong password for this account.");
            throw ApiException.unauthorized("Wrong email or password");
        }
        if (!"ACTIVE".equals(u.get("status"))) throw ApiException.unauthorized("This account is not active");
        if (!Boolean.TRUE.equals(u.get("emailVerified"))) {
            boolean sent = sendVerification(id, email, name, true);
            throw new ApiException(HttpStatus.FORBIDDEN, sent
                    ? "We sent a new verification link to " + email + ". Open that link to sign in."
                    : "We already sent a verification link to " + email + ". Open that link, or ask for a new link below.");
        }
        db.update("UPDATE users SET failed_logins=0, locked_until=NULL WHERE id=?", id);
        audit.log(id, "LOGIN", "user", id, null, null);
        String role = roleOf(id);
        Notify.Event e = notify.event("LOGIN", Notify.Actor.of(role, id, name, email), "Sign-in to the account")
                .status("SUCCESS").link("CUSTOMER".equals(role) ? "/account" : "/admin")
                .row("Email", email).row("Result", "Correct email and password");
        notify.user(e, id, name, email, role, "New sign-in to your BARAKA account",
                "Someone signed in with your email and password. If this was not you, reset your password now.");
        return ApiResponse.ok(session(id, ((Number) u.get("tokenVersion")).intValue(), UUID.randomUUID(), res));
    }

    /** Rotating refresh token. Replaying a used token revokes the whole family. */
    @PostMapping("/refresh")
    public ApiResponse<Map<String, Object>> refresh(@CookieValue(name = COOKIE, required = false) String token,
                                                    HttpServletResponse res) {
        if (token == null) throw ApiException.unauthorized("Not signed in");
        String hash = Hashing.sha256(token);
        List<Map<String, Object>> used = db.list("UPDATE refresh_tokens t SET used_at=now() FROM users u WHERE t.token_hash=? "
                + "AND t.used_at IS NULL AND t.expires_at>now() AND u.id=t.user_id AND u.status='ACTIVE' AND u.email_verified "
                + "RETURNING t.user_id, t.family::text AS family, u.token_version", hash);
        if (used.isEmpty()) {
            db.update("DELETE FROM refresh_tokens WHERE family IN (SELECT family FROM refresh_tokens WHERE token_hash=? AND used_at IS NOT NULL)", hash);
            throw ApiException.unauthorized("Session expired");
        }
        Map<String, Object> t = used.get(0);
        return ApiResponse.ok(session(((Number) t.get("userId")).longValue(), ((Number) t.get("tokenVersion")).intValue(),
                UUID.fromString((String) t.get("family")), res));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@CookieValue(name = COOKIE, required = false) String token, HttpServletResponse res) {
        if (token != null) {
            db.update("DELETE FROM refresh_tokens WHERE family IN (SELECT family FROM refresh_tokens WHERE token_hash=?)", Hashing.sha256(token));
        }
        res.addHeader(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO));
        return ApiResponse.done("Signed out");
    }

    @PostMapping("/verify-email")
    public ApiResponse<Void> verify(@Valid @RequestBody Token t) {
        String hash = Hashing.sha256(t.token());
        List<Map<String, Object>> found = db.list("SELECT user_id,purpose FROM user_tokens WHERE token_hash=? "
                + "AND purpose IN('VERIFY','CHANGE_EMAIL') AND used_at IS NULL AND expires_at>now()", hash);
        if (found.isEmpty()) throw ApiException.bad("This link is invalid or has expired");
        long userId = ((Number) found.get(0).get("userId")).longValue();
        String purpose = String.valueOf(found.get(0).get("purpose"));
        db.update("UPDATE user_tokens SET used_at=now() WHERE token_hash=?", hash);
        Map<String, Object> u = db.one("SELECT email,full_name,pending_email FROM users WHERE id=?", userId);
        String name = String.valueOf(u.get("fullName"));
        String role = roleOf(userId);
        if ("VERIFY".equals(purpose)) {
            db.update("UPDATE users SET email_verified=true WHERE id=?", userId);
            String email = String.valueOf(u.get("email"));
            Notify.Event e = notify.event("EMAIL_VERIFIED", Notify.Actor.of(role, userId, name, email), "Email address verified")
                    .status("VERIFIED").link("CUSTOMER".equals(role) ? "/account" : "/admin").row("Email", email);
            notify.user(e, userId, name, email, role, "Your BARAKA email is verified",
                    "Your email address is confirmed. You can now sign in.");
        } else {
            String pending = u.get("pendingEmail") == null ? "" : String.valueOf(u.get("pendingEmail"));
            String oldEmail = String.valueOf(u.get("email"));
            if (pending.isBlank()) throw ApiException.bad("This link is invalid or has expired");
            db.update("UPDATE users SET email=?, pending_email=NULL, email_verified=true, updated_at=now() WHERE id=?", pending, userId);
            Notify.Event e = notify.event("EMAIL_CHANGED", Notify.Actor.of(role, userId, name, pending),
                            "Email address changed and verified").status("VERIFIED")
                    .oldNew("Email", oldEmail, pending).link("/account?tab=profile").row("New email", pending);
            notify.user(e, userId, name, pending, role, "Your new BARAKA email is verified",
                    "This address is now the email you use to sign in.");
            notify.user(e, userId, name, oldEmail, role, "Your BARAKA sign-in email was changed",
                    "This address is no longer the email on the account. The new address was confirmed.");
        }
        return ApiResponse.done("Email verified");
    }

    @PostMapping("/resend-verification")
    public ApiResponse<Void> resend(@Valid @RequestBody EmailOnly r) {
        String email = policy.normalise(r.email());
        if (email != null) {
            List<Map<String, Object>> rows = db.list("SELECT id,full_name,status,email_verified FROM users WHERE lower(email)=?", email);
            if (!rows.isEmpty()) {
                Map<String, Object> u = rows.get(0);
                long id = ((Number) u.get("id")).longValue();
                if ("ACTIVE".equals(u.get("status")) && !Boolean.TRUE.equals(u.get("emailVerified"))) {
                    sendVerification(id, email, String.valueOf(u.get("fullName")), false);
                }
            }
        }
        return ApiResponse.done("If this account needs verification, a new link has been sent.");
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgot(@Valid @RequestBody EmailOnly r) {
        for (Map<String, Object> u : db.list("SELECT id,email,full_name FROM users WHERE lower(email)=lower(?) AND status='ACTIVE'", r.email().trim())) {
            long id = ((Number) u.get("id")).longValue();
            String email = String.valueOf(u.get("email"));
            String name = String.valueOf(u.get("fullName"));
            String token = newToken(id, "RESET");
            Map<String, String> rows = new LinkedHashMap<>();
            rows.put("Name", name);
            rows.put("Email", email);
            notify.sendSensitive("PASSWORD_RESET_REQUESTED", id, email, "Reset your BARAKA password",
                    "Open this link within one hour to choose a new password. If you did not ask for this, ignore this email and your password stays the same.",
                    rows, "/reset?token=" + token, "Reset my password");
            notify.superAdmin(notify.event("PASSWORD_RESET_REQUESTED", Notify.Actor.system(), "Password reset link requested")
                            .link("/admin/audit").row("Account", email).row("Account name", name),
                    "Password reset requested: " + email, "A reset link was sent to this account. The link is not copied to this email.");
        }
        return ApiResponse.done("If the account exists, a reset link has been sent");
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> reset(@Valid @RequestBody Reset r) {
        long id = consume(r.token(), "RESET");
        db.update("UPDATE users SET password_hash=?, token_version=token_version+1, failed_logins=0, locked_until=NULL WHERE id=?",
                encoder.encode(r.password()), id);
        db.update("DELETE FROM refresh_tokens WHERE user_id=?", id);
        audit.log(id, "PASSWORD_RESET", "user", id, null, null);
        Map<String, Object> u = db.one("SELECT email,full_name FROM users WHERE id=?", id);
        String email = String.valueOf(u.get("email"));
        String name = String.valueOf(u.get("fullName"));
        String role = roleOf(id);
        Notify.Event e = notify.event("PASSWORD_RESET", Notify.Actor.of(role, id, name, email), "Password reset completed")
                .status("CHANGED").link("/login").row("Account", email);
        notify.user(e, id, name, email, role, "Your BARAKA password was changed",
                "Your password was reset and all other sessions were signed out. If this was not you, reset it again now.");
        return ApiResponse.done("Password changed. Please sign in");
    }

    /** Sends a fresh verification link. When onlyIfNoneRecent is true, an older link issued in the last minute is kept. */
    private boolean sendVerification(long userId, String email, String name, boolean onlyIfNoneRecent) {
        if (onlyIfNoneRecent) {
            Long recent = db.value(Long.class, "SELECT count(*) FROM user_tokens WHERE user_id=? AND purpose='VERIFY' "
                    + "AND used_at IS NULL AND expires_at > now() + interval '59 minutes'", userId);
            if (recent != null && recent > 0) return false;
        }
        db.update("UPDATE user_tokens SET used_at=now() WHERE user_id=? AND purpose='VERIFY' AND used_at IS NULL", userId);
        String token = newToken(userId, "VERIFY");
        Map<String, String> details = new LinkedHashMap<>();
        details.put("Name", name);
        details.put("Email", email);
        notify.sendSensitive("VERIFY_RESENT", userId, email, "Verify your BARAKA account",
                "Here is a new verification link. It works for one hour and replaces the older link.",
                details, "/verify?token=" + token, "Verify my email");
        notify.superAdmin(notify.event("VERIFY_RESENT", Notify.Actor.system(), "Verification email resent")
                        .link("/admin/users").row("Account", email),
                "Verification email resent: " + email, "A new verification link was sent to this account.");
        return true;
    }

    private long consume(String token, String purpose) {
        Long id = db.value(Long.class, "UPDATE user_tokens SET used_at=now() WHERE token_hash=? AND purpose=? AND used_at IS NULL "
                + "AND expires_at>now() RETURNING user_id", Hashing.sha256(token), purpose);
        if (id == null) throw ApiException.bad("This link is invalid or has expired");
        return id;
    }

    private String newToken(long userId, String purpose) {
        String token = Hashing.randomToken();
        db.update("INSERT INTO user_tokens(token_hash,user_id,purpose,expires_at) VALUES(?,?,?,now()+interval '1 hour')",
                Hashing.sha256(token), userId, purpose);
        return token;
    }

    private String roleOf(long userId) {
        List<String> codes = db.list("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?", userId)
                .stream().map(m -> String.valueOf(m.get("code"))).toList();
        return codes.contains("SUPER_ADMIN") ? "SUPER_ADMIN" : codes.contains("ADMIN") ? "ADMIN" : "CUSTOMER";
    }

    private Map<String, Object> session(long userId, int version, UUID family, HttpServletResponse res) {
        String refresh = Hashing.randomToken();
        db.update("INSERT INTO refresh_tokens(token_hash,user_id,family,expires_at) VALUES(?,?,?::uuid,now()+interval '14 days')",
                Hashing.sha256(refresh), userId, family.toString());
        res.addHeader(HttpHeaders.SET_COOKIE, cookie(refresh, Duration.ofDays(14)));
        Map<String, Object> user = db.one("SELECT u.id,u.email,u.full_name,u.phone,c.district FROM users u "
                + "LEFT JOIN customer_profiles c ON c.user_id=u.id WHERE u.id=?", userId);
        List<Object> roles = db.list("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?", userId)
                .stream().map(m -> m.get("code")).toList();
        List<Object> perms = db.list("SELECT DISTINCT rp.permission FROM user_roles ur JOIN role_permissions rp ON rp.role_id=ur.role_id WHERE ur.user_id=?", userId)
                .stream().map(m -> m.get("permission")).toList();
        user.put("roles", roles);
        user.put("permissions", perms);
        return Map.of("accessToken", jwt.issue(userId, version), "user", user);
    }

    private String cookie(String value, Duration age) {
        return ResponseCookie.from(COOKIE, value).httpOnly(true).secure(secureCookie).sameSite("Strict")
                .path("/api/v1/auth").maxAge(age).build().toString();
    }
}
