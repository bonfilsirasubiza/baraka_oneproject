package rw.baraka.bookings;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.auth.AuthUser;
import rw.baraka.common.ApiException;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Audit;
import rw.baraka.common.Db;
import rw.baraka.notify.Notify;

/** Customer bookings: any signed-in user books a service for themselves and sees only their own bookings. */
@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {
    public record NewBooking(Long serviceId, String preferredDate, String preferredTime, String notes,
                             String customerName, String phone) {
    }

    private final Db db;
    private final Audit audit;
    private final Notify notify;

    public BookingController(Db db, Audit audit, Notify notify) {
        this.db = db;
        this.audit = audit;
        this.notify = notify;
    }

    @PostMapping
    @Transactional
    public ApiResponse<Map<String, Object>> create(@RequestBody NewBooking body, @AuthenticationPrincipal AuthUser user) {
        if (body == null || body.serviceId() == null) throw ApiException.bad("Choose a service");
        Map<String, Object> service;
        try {
            service = db.one("SELECT id,name FROM digital_services WHERE id=? AND active AND published", body.serviceId());
        } catch (RuntimeException e) {
            throw ApiException.bad("This service is not available for booking");
        }
        LocalDate date;
        try {
            date = LocalDate.parse(text(body.preferredDate()));
        } catch (DateTimeParseException | NullPointerException e) {
            throw ApiException.bad("Choose a valid date");
        }
        if (date.isBefore(LocalDate.now())) throw ApiException.bad("Choose today or a later date");
        Map<String, Object> me = db.one("SELECT email,full_name,phone FROM users WHERE id=?", user.id());
        String name = text(body.customerName());
        if (name == null) name = text(me.get("fullName"));
        String phone = text(body.phone());
        if (phone == null) phone = text(me.get("phone"));
        if (phone == null || !phone.matches("^\\+2507[0-9]{8}$")) {
            throw ApiException.bad("Add a phone number in the format +2507XXXXXXXX so we can call you");
        }
        String time = text(body.preferredTime());
        String notes = text(body.notes());
        Long id = db.value(Long.class, "INSERT INTO bookings(user_id,customer_name,phone,email,service_id,service_name,"
                        + "preferred_date,preferred_time,notes) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id",
                user.id(), name, phone, text(me.get("email")), service.get("id"), service.get("name"), date, time, notes);
        Map<String, Object> saved = db.one("SELECT * FROM bookings WHERE id=?", id);
        audit.log(user.id(), "CREATE", "booking", id, null, saved);
        String reference = String.valueOf(saved.get("reference"));
        Notify.Event e = notify.event("BOOKING_CREATED", Notify.Actor.of(user), "Booking " + reference + " created")
                .status("PENDING").link("/account?tab=bookings")
                .row("Reference", reference).row("Service", String.valueOf(saved.get("serviceName")))
                .row("Preferred date", String.valueOf(saved.get("preferredDate")))
                .row("Preferred time", saved.get("preferredTime") == null ? null : String.valueOf(saved.get("preferredTime")));
        notify.customer(e, user.id(), String.valueOf(saved.get("customerName")), user.email(), "Booking " + reference + " received",
                "We received your booking and will contact you to confirm the date.");
        notify.admins(e, "BOOKING_HANDLE", "New booking " + reference, "A customer booked a service.");
        return ApiResponse.ok(saved);
    }

    @GetMapping("/mine")
    public ApiResponse<List<Map<String, Object>>> mine(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(db.list("SELECT * FROM bookings WHERE user_id=? ORDER BY id DESC", user.id()));
    }

    @PostMapping("/{id}/cancel")
    @Transactional
    public ApiResponse<Void> cancel(@PathVariable long id, @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> before = db.one("SELECT * FROM bookings WHERE id=? AND user_id=?", id, user.id());
        if (!List.of("PENDING", "CONFIRMED").contains(String.valueOf(before.get("status")))) {
            throw ApiException.bad("This booking can no longer be cancelled");
        }
        db.update("UPDATE bookings SET status='CANCELLED', updated_at=now() WHERE id=? AND user_id=?", id, user.id());
        audit.log(user.id(), "CANCEL", "booking", id, before, null);
        String reference = String.valueOf(before.get("reference"));
        String email = before.get("email") == null ? user.email() : String.valueOf(before.get("email"));
        Notify.Event e = notify.event("BOOKING_CANCELLED", Notify.Actor.of(user), "Booking " + reference + " cancelled")
                .status("CANCELLED").link("/account?tab=bookings").row("Reference", reference)
                .row("Service", String.valueOf(before.get("serviceName"))).oldNew("Status", before.get("status"), "CANCELLED");
        notify.customer(e, user.id(), String.valueOf(before.get("customerName")), email, "Booking " + reference + " cancelled",
                "Your booking was cancelled. You can book again at any time.");
        notify.admins(e, "BOOKING_HANDLE", "Booking " + reference + " cancelled by the customer", "A customer cancelled a booking.");
        return ApiResponse.done("Booking cancelled");
    }

    private static String text(Object v) {
        if (v == null) return null;
        String s = String.valueOf(v).trim();
        return s.isEmpty() ? null : s;
    }
}
