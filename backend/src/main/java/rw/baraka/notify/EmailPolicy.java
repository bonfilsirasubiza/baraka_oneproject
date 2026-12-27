package rw.baraka.notify;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Hashtable;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import javax.naming.directory.Attributes;
import javax.naming.directory.DirContext;
import javax.naming.directory.InitialDirContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import rw.baraka.common.ApiException;

/**
 * Real email addresses only: syntax, a block on disposable services, and a DNS check that the
 * domain can receive mail (an MX record, or an A record as a fallback). Results are cached.
 */
@Component
public class EmailPolicy {
    private static final Logger log = LoggerFactory.getLogger(EmailPolicy.class);
    private static final Pattern SIMPLE = Pattern.compile(
            "^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$");
    private static final long CACHE_MS = 10 * 60 * 1000;
    private static final int MAX_MX_CHECKS_PER_HOUR = 500;

    private record Cached(boolean valid, long expires) {
    }

    private final Set<String> blocked = new HashSet<>();
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();
    private long windowStart = System.currentTimeMillis();
    private int checksInWindow = 0;

    public EmailPolicy() {
        try (BufferedReader in = new BufferedReader(new InputStreamReader(
                getClass().getResourceAsStream("/disposable-domains.txt"), StandardCharsets.UTF_8))) {
            String line;
            while ((line = in.readLine()) != null) {
                String d = line.trim().toLowerCase(Locale.ROOT);
                if (!d.isEmpty() && !d.startsWith("#")) blocked.add(d);
            }
        } catch (Exception e) {
            log.warn("Disposable domain list could not be loaded: {}", e.getMessage());
        }
    }

    /** Returns the cleaned address, or throws a clear 400 error. */
    public String require(String raw) {
        String email = normalise(raw);
        if (email == null) throw ApiException.bad("Enter a valid email address, for example name@gmail.com");
        int at = email.indexOf('@');
        String local = email.substring(0, at);
        String domain = email.substring(at + 1);
        if (local.length() > 64 || email.length() > 254 || email.contains("..")) {
            throw ApiException.bad("Enter a valid email address, for example name@gmail.com");
        }
        if (blocked(domain)) {
            throw ApiException.bad("This email domain is not accepted. Use your own real email address.");
        }
        if (!acceptsMail(domain)) {
            throw ApiException.bad("This email domain cannot receive mail. Check the address for a typing mistake.");
        }
        return email;
    }

    public String normalise(String raw) {
        if (raw == null) return null;
        String email = raw.trim().toLowerCase(Locale.ROOT);
        if (email.length() < 6 || email.length() > 254 || !SIMPLE.matcher(email).matches()) return null;
        return email;
    }

    private boolean blocked(String domain) {
        String d = domain;
        while (true) {
            if (blocked.contains(d)) return true;
            int dot = d.indexOf('.');
            if (dot < 0) return false;
            d = d.substring(dot + 1);
        }
    }

    private boolean acceptsMail(String domain) {
        long now = System.currentTimeMillis();
        Cached c = cache.get(domain);
        if (c != null && c.expires() > now) return c.valid();
        if (now - windowStart > 3600_000L) {
            windowStart = now;
            checksInWindow = 0;
        }
        if (checksInWindow >= MAX_MX_CHECKS_PER_HOUR) {
            // Do not hammer DNS from one server. A cached answer is used when one exists.
            return true;
        }
        checksInWindow++;
        boolean valid = lookup(domain);
        cache.put(domain, new Cached(valid, now + CACHE_MS));
        return valid;
    }

    private boolean lookup(String domain) {
        try {
            Hashtable<String, String> env = new Hashtable<>();
            env.put("java.naming.factory.initial", "com.sun.jndi.dns.DnsContextFactory");
            env.put("java.naming.provider.url", "dns:");
            env.put("com.sun.jndi.dns.timeout.initial", "2500");
            env.put("com.sun.jndi.dns.timeout.retries", "1");
            DirContext ctx = new InitialDirContext(env);
            try {
                Attributes attrs = ctx.getAttributes(domain, new String[]{"MX"});
                if (attrs.get("MX") != null && attrs.get("MX").size() > 0) return true;
            } finally {
                ctx.close();
            }
        } catch (Exception ignored) {
            // No MX answer; try a plain address record before refusing.
        }
        try {
            InetAddress.getByName(domain);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
