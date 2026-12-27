package rw.baraka.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.auth.AuthUser;
import rw.baraka.common.ApiException;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Audit;
import rw.baraka.common.Db;
import rw.baraka.common.Hashing;
import rw.baraka.notify.Notify;

@RestController
@RequestMapping("/api/v1")
public class PaymentController {
    public record Start(long orderId) {
    }

    public record Outcome(boolean success) {
    }

    public record Manual(long orderId, @Positive BigDecimal amount, @NotBlank String method) {
    }

    public record Decision(boolean approve) {
    }

    private final Db db;
    private final Audit audit;
    private final ObjectMapper json;
    private final List<PaymentGateway> gateways;
    private final String mode;
    private final String secret;
    private final Notify notify;

    public PaymentController(Db db, Audit audit, ObjectMapper json, List<PaymentGateway> gateways,
                             @Value("${app.payments.mode}") String mode, @Value("${app.payments.webhook-secret}") String secret,
                             Notify notify) {
        this.db = db;
        this.audit = audit;
        this.json = json;
        this.gateways = gateways;
        this.mode = mode;
        this.secret = secret;
        this.notify = notify;
    }

    @PostMapping("/payments")
    @Transactional
    public ApiResponse<Map<String, Object>> start(@Valid @RequestBody Start s, @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> o = db.one("SELECT status,payment_method,payment_status,total,contact_phone FROM orders WHERE id=? AND customer_id=? FOR UPDATE",
                s.orderId(), user.id());
        String method = (String) o.get("paymentMethod");
        if (!"PENDING".equals(o.get("status")) || "PAID".equals(o.get("paymentStatus"))) throw ApiException.bad("This order is not awaiting payment");
        PaymentGateway gateway = gateways.stream().filter(g -> g.supports(method)).findFirst()
                .orElseThrow(() -> ApiException.bad(method.replace('_', ' ') + " is not configured. Contact the store"));
        String reference = "PAY-" + UUID.randomUUID();
        BigDecimal amount = (BigDecimal) o.get("total");
        db.update("INSERT INTO payments(order_id,reference,method,amount) VALUES(?,?,?,?)", s.orderId(), reference, method, amount);
        return ApiResponse.ok(Map.of("reference", reference, "amount", amount, "sandbox", mode.equals("sandbox"),
                "instructions", gateway.initiate(reference, amount, (String) o.get("contactPhone"))));
    }

    /** Simulates the provider. Exists only when PAYMENTS_MODE=sandbox. */
    @PostMapping("/payments/{reference}/sandbox-result")
    @Transactional
    public ApiResponse<Map<String, Object>> sandbox(@PathVariable String reference, @RequestBody Outcome outcome,
                                                    @AuthenticationPrincipal AuthUser user) {
        if (!mode.equals("sandbox")) throw ApiException.notFound();
        Map<String, Object> p = db.one("SELECT p.method,p.amount FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.reference=? AND o.customer_id=?",
                reference, user.id());
        String result = db.value(String.class, "SELECT apply_payment_event(?,?,?,?,?)", p.get("method"), "SBX-" + reference,
                reference, outcome.success(), p.get("amount"));
        if ("CONFIRMED".equals(result) || "FAILED".equals(result)) {
            notifyPayment(reference, "CONFIRMED".equals(result));
        }
        return ApiResponse.ok(Map.of("result", result));
    }

    /** Provider callback, authenticated by HMAC-SHA256 of the raw body. */
    @PostMapping("/payments/webhooks/{provider}")
    @Transactional
    public ApiResponse<Map<String, Object>> webhook(@PathVariable String provider, @RequestBody byte[] body,
            @RequestHeader(value = "X-Signature", required = false) String signature) throws IOException {
        if (secret.length() < 16 || signature == null || !MessageDigest.isEqual(
                Hashing.hmac(secret, body).getBytes(StandardCharsets.UTF_8), signature.getBytes(StandardCharsets.UTF_8))) {
            throw ApiException.unauthorized("Invalid signature");
        }
        JsonNode n = json.readTree(body);
        String result = db.value(String.class, "SELECT apply_payment_event(?,?,?,?,?)", provider, n.path("eventId").asText(),
                n.path("reference").asText(), n.path("success").asBoolean(), new BigDecimal(n.path("amount").asText("0")));
        if (("CONFIRMED".equals(result) || "FAILED".equals(result)) && n.path("reference").asText().matches("[A-Za-z0-9-]{4,80}")) {
            notifyPayment(n.path("reference").asText(), "CONFIRMED".equals(result));
        }
        return ApiResponse.ok(Map.of("result", result));
    }

