package rw.baraka.services;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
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
import rw.baraka.notify.Notify;

@RestController
@RequestMapping("/api/v1")
public class SupportController {
    public record NewTicket(@NotBlank @Size(max = 150) String subject, @NotBlank @Size(max = 4000) String body) {
    }

    public record Reply(@NotBlank @Size(max = 4000) String body) {
    }

    public record Manage(String status, String priority, Long assignedTo) {
    }

    public record Lookup(@NotBlank String code, @NotBlank String phone) {
    }

    private static final Set<String> STATUSES = Set.of("OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED");
    private static final Set<String> PRIORITIES = Set.of("LOW", "NORMAL", "HIGH", "URGENT");

    private final Db db;
    private final Audit audit;
    private final Notify notify;

    public SupportController(Db db, Audit audit, Notify notify) {
        this.db = db;
        this.audit = audit;
        this.notify = notify;
    }

    @GetMapping("/tickets")
    public ApiResponse<List<Map<String, Object>>> tickets(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(db.list("SELECT t.id,t.subject,t.status,t.priority,t.assigned_to,t.sla_due_at,t.created_at,u.full_name AS customer,u.email AS customer_email "
                + "FROM support_tickets t JOIN users u ON u.id=t.customer_id WHERE ? OR t.customer_id=? ORDER BY t.id DESC LIMIT 200",
                user.can("SUPPORT_HANDLE"), user.id()));
    }

    @PostMapping("/tickets")
    @Transactional
    public ApiResponse<Void> open(@Valid @RequestBody NewTicket t, @AuthenticationPrincipal AuthUser user) {
        Long id = db.value(Long.class, "INSERT INTO support_tickets(customer_id,subject,sla_due_at) VALUES(?,?,now()+interval '24 hours') RETURNING id", user.id(), t.subject());
        db.update("INSERT INTO ticket_messages(ticket_id,author_id,body) VALUES(?,?,?)", id, user.id(), t.body());
        Notify.Event e = notify.event("TICKET_OPENED", Notify.Actor.of(user), "Support ticket opened")
                .status("OPEN").link("/account?tab=support").row("Subject", t.subject()).row("Message", t.body());
        notify.customer(e, user.id(), user.name(), user.email(), "Ticket received: " + t.subject(),
                "We received your support ticket and will reply as soon as possible.");
        notify.admins(e, "SUPPORT_HANDLE", "New support ticket: " + t.subject(), "A customer opened a new support ticket.");
        return ApiResponse.done("Ticket opened");
    }

    @GetMapping("/tickets/{id}")
    public ApiResponse<Map<String, Object>> ticket(@PathVariable long id, @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> t = access(id, user);
        t.put("messages", db.list("SELECT m.body,m.created_at,split_part(u.full_name,' ',1) AS author FROM ticket_messages m JOIN users u ON u.id=m.author_id WHERE m.ticket_id=? ORDER BY m.id", id));
        return ApiResponse.ok(t);
    }

    @PostMapping("/tickets/{id}/messages")
    @Transactional
    public ApiResponse<Void> reply(@PathVariable long id, @Valid @RequestBody Reply r, @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> t = access(id, user);
        db.update("INSERT INTO ticket_messages(ticket_id,author_id,body) VALUES(?,?,?)", id, user.id(), r.body());
        long customerId = ((Number) t.get("customerId")).longValue();
        boolean fromCustomer = customerId == user.id();
        if (!fromCustomer) {
            db.call("SELECT notify_user(?, 'Support reply', ?)", t.get("customerId"), "We replied about: " + t.get("subject"));
        }
        if (user.can("SUPPORT_HANDLE")) audit.log(user.id(), "TICKET_REPLY", "support_ticket", id, null, null);
        Notify.Event e = notify.event(fromCustomer ? "TICKET_CUSTOMER_REPLY" : "TICKET_REPLY", Notify.Actor.of(user),
                        "New reply on ticket: " + t.get("subject"))
                .link("/account?tab=support").row("Subject", String.valueOf(t.get("subject"))).row("Message", r.body());
        if (fromCustomer) {
            notify.admins(e, "SUPPORT_HANDLE", "New reply on ticket: " + t.get("subject"), "A customer replied to a support ticket.");
        } else {
            Map<String, Object> customer = db.one("SELECT id,email,full_name FROM users WHERE id=?", customerId);
            notify.customer(e, customerId, String.valueOf(customer.get("fullName")), String.valueOf(customer.get("email")),
                    "New reply on ticket: " + t.get("subject"), "BARAKA support replied to your ticket.");
        }
        return ApiResponse.done("Sent");
    }

