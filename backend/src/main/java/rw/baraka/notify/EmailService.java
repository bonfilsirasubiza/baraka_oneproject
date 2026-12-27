package rw.baraka.notify;

import jakarta.mail.internet.MimeMessage;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import rw.baraka.common.Db;

/**
 * The email queue and log. Callers add a row; a background worker sends it and retries failures
 * (1, 5, 15 and 60 minutes later). Every email, sent or failed, stays in email_log.
 */
@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final int MAX_ATTEMPTS = 5;
    private static final int[] BACKOFF_MINUTES = {1, 5, 15, 60};

    private final Db db;
    private final ObjectProvider<JavaMailSender> senderProvider;
    private final String host;
    private final String from;
    private final boolean smtpConfigured;

    public EmailService(Db db, ObjectProvider<JavaMailSender> senderProvider,
                        @Value("${spring.mail.host:}") String host, @Value("${app.mail-from:}") String from) {
        this.db = db;
        this.senderProvider = senderProvider;
        this.host = host == null ? "" : host.trim();
        this.from = from == null ? "" : from.trim();
        this.smtpConfigured = !this.host.isEmpty() && !this.from.isEmpty() && senderProvider.getIfAvailable() != null;
        if (!smtpConfigured) log.warn("Email sending is not configured. Set SMTP_HOST and MAIL_FROM. Emails stay in the log as failed.");
    }

    public boolean isSmtpConfigured() {
        return smtpConfigured;
    }

    public void enqueue(String recipient, String recipientRole, Long userId, String kind, String action,
                        String eventRef, String subject, String html, String text) {
        if (recipient == null || recipient.isBlank()) return;
        db.update("INSERT INTO email_log(event_ref,user_id,recipient,recipient_role,kind,action,subject,body_html,body_text) "
                        + "VALUES(?,?,?,?,?,?,?,?,?)",
                eventRef, userId, recipient.trim().toLowerCase(), recipientRole, kind, action, subject, html, text);
    }

    @Scheduled(fixedDelay = 5000, initialDelay = 5000)
    public void flush() {
        try {
            List<Map<String, Object>> queued = db.list("SELECT id,recipient,subject,body_html,body_text,attempts "
                    + "FROM email_log WHERE status='QUEUED' AND next_attempt_at<=now() ORDER BY id LIMIT 20");
            for (Map<String, Object> row : queued) {
                long id = ((Number) row.get("id")).longValue();
                String error = deliver(String.valueOf(row.get("recipient")), String.valueOf(row.get("subject")),
                        String.valueOf(row.get("bodyHtml")), String.valueOf(row.get("bodyText")));
                if (error == null) {
                    db.update("UPDATE email_log SET status='SENT', sent_at=now(), attempts=attempts+1, last_error=NULL WHERE id=?", id);
                } else {
                    int attempts = ((Number) row.get("attempts")).intValue() + 1;
                    if (attempts >= MAX_ATTEMPTS) {
                        db.update("UPDATE email_log SET status='FAILED', attempts=?, last_error=? WHERE id=?", attempts, cut(error), id);
                    } else {
                        db.update("UPDATE email_log SET attempts=?, last_error=?, next_attempt_at=now() + make_interval(mins => ?) WHERE id=?",
                                attempts, cut(error), BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)], id);
                    }
                }
            }
        } catch (RuntimeException e) {
            log.warn("Email queue could not run: {}", e.getMessage());
        }
    }

    /** Returns null on success, or a short reason on failure. */
    private String deliver(String to, String subject, String html, String text) {
        if (from.isEmpty()) return "MAIL_FROM is not configured";
        if (host.isEmpty()) return "SMTP_HOST is not configured";
        JavaMailSender sender = senderProvider.getIfAvailable();
        if (sender == null) return "Mail sender is not available";
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(text, html);
            sender.send(message);
            return null;
        } catch (Exception e) {
            log.warn("Email send failed: {}", e.getMessage());
            String msg = e.getClass().getSimpleName() + ": " + e.getMessage();
            return msg;
        }
    }

    private static String cut(String s) {
        return s == null ? null : s.length() > 500 ? s.substring(0, 500) : s;
    }
}
