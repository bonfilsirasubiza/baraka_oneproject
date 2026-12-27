package rw.baraka.notify;

import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Db;

/** Email log for the Super Admin dashboard: every email, its recipient, action, time and result. */
@RestController
@RequestMapping("/api/v1/admin/email-log")
public class EmailLogController {
    private final Db db;
    private final EmailService email;

    public EmailLogController(Db db, EmailService email) {
        this.db = db;
        this.email = email;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_MANAGE')")
    public ApiResponse<Map<String, Object>> list(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String status, @RequestParam(defaultValue = "") String kind,
            @RequestParam(required = false) String from, @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "0") int page) {
        StringBuilder where = new StringBuilder("FROM email_log e WHERE 1=1");
        java.util.List<Object> args = new java.util.ArrayList<>();
        if (!q.isBlank()) {
            where.append(" AND (e.recipient ILIKE ? OR e.subject ILIKE ? OR e.action ILIKE ? OR coalesce(e.last_error,'') ILIKE ?)");
            String like = "%" + q.trim() + "%";
            for (int i = 0; i < 4; i++) args.add(like);
        }
        if (!status.isBlank()) {
            where.append(" AND e.status=?");
            args.add(status);
        }
        if (!kind.isBlank()) {
            where.append(" AND e.kind=?");
            args.add(kind);
        }
        if (from != null && !from.isBlank()) {
            where.append(" AND (e.created_at AT TIME ZONE 'Africa/Kigali')::date >= ?::date");
            args.add(from);
        }
        if (to != null && !to.isBlank()) {
            where.append(" AND (e.created_at AT TIME ZONE 'Africa/Kigali')::date <= ?::date");
            args.add(to);
        }
        Map<String, Object> pageData = db.page("SELECT e.id,e.created_at,e.recipient,e.recipient_role,e.kind,e.action,e.subject,"
                + "e.status,e.attempts,e.last_error,e.sent_at", where.toString(), "e.id DESC", page, 30, args);
        Map<String, Object> result = new java.util.LinkedHashMap<>(pageData);
        result.put("smtpConfigured", email.isSmtpConfigured());
        return ApiResponse.ok(result);
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAuthority('ROLE_MANAGE')")
    public ApiResponse<List<Map<String, Object>>> stats() {
        return ApiResponse.ok(db.list("SELECT status, count(*)::int AS total FROM email_log GROUP BY status ORDER BY status"));
    }
}
