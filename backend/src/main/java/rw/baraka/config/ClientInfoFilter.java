package rw.baraka.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Records the client IP and a short device name for the current request. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class ClientInfoFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        RequestContext.set(clientIp(req), device(req.getHeader("User-Agent")));
        try {
            chain.doFilter(req, res);
        } finally {
            RequestContext.clear();
        }
    }

    static String clientIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        String ip = null;
        if (forwarded != null && !forwarded.isBlank()) {
            ip = forwarded.split(",")[0].trim();
        }
        if (ip == null || ip.isBlank()) {
            String real = req.getHeader("X-Real-IP");
            ip = real != null && !real.isBlank() ? real.trim() : req.getRemoteAddr();
        }
        if ("0:0:0:0:0:0:0:1".equals(ip) || "::1".equals(ip)) return "127.0.0.1";
        return ip == null ? "Not available" : ip.length() > 64 ? ip.substring(0, 64) : ip;
    }

    static String device(String agent) {
        if (agent == null || agent.isBlank()) return "Unknown device";
        String ua = agent;
        String browser;
        if (ua.contains("Edg/")) browser = "Edge";
        else if (ua.contains("OPR/") || ua.contains("Opera")) browser = "Opera";
        else if (ua.contains("Chrome/") || ua.contains("CriOS/")) browser = "Chrome";
        else if (ua.contains("Firefox/") || ua.contains("FxiOS/")) browser = "Firefox";
        else if (ua.contains("Safari/")) browser = "Safari";
        else if (ua.toLowerCase().contains("curl")) browser = "curl";
        else if (ua.contains("PostmanRuntime")) browser = "Postman";
        else if (ua.toLowerCase().contains("python")) browser = "Python script";
        else if (ua.toLowerCase().contains("java")) browser = "Java client";
        else browser = "";
        String os;
        if (ua.contains("Android")) os = "Android";
        else if (ua.contains("iPhone")) os = "iPhone";
        else if (ua.contains("iPad")) os = "iPad";
        else if (ua.contains("Windows")) os = "Windows";
        else if (ua.contains("Mac OS X") || ua.contains("Macintosh")) os = "Mac";
        else if (ua.contains("Linux")) os = "Linux";
        else os = "";
        String out;
        if (!browser.isEmpty() && !os.isEmpty()) out = browser + " on " + os;
        else if (!browser.isEmpty()) out = browser;
        else if (!os.isEmpty()) out = os;
        else out = ua.trim();
        return out.length() > 120 ? out.substring(0, 120) : out;
    }
}
