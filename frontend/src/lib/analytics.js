/**
 * Privacy-friendly analytics. No cookies, no personal data, no cross-site IDs.
 *
 * Configure in .env (frontend):
 *   VITE_ANALYTICS_PROVIDER=plausible   (or umami)
 *   VITE_ANALYTICS_DOMAIN=baraka.rw
 *   VITE_ANALYTICS_SRC=https://plausible.io/js/script.js   (optional custom host)
 *
 * When no provider is configured, events are kept in a small in-memory queue
 * and nothing leaves the browser. Events:
 *   page_view, product_view, cart_add, checkout_start, order_completed
 */
const provider = String(import.meta.env.VITE_ANALYTICS_PROVIDER || "").trim().toLowerCase();
const domain = String(import.meta.env.VITE_ANALYTICS_DOMAIN || "").trim();
const srcOverride = String(import.meta.env.VITE_ANALYTICS_SRC || "").trim();

const queue = [];
let loaded = false;

function allowed() {
  if (typeof window === "undefined") return false;
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return false;
  if (navigator.connection?.saveData) return false;
  return true;
}

/** Loads the provider script once, only when configured. */
export function initAnalytics() {
  if (loaded || !allowed() || !provider || !domain) return;
  loaded = true;
  const script = document.createElement("script");
  script.defer = true;
  script.dataset.domain = domain;
  if (provider === "plausible") {
    script.src = srcOverride || "https://plausible.io/js/script.tagged-events.js";
  } else if (provider === "umami") {
    script.src = srcOverride || "https://cloud.umami.is/script.js";
    script.dataset.websiteId = domain;
  } else {
    loaded = false;
    return;
  }
  document.head.appendChild(script);

  // Optional first-party relay (own endpoint that stores aggregate counts).
  const relay = String(import.meta.env.VITE_ANALYTICS_RELAY || "").trim();
  if (relay) {
    queue.splice(0).forEach((e) => {
      try { navigator.sendBeacon?.(relay, new Blob([JSON.stringify(e)], { type: "application/json" })); } catch { /* ignore */ }
    });
  }
}

/** Sends one event. Props must be non-personal (no emails, no phone numbers). */
export function track(event, props = {}) {
  if (!allowed()) return;
  const payload = { event, props, path: window.location?.pathname ?? "", ts: Date.now() };
  try {
    if (provider === "plausible" && typeof window.plausible === "function") window.plausible(event, { props });
    else if (provider === "umami" && typeof window.umami?.track === "function") window.umami.track(event, props);
    else queue.push(payload);
    if (queue.length > 50) queue.shift();
  } catch { /* analytics must never break the shop */ }
}

export const analytics = {
  pageView: (path) => track("page_view", { path }),
  productView: (id, name) => track("product_view", { id: String(id), name: String(name ?? "").slice(0, 80) }),
  cartAdd: (id, quantity = 1, value = 0) => track("cart_add", { id: String(id), quantity: Number(quantity), value: Number(value) }),
  checkoutStart: () => track("checkout_start"),
  orderCompleted: (orderNumber) => track("order_completed", { order: String(orderNumber ?? "") }),
  /** For tests and debugging: events that have not been sent to a provider. */
  queued: () => queue.slice(),
};
