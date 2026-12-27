package rw.baraka.notify;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import rw.baraka.auth.AuthUser;
import rw.baraka.common.Db;
import rw.baraka.config.RequestContext;

/**
 * Builds each notification email and sends it to the right inboxes:
 * the customer, the Admins who handle that area, and the Super Admin (as a copy or as an alert).
 * Verification codes and reset links are never copied to the Super Admin.
 */
@Service
public class Notify {
    private static final Logger log = LoggerFactory.getLogger(Notify.class);
    private static final ZoneId KIGALI = ZoneId.of("Africa/Kigali");
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm z");

    public record Actor(Long id, String name, String email, String role, boolean superAdmin) {
        public static Actor of(AuthUser u) {
            String role = u.roles().contains("SUPER_ADMIN") ? "Super Admin"
                    : u.roles().contains("ADMIN") ? "Admin" : "Customer";
            return new Actor(u.id(), u.name(), u.email(), role, u.isSuperAdmin());
        }

        public static Actor system() {
            return new Actor(null, "BARAKA system", "", "System", false);
        }

        public static Actor of(String roleCode, Long id, String name, String email) {
            String role = "SUPER_ADMIN".equals(roleCode) ? "Super Admin" : "ADMIN".equals(roleCode) ? "Admin" : "Customer";
            return new Actor(id, name == null || name.isBlank() ? email : name, email, role, "SUPER_ADMIN".equals(roleCode));
        }
    }

    /** One action on the platform. The same event feeds every inbox it concerns. */
    public static final class Event {
        private final String action;
        private final Actor actor;
        private final String what;
        private final String ref = UUID.randomUUID().toString();
        private String status;
        private String link;
        private String button = "View details";
        private final Map<String, String> rows = new LinkedHashMap<>();
        private final Map<String, String> oldValues = new LinkedHashMap<>();
        private final Map<String, String> newValues = new LinkedHashMap<>();

        private Event(String action, Actor actor, String what) {
            this.action = action;
            this.actor = actor;
            this.what = what;
        }

        public Event status(String s) {
            this.status = s == null ? null : s.replace('_', ' ');
            return this;
        }

        public Event link(String path) {
            this.link = path;
            return this;
        }

        public Event button(String label) {
            if (label != null && !label.isBlank()) this.button = label;
            return this;
        }

        public Event row(String k, String v) {
            if (k != null && v != null && !v.isBlank()) rows.put(k, v);
            return this;
        }

        public Event oldNew(String label, Object oldValue, Object newValue) {
            oldValues.put(label, text(oldValue));
            newValues.put(label, text(newValue));
            return this;
        }
    }

    private final Db db;
    private final EmailService email;
    private final String superAdminEmail;
    private final String publicUrl;

    public Notify(Db db, EmailService email, @Value("${app.superadmin-notify:}") String superAdminEmail,
                  @Value("${app.public-url:}") String publicUrl) {
        this.db = db;
        this.email = email;
        this.superAdminEmail = superAdminEmail == null ? "" : superAdminEmail.trim();
        this.publicUrl = publicUrl == null ? "" : publicUrl.trim().replaceAll("/+$", "");
    }

    public Event event(String action, Actor actor, String what) {
        return new Event(action, actor, what == null ? action : what);
    }

    /** Email with a verification code or reset link. Never copied to the Super Admin. */
    public void sendSensitive(String action, Long userId, String emailAddress, String subject, String intro,
                              Map<String, String> rows, String link, String button) {
        if (blank(emailAddress)) return;
        Event e = new Event(action, Actor.system(), action.replace('_', ' '));
        renderAndQueue("CUSTOMER", "CUSTOMER", userId, emailAddress, e, subject, intro, rows, link, button, false, null);
    }

    /** Customer email + a Super Admin copy. */
    public void customer(Event e, Long userId, String name, String emailAddress, String subject, String intro) {
        if (blank(emailAddress)) return;
        Map<String, String> extra = new LinkedHashMap<>();
        if (!blank(name)) extra.put("Account name", name);
        renderAndQueue("CUSTOMER", "CUSTOMER", userId, emailAddress, e, subject, intro, extra, null, e.button, false, null);
        saCopy(e, subject, intro, emailAddress + " (Customer)", extra);
    }

