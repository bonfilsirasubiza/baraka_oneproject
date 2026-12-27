package rw.baraka.config;

/** IP address and device of the current request, used in Super Admin emails. */
public final class RequestContext {
    public record Info(String ip, String device) {
    }

    private static final ThreadLocal<Info> CURRENT = new ThreadLocal<>();

    private RequestContext() {
    }

    static void set(String ip, String device) {
        CURRENT.set(new Info(ip == null || ip.isBlank() ? "Not available" : ip,
                device == null || device.isBlank() ? "Unknown device" : device));
    }

    static void clear() {
        CURRENT.remove();
    }

    public static Info get() {
        Info i = CURRENT.get();
        return i != null ? i : new Info("Not available", "Not available (background job)");
    }
}