    @PostMapping("/admin/payments")
    @PreAuthorize("hasAuthority('PAYMENT_RECORD')")
    @Transactional
    public ApiResponse<Void> record(@Valid @RequestBody Manual m, @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> o = db.one("SELECT total,status FROM orders WHERE id=? FOR UPDATE", m.orderId());
        BigDecimal paid = db.value(BigDecimal.class, "SELECT coalesce(sum(amount),0) FROM payments WHERE order_id=? AND status='CONFIRMED'", m.orderId());
        if ("CANCELLED".equals(o.get("status")) || paid.add(m.amount()).compareTo((BigDecimal) o.get("total")) > 0) {
            throw ApiException.bad("Amount is more than what is owed on this order");
        }
        Long id = db.value(Long.class, "INSERT INTO payments(order_id,reference,method,amount) VALUES(?,?,?,?) RETURNING id",
                m.orderId(), "MAN-" + UUID.randomUUID(), m.method(), m.amount());
        db.call("SELECT settle_payment(?,?)", id, user.id());
        audit.log(user.id(), "PAYMENT_RECORDED", "order", m.orderId(), null, m);
        Map<String, Object> order = db.one("SELECT o.number,o.customer_id,o.total,u.full_name,u.email FROM orders o "
                + "LEFT JOIN users u ON u.id=o.customer_id WHERE o.id=?", m.orderId());
        String number = String.valueOf(order.get("number"));
        Notify.Event e = notify.event("PAYMENT_RECORDED", Notify.Actor.of(user), "Payment recorded for order " + number)
                .status("PAID").link("/orders/" + m.orderId()).row("Order", number)
                .row("Amount", "RWF " + m.amount()).row("Method", m.method());
        if (order.get("customerId") != null) {
            notify.customer(e, ((Number) order.get("customerId")).longValue(), String.valueOf(order.get("fullName")),
                    String.valueOf(order.get("email")), "Payment received for order " + number,
                    "We recorded your payment. Thank you.");
        }
        notify.adminActor(e, "Payment recorded for order " + number, "You recorded a manual payment for this order.");
        return ApiResponse.done("Payment recorded");
    }

    @GetMapping("/admin/refunds")
    @PreAuthorize("hasAnyAuthority('REFUND_APPROVE','FINANCE_READ')")
    public ApiResponse<List<Map<String, Object>>> refunds() {
        return ApiResponse.ok(db.list("SELECT r.id,o.number,r.amount,r.reason,r.status,r.created_at FROM refunds r JOIN orders o ON o.id=r.order_id ORDER BY r.id DESC LIMIT 200"));
    }

    @PostMapping("/admin/refunds/{id}/decision")
    @PreAuthorize("hasAuthority('REFUND_APPROVE')")
    @Transactional
    public ApiResponse<Void> decide(@PathVariable long id, @RequestBody Decision d, @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> refund = db.one("SELECT o.id AS order_id,o.number,r.amount,o.customer_id,u.full_name,u.email FROM refunds r "
                + "JOIN orders o ON o.id=r.order_id LEFT JOIN users u ON u.id=o.customer_id WHERE r.id=?", id);
        if (d.approve()) db.call("SELECT approve_refund(?,?)", id, user.id());
        else if (db.update("UPDATE refunds SET status='REJECTED', approved_by=?, approved_at=now() WHERE id=? AND status='PENDING'", user.id(), id) == 0) {
            throw ApiException.bad("Refund already processed");
        }
        audit.log(user.id(), d.approve() ? "REFUND_APPROVED" : "REFUND_REJECTED", "refund", id, null, null);
        String number = String.valueOf(refund.get("number"));
        Notify.Event e = notify.event(d.approve() ? "REFUND_APPROVED" : "REFUND_REJECTED", Notify.Actor.of(user),
                        "Refund " + (d.approve() ? "approved" : "rejected") + " for order " + number)
                .status(d.approve() ? "APPROVED" : "REJECTED").link("/orders/" + refund.get("orderId"))
                .row("Order", number).row("Amount", "RWF " + refund.get("amount"));
        if (refund.get("customerId") != null) {
            notify.customer(e, ((Number) refund.get("customerId")).longValue(), String.valueOf(refund.get("fullName")),
                    String.valueOf(refund.get("email")), "Refund " + (d.approve() ? "approved" : "rejected") + " for order " + number,
                    d.approve() ? "Your refund was approved. The money goes back through the original payment method."
                            : "Your refund request was rejected. Contact support if you have questions.");
        }
        notify.adminActor(e, "Refund " + (d.approve() ? "approved" : "rejected") + " for order " + number,
                "You " + (d.approve() ? "approved" : "rejected") + " a refund.");
        return ApiResponse.done("Saved. Send the money back through the original channel");
    }

    /** Emails the customer, the Admins and the Super Admin after a payment result from the provider. */
    private void notifyPayment(String reference, boolean success) {
        List<Map<String, Object>> rows = db.list("SELECT o.id AS order_id,o.number,o.customer_id,o.payment_method,o.total,u.full_name,u.email "
                + "FROM payments p JOIN orders o ON o.id=p.order_id LEFT JOIN users u ON u.id=o.customer_id WHERE p.reference=?", reference);
        if (rows.isEmpty()) return;
        Map<String, Object> o = rows.get(0);
        String number = String.valueOf(o.get("number"));
        Notify.Event e = notify.event(success ? "PAYMENT_RECEIVED" : "PAYMENT_FAILED", Notify.Actor.system(),
                        (success ? "Payment received for order " : "Payment failed for order ") + number)
                .status(success ? "PAID" : "FAILED").link("/orders/" + o.get("orderId"))
                .row("Order", number).row("Amount", "RWF " + o.get("total"))
                .row("Method", String.valueOf(o.get("paymentMethod")));
        if (o.get("customerId") != null) {
            notify.customer(e, ((Number) o.get("customerId")).longValue(), String.valueOf(o.get("fullName")),
                    String.valueOf(o.get("email")),
                    (success ? "Payment received for order " : "Payment failed for order ") + number,
                    success ? "We received your payment. Thank you."
                            : "Your payment did not go through. You can try again or choose another method.");
        }
        notify.admins(e, "ORDER_MANAGE", (success ? "Payment received for order " : "Payment failed for order ") + number,
                success ? "A customer payment was confirmed." : "A customer payment failed.");
    }
}