    /** Email to one user about their own action. Admins get a copy to the Super Admin; Super Admins get an alert. */
    public void user(Event e, Long userId, String name, String emailAddress, String roleCode, String subject, String intro) {
        if (blank(emailAddress)) return;
        if ("SUPER_ADMIN".equals(roleCode)) {
            superAdmin(e, subject, intro);
            return;
        }
        boolean admin = "ADMIN".equals(roleCode);
        String fullSubject = admin ? "[BARAKA Admin] " + subject : subject;
        Map<String, String> extra = new LinkedHashMap<>();
        if (!blank(name)) extra.put("Account name", name);
        renderAndQueue(admin ? "ADMIN" : "CUSTOMER", admin ? "ADMIN" : "CUSTOMER", userId, emailAddress, e, fullSubject, intro,
                extra, null, e.button, false, null);
        saCopy(e, fullSubject, intro, emailAddress + " (" + (admin ? "Admin" : "Customer") + ")", extra);
    }

    /** Email to one account by user id (for messages, deliveries and bookings). */
    public void byUserId(Event e, Object userId, String subject, String intro) {
        if (userId == null) return;
        long id = ((Number) userId).longValue();
        List<Map<String, Object>> rows = db.list("SELECT u.id,u.email,u.full_name FROM users u WHERE u.id=? AND u.status='ACTIVE'", id);
        if (rows.isEmpty()) return;
        Map<String, Object> u = rows.get(0);
        String emailAddress = str(u.get("email"));
        if (blank(emailAddress)) return;
        List<String> codes = db.list("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?", id)
                .stream().map(m -> str(m.get("code"))).toList();
        String roleCode = codes.contains("SUPER_ADMIN") ? "SUPER_ADMIN" : codes.contains("ADMIN") ? "ADMIN" : "CUSTOMER";
        user(e, id, str(u.get("fullName")), emailAddress, roleCode, subject, intro);
    }

    /** All active Admins who hold the permission for this area (never the actor, never Super Admins). */
    public void admins(Event e, String permission, String subject, String intro) {
        List<Map<String, Object>> recipients = adminRecipients(permission, e.actor.id());
        List<String> sent = new ArrayList<>();
        for (Map<String, Object> u : recipients) {
            Long id = u.get("id") == null ? null : ((Number) u.get("id")).longValue();
            String address = str(u.get("email"));
            Map<String, String> extra = new LinkedHashMap<>();
            if (!blank(str(u.get("fullName")))) extra.put("Account name", str(u.get("fullName")));
            renderAndQueue("ADMIN", "ADMIN", id, address, e, "[BARAKA Admin] " + subject, intro, extra, null, e.button, false, null);
            sent.add(address);
        }
        if (!sent.isEmpty()) {
            saCopy(e, "[BARAKA Admin] " + subject, intro, String.join(", ", sent) + " (Admin inbox)", Map.of());
        }
    }

    /** Confirmation to an Admin who did the action; a Super Admin gets one alert instead. */
    public void adminActor(Event e, String subject, String intro) {
        if (e.actor.superAdmin() || e.actor.id() == null) {
            superAdmin(e, subject, intro);
            return;
        }
        renderAndQueue("ADMIN", "ADMIN", e.actor.id(), e.actor.email(), e, "[BARAKA Admin] " + subject, intro,
                Map.of(), null, e.button, false, null);
        saCopy(e, "[BARAKA Admin] " + subject, intro, e.actor.email() + " (Admin)", Map.of());
    }

    /** Standalone Super Admin alert (no customer or Admin email exists for this action). */
    public void superAdmin(Event e, String subject, String intro) {
        for (Map<String, Object> sa : superAdminRecipients()) {
            Long id = sa.get("id") == null ? null : ((Number) sa.get("id")).longValue();
            renderAndQueue("SUPER_ADMIN", "SUPER_ADMIN", id, str(sa.get("email")), e, "[BARAKA SA] " + subject, intro,
                    Map.of(), null, e.button, true, null);
        }
    }

