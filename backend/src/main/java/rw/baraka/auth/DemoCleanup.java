package rw.baraka.auth;

import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import rw.baraka.common.Db;

/**
 * Removes demo/test accounts from the live system (any profile other than dev).
 * Demo accounts are flagged with users.demo = true by the development seed.
 * They are deactivated and their email is replaced so they can never sign in or receive mail.
 */
@Component
public class DemoCleanup implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoCleanup.class);
    private final Db db;
    private final Environment env;

    public DemoCleanup(Db db, Environment env) {
        this.db = db;
        this.env = env;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (env.acceptsProfiles(Profiles.of("dev"))) return;
        List<Map<String, Object>> demo = db.list("SELECT id FROM users WHERE demo = true AND status <> 'DEACTIVATED'");
        if (demo.isEmpty()) {
            Long left = db.value(Long.class, "SELECT count(*) FROM users WHERE demo = true AND lower(email) LIKE '%@baraka.test'");
            if (left != null && left > 0) {
                db.update("UPDATE users SET email='demo-'||id||'@invalid', status='DEACTIVATED', pending_email=NULL, "
                        + "token_version=token_version+1, updated_at=now() WHERE demo = true AND lower(email) LIKE '%@baraka.test'");
            }
            return;
        }
        db.update("UPDATE users SET email='demo-'||id||'@invalid', status='DEACTIVATED', pending_email=NULL, "
                + "token_version=token_version+1, updated_at=now() WHERE demo = true");
        db.update("DELETE FROM refresh_tokens WHERE user_id IN (SELECT id FROM users WHERE demo = true)");
        db.update("DELETE FROM user_tokens WHERE user_id IN (SELECT id FROM users WHERE demo = true)");
        db.update("UPDATE users SET status='DEACTIVATED', email='demo-'||id||'@invalid' WHERE demo = true AND lower(email) LIKE '%@baraka.test'");
        log.info("Removed {} demo/test account(s) from the live system.", demo.size());
    }
}