    @PutMapping("/tickets/{id}")
    public ApiResponse<Void> manage(@PathVariable long id, @RequestBody Manage m, @AuthenticationPrincipal AuthUser user) {
        if (!user.can("SUPPORT_HANDLE")) throw ApiException.forbidden();
        if (m.status() != null && !STATUSES.contains(m.status())) throw ApiException.bad("Unknown ticket status");
        if (m.priority() != null && !PRIORITIES.contains(m.priority())) throw ApiException.bad("Unknown ticket priority");
        if (m.assignedTo() != null) {
            Long ok = db.value(Long.class, "SELECT count(*) FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id "
                    + "JOIN role_permissions rp ON rp.role_id=r.id AND rp.permission='SUPPORT_HANDLE' WHERE u.id=? AND u.status='ACTIVE'", m.assignedTo());
            if (ok == null || ok == 0) throw ApiException.bad("That user cannot handle support tickets");
        }
        Map<String, Object> before = db.one("SELECT status,priority,assigned_to,customer_id,subject FROM support_tickets WHERE id=?", id);
        if (db.update("UPDATE support_tickets SET status=coalesce(?,status), priority=coalesce(?,priority), assigned_to=coalesce(?,assigned_to) WHERE id=?",
                m.status(), m.priority(), m.assignedTo(), id) == 0) throw ApiException.notFound();
        audit.log(user.id(), "TICKET_UPDATE", "support_ticket", id, before, m);
        String subject = String.valueOf(before.get("subject"));
        Notify.Event e = notify.event("TICKET_UPDATE", Notify.Actor.of(user), "Ticket updated: " + subject)
                .link("/account?tab=support").row("Subject", subject)
                .oldNew("Status", before.get("status"), m.status() == null ? before.get("status") : m.status())
                .oldNew("Priority", before.get("priority"), m.priority() == null ? before.get("priority") : m.priority());
        if (m.assignedTo() != null) e.row("Assigned to user id", String.valueOf(m.assignedTo()));
        notify.adminActor(e, "Ticket updated: " + subject, "You updated a support ticket.");
        Map<String, Object> customer = db.one("SELECT id,email,full_name FROM users WHERE id=?", before.get("customerId"));
        notify.customer(e, ((Number) customer.get("id")).longValue(), String.valueOf(customer.get("fullName")),
                String.valueOf(customer.get("email")), "Ticket updated: " + subject, "BARAKA support updated your ticket.");
        return ApiResponse.done("Updated");
    }

    /** Public progress check: reference or serial number plus the phone on record. */
    @PostMapping("/public/repair-status")
    public ApiResponse<Map<String, Object>> repair(@Valid @RequestBody Lookup l) {
        return ApiResponse.ok(db.one("SELECT reference,device,status,cost FROM repair_jobs WHERE reference=upper(?::text) AND customer_phone=?", l.code(), l.phone()));
    }

    @PostMapping("/public/warranty-status")
    public ApiResponse<Map<String, Object>> warranty(@Valid @RequestBody Lookup l) {
        return ApiResponse.ok(db.one("SELECT p.name,w.starts_on,w.ends_on,w.ends_on>=current_date AS active FROM warranties w JOIN products p ON p.id=w.product_id "
                + "WHERE w.serial_number=? AND w.customer_phone=?", l.code(), l.phone()));
    }

    private Map<String, Object> access(long id, AuthUser user) {
        Map<String, Object> t = db.one("SELECT id,customer_id,subject,status,priority FROM support_tickets WHERE id=?", id);
        if (((Number) t.get("customerId")).longValue() != user.id() && !user.can("SUPPORT_HANDLE")) throw ApiException.notFound();
        return t;
    }
}