    private void saCopy(Event e, String originalSubject, String originalIntro, String sentTo, Map<String, String> extra) {
        for (Map<String, Object> sa : superAdminRecipients()) {
            Long id = sa.get("id") == null ? null : ((Number) sa.get("id")).longValue();
            renderAndQueue("SUPER_ADMIN_COPY", "SUPER_ADMIN", id, str(sa.get("email")), e,
                    "[BARAKA SA copy] " + originalSubject, originalIntro, extra, null, e.button, true, sentTo);
        }
    }

    private List<Map<String, Object>> superAdminRecipients() {
        List<Map<String, Object>> list = new ArrayList<>(db.list(
                "SELECT DISTINCT u.id,u.email,u.full_name FROM users u JOIN user_roles ur ON ur.user_id=u.id "
                        + "JOIN roles r ON r.id=ur.role_id WHERE r.code='SUPER_ADMIN' AND u.status='ACTIVE' AND u.email_verified ORDER BY u.id"));
        if (!blank(superAdminEmail)) {
            boolean present = list.stream().anyMatch(u -> superAdminEmail.equalsIgnoreCase(str(u.get("email"))));
            if (!present) {
                Map<String, Object> extra = new LinkedHashMap<>();
                extra.put("id", null);
                extra.put("email", superAdminEmail);
                extra.put("fullName", "Super Admin");
                list.add(extra);
            }
        }
        return list;
    }

    private List<Map<String, Object>> adminRecipients(String permission, Long actorId) {
        List<Map<String, Object>> all = db.list(
                "SELECT DISTINCT u.id,u.email,u.full_name FROM users u JOIN user_roles ur ON ur.user_id=u.id "
                        + "JOIN role_permissions rp ON rp.role_id=ur.role_id AND rp.permission=? "
                        + "WHERE u.status='ACTIVE' AND u.email_verified "
                        + "AND NOT EXISTS (SELECT 1 FROM user_roles x JOIN roles r ON r.id=x.role_id WHERE x.user_id=u.id AND r.code='SUPER_ADMIN') "
                        + "ORDER BY u.id", permission);
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> u : all) {
            if (actorId != null && u.get("id") != null && ((Number) u.get("id")).longValue() == actorId) continue;
            if (blank(str(u.get("email")))) continue;
            out.add(u);
        }
        return out;
    }

    private void renderAndQueue(String kind, String roleKind, Long userId, String recipient, Event e, String subject,
                                String intro, Map<String, String> extra, String overrideLink, String button,
                                boolean saFields, String sentTo) {
        if (blank(recipient)) return;
        Map<String, String> lines = new LinkedHashMap<>();
        if (sentTo != null) lines.put("Copy of email sent to", sentTo);
        lines.put("Who did it", e.actor.email().isBlank() ? e.actor.name() : e.actor.name() + " <" + e.actor.email() + ">");
        lines.put("Role", e.actor.role());
        lines.put("What happened", e.what);
        if (!blank(e.status)) lines.put("Status", e.status);
        if (extra != null) lines.putAll(extra);
        Set<String> keys = new LinkedHashSet<>(e.newValues.keySet());
        keys.addAll(e.oldValues.keySet());
        for (String key : keys) {
            lines.put("Old " + key, e.oldValues.getOrDefault(key, "—"));
            lines.put("New " + key, e.newValues.getOrDefault(key, "—"));
        }
        lines.putAll(e.rows);
        lines.put("Date and time", ZonedDateTime.now(KIGALI).format(WHEN));
        if (saFields) {
            RequestContext.Info ctx = RequestContext.get();
            lines.put("IP address", ctx.ip());
            lines.put("Device", ctx.device());
        }
        String path = overrideLink != null ? overrideLink : e.link;
        String url = blank(path) ? null : absolute(path);
        if (url != null) lines.put("View", url);
        String html = html(e.what, intro, lines, url, button);
        String text = text(e.what, intro, lines, url);
        email.enqueue(recipient, roleKind, userId, kind, e.action, e.ref, subject, html, text);
    }

    /** Low-stock alerts are created inside the database as notification rows. Turn them into emails. */
    @Scheduled(fixedDelay = 10000, initialDelay = 15000)
    public void lowStockEmails() {
        try {
            List<Map<String, Object>> pending = db.list("SELECT id,title,body FROM notifications WHERE email_status='PENDING' ORDER BY id LIMIT 200");
            if (pending.isEmpty()) return;
            Set<String> bodies = new LinkedHashSet<>();
            for (Map<String, Object> n : pending) {
                if ("Low stock".equals(n.get("title"))) bodies.add(str(n.get("body")));
            }
            db.update("UPDATE notifications SET email_status='SKIPPED' WHERE email_status='PENDING' AND title='Low stock'");
            db.update("UPDATE notifications SET email_status='SKIPPED' WHERE email_status='PENDING' AND title<>'Low stock'");
            if (bodies.isEmpty()) return;
            Event e = event("LOW_STOCK", Actor.system(), "Low stock alert").status("LOW STOCK").link("/admin/inventory");
            int i = 1;
            for (String b : bodies) {
                if (i > 15) break;
                e.row(bodies.size() == 1 ? "Product" : "Low stock " + i, b);
                i++;
            }
            admins(e, "STOCK_IN", "Low stock", "One or more products are at or below the low-stock level. Please reorder.");
        } catch (RuntimeException ex) {
            log.warn("Low-stock emails could not run: {}", ex.getMessage());
        }
    }

    private String absolute(String path) {
        if (path.startsWith("http://") || path.startsWith("https://")) return path;
        String p = path.startsWith("/") ? path : "/" + path;
        return publicUrl.isEmpty() ? p : publicUrl + p;
    }

    private static String html(String title, String intro, Map<String, String> lines, String url, String button) {
        StringBuilder b = new StringBuilder();
        b.append("<!doctype html><html><body style=\"margin:0;padding:0;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;color:#111827\">");
        b.append("<div style=\"max-width:620px;margin:0 auto;padding:24px 16px\">");
        b.append("<div style=\"background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:24px\">");
        b.append("<p style=\"margin:0 0 4px;font-size:12px;letter-spacing:.08em;color:#059669;font-weight:bold\">BARAKA RWANDA</p>");
        b.append("<h1 style=\"margin:0 0 12px;font-size:20px\">").append(esc(title)).append("</h1>");
        b.append("<p style=\"margin:0 0 16px;font-size:14px;line-height:1.6\">").append(esc(intro)).append("</p>");
        b.append("<table style=\"width:100%;border-collapse:collapse;font-size:13px\">");
        for (Map.Entry<String, String> entry : lines.entrySet()) {
            b.append("<tr><td style=\"padding:6px 10px 6px 0;color:#6b7280;vertical-align:top;white-space:nowrap\">")
                    .append(esc(entry.getKey())).append("</td><td style=\"padding:6px 0;word-break:break-word\">")
                    .append(esc(entry.getValue())).append("</td></tr>");
        }
        b.append("</table>");
        if (url != null) {
            b.append("<p style=\"margin:20px 0 0\"><a href=\"").append(esc(url))
                    .append("\" style=\"display:inline-block;background:#059669;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:bold\">")
                    .append(esc(blank(button) ? "View details" : button)).append("</a></p>");
        }
        b.append("<p style=\"margin:20px 0 0;font-size:11px;color:#6b7280\">This message was sent by BARAKA RWANDA. Never share your password or a sign-in link with anyone.</p>");
        b.append("</div></div></body></html>");
        return b.toString();
    }

    private static String text(String title, String intro, Map<String, String> lines, String url) {
        StringBuilder b = new StringBuilder();
        b.append("BARAKA RWANDA\n\n").append(title).append("\n\n").append(intro).append("\n\n");
        for (Map.Entry<String, String> entry : lines.entrySet()) {
            b.append(entry.getKey()).append(": ").append(entry.getValue()).append('\n');
        }
        if (url != null) b.append("\nOpen: ").append(url).append('\n');
        b.append("\nNever share your password or a sign-in link with anyone.\n");
        return b.toString();
    }

    private static String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }

    private static String text(Object v) {
        if (v == null) return "—";
        String s = String.valueOf(v);
        return s.isBlank() ? "—" : s;
    }

    private static String str(Object v) {
        return v == null ? "" : String.valueOf(v);
    }

    private static boolean blank(String s) {
        return s == null || s.trim().isEmpty();
    }
}
