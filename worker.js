/**
 * Baraka shop preview Worker.
 * Serves the built frontend (env.ASSETS) and a small read-only demo API for
 * browser testing. Test data only: no real accounts, orders or payments.
 */
import { CHECKOUT_ORDER_ID, DASHBOARD, orderDetail } from "./fixtures.js";
import { PRODUCTS, STORE } from "./preview-catalog.js";
import { visibleCategories, findCategory, isExcludedProduct, productMatchesSub, productInCategory, sortProducts } from "./catalog.js";
import assetMap from "./asset-map.js";

const ok = (data, extraHeaders = {}) => new Response(JSON.stringify({ success: true, data }), {
  status: 200, headers: { "content-type": "application/json", "cache-control": "no-store", ...extraHeaders },
});
const fail = (status, message) => new Response(JSON.stringify({ success: false, data: null, message }), {
  status, headers: { "content-type": "application/json", "cache-control": "no-store" },
});
const priceOf = (p) => Number(p.discountPrice ?? p.price);
const categoriesForSort = () => STORE.categories;

let nextImageId = 1;
let lastCheckout = null;
const gallery = new Map();
const imagesOf = (productId) => [...(gallery.get(productId) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
const GALLERY_URL = /^(https?:\/\/\S+|\/api\/v1\/public\/images\/[A-Za-z0-9._-]+)$/;

const publicStore = () => {
  const keep = (p) => !isExcludedProduct(p);
  return {
    ...STORE,
    categories: visibleCategories(STORE.categories),
    featured: (STORE.featured || []).filter(keep),
    latest: (STORE.latest || []).filter(keep),
    bestSellers: (STORE.bestSellers || []).filter(keep),
    productsTotal: PRODUCTS.filter(keep).length,
    stats: { ...STORE.stats, products: PRODUCTS.filter(keep).length },
  };
};

function productPage(url) {
  const p = url.searchParams;
  let items = PRODUCTS.filter((x) => !isExcludedProduct(x));
  const q = (p.get("q") || "").trim().toLowerCase();
  if (q) items = items.filter((x) => `${x.name} ${x.brand || ""} ${x.category || ""} ${x.description || ""}`.toLowerCase().includes(q));
  const categoryParam = p.get("category");
  if (categoryParam) {
    const cat = findCategory(STORE.categories, categoryParam);
    items = cat ? items.filter((x) => productInCategory(x, cat, STORE.categories)) : [];
  }
  const sub = (p.get("sub") || "").trim();
  if (sub) items = items.filter((x) => productMatchesSub(x, sub));
  const brand = p.get("brand");
  if (brand) items = items.filter((x) => String(x.brand || "") === brand);
  if (p.get("minPrice")) items = items.filter((x) => priceOf(x) >= Number(p.get("minPrice")));
  if (p.get("maxPrice")) items = items.filter((x) => priceOf(x) <= Number(p.get("maxPrice")));
  if (p.get("condition")) items = items.filter((x) => x.condition === p.get("condition"));
  if (p.get("inStock") === "true") items = items.filter((x) => Number(x.available) > 0);
  if (p.get("minRating")) items = items.filter((x) => Number(x.rating || 0) >= Number(p.get("minRating")));
  items = sortProducts(items, p.get("sort") || "new", categoriesForSort(), priceOf);
  const size = Math.max(1, Number(p.get("size")) || 12);
  const page = Math.max(0, Number(p.get("page")) || 0);
  return { items: items.slice(page * size, page * size + size), total: items.length, size, page };
}

const cookieUser = (request) => {
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)baraka_preview_session=([^;]+)/);
  if (!m) return null;
  const email = decodeURIComponent(m[1]);
  return { id: 1, fullName: "Aline Uwase", email, phone: "+250788123456", district: "Gasabo", permissions: [] };
};
const sessionCookie = (email) => `baraka_preview_session=${encodeURIComponent(email)}; Path=/; SameSite=Lax; Max-Age=86400`;
const bodyOf = async (request) => { try { return await request.json(); } catch { return {}; } };

async function api(request, url) {
  const p = url.pathname.replace(/^\/api\/v1/, "");
  const method = request.method;
  if (method === "GET" && p === "/public/store") return ok(publicStore());
  if (method === "GET" && p === "/products") {
    const result = productPage(url);
    result.items = result.items.map((x) => ({ ...x, images: imagesOf(x.id).map((i) => ({ url: i.url })) }));
    return ok(result);
  }
  const pm = p.match(/^\/products\/(\d+)$/);
  if (method === "GET" && pm) {
    const product = PRODUCTS.find((x) => x.id === Number(pm[1]));
    return product && !isExcludedProduct(product) ? ok({ ...product, images: imagesOf(product.id).map((i) => ({ url: i.url })) }) : fail(404, "Product not found");
  }
  const gm = p.match(/^\/admin\/resources\/products\/(\d+)\/images(?:\/(order|\d+))?$/);
  if (gm) {
    const productId = Number(gm[1]);
    const sub = gm[2];
    if (!PRODUCTS.some((x) => x.id === productId)) return fail(404, "Not found");
    const body = method === "GET" || method === "DELETE" ? {} : await bodyOf(request);
    if (method === "GET" && !sub) return ok(imagesOf(productId));
    if (method === "POST" && !sub) {
      const link = String(body.url ?? "").trim();
      if (!GALLERY_URL.test(link)) return fail(400, "Image URL must start with http:// or https://, or an uploaded photo");
      const list = gallery.get(productId) ?? [];
      if (list.length >= 12) return fail(400, "A product can have at most 12 gallery photos");
      const row = { id: nextImageId++, productId, url: link, sortOrder: list.reduce((mx, i) => Math.max(mx, i.sortOrder), -1) + 1 };
      gallery.set(productId, [...list, row]);
      return ok(row);
    }
    if (method === "PUT" && sub === "order") {
      const ids = Array.isArray(body.ids) ? body.ids.map(Number) : [];
      const list = imagesOf(productId);
      if (ids.length !== list.length || new Set(ids).size !== ids.length || !ids.every((id) => list.some((i) => i.id === id))) {
        return fail(400, "The photo list is out of date. Reload the product and try again");
      }
      gallery.set(productId, list.map((img) => ({ ...img, sortOrder: ids.indexOf(img.id) })));
      return ok(imagesOf(productId));
    }
    if (sub && sub !== "order" && (method === "PUT" || method === "DELETE")) {
      const imageId = Number(sub);
      const list = gallery.get(productId) ?? [];
      const row = list.find((i) => i.id === imageId);
      if (!row) return fail(404, "Not found");
      if (method === "DELETE") {
        gallery.set(productId, list.filter((i) => i.id !== imageId));
        return ok(null);
      }
      if (body.url != null) {
        const link = String(body.url).trim();
        if (!GALLERY_URL.test(link)) return fail(400, "Image URL must start with http:// or https://, or an uploaded photo");
        row.url = link;
      }
      if (body.sortOrder != null) row.sortOrder = Number(body.sortOrder);
      return ok(row);
    }
    return fail(405, "Method not allowed");
  }
  const user = cookieUser(request);
  if (method === "GET" && p === "/wishlist") return ok([]);
  if (method === "GET" && p === "/account/notifications") return ok([]);
  if (method === "GET" && p === "/account") return ok(user || { fullName: "Aline Uwase", email: "aline@example.com", phone: "+250788123456", district: "Gasabo", address: "" });
  if (method === "GET" && p === "/wallet") return ok({ enabled: false, balance: 0 });
  if (method === "GET" && p === "/orders") return ok(lastCheckout ? [orderDetail(CHECKOUT_ORDER_ID, lastCheckout)] : []);
  if (method === "GET" && p === "/service-requests") return ok(user ? [{ id: 1, reference: "SR-0001", service: "Irembo", status: "SUBMITTED", charge: 0, paid: false }] : []);
  if (method === "GET" && p === "/admin/dashboard") return ok(DASHBOARD);
  if (method === "GET" && p === `/orders/${CHECKOUT_ORDER_ID}`) return ok(orderDetail(CHECKOUT_ORDER_ID, lastCheckout));
  if (method === "POST" && p === "/auth/login") {
    const body = await bodyOf(request);
    if (!body.email || String(body.password || "").length < 6) return fail(401, "Invalid email or password");
    const u = { id: 1, fullName: "Aline Uwase", email: body.email, phone: "+250788123456", district: "Gasabo", permissions: [] };
    return ok({ accessToken: "mock-access-token", user: u }, { "set-cookie": sessionCookie(body.email) });
  }
  if (method === "POST" && p === "/auth/refresh") {
    return user ? ok({ accessToken: "mock-access-token", user }) : fail(401, "No active session");
  }
  if (method === "POST" && p === "/auth/logout") return ok(null, { "set-cookie": "baraka_preview_session=; Path=/; SameSite=Lax; Max-Age=0" });
  if (method === "POST" && p === "/orders/checkout") {
    if (!user) return fail(401, "Please sign in");
    lastCheckout = await bodyOf(request);
    return ok({ id: CHECKOUT_ORDER_ID, number: "BRK-0099" });
  }
  if (method === "POST" && p === "/public/newsletter") return ok(null);
  if (method === "POST" && p === "/service-requests") {
    const body = await bodyOf(request);
    if (!user) return fail(401, "Please sign in");
    if (!body.serviceId) return fail(404, "Not found");
    return ok({ id: 1, reference: "SR-0001", serviceId: body.serviceId, details: body.details, status: "SUBMITTED" });
  }
  if (method === "GET" && p === "/service-requests/1") {
    if (!user) return fail(401, "Please sign in");
    return ok({
      id: 1, reference: "SR-0001", service: "Irembo", status: "SUBMITTED", paid: false, charge: 0,
      details: "Phone: +250788123456\n\nApply for a service", documents: [], messages: [],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });
  }
  if (method === "POST" && /^\/service-requests\/\d+\/messages$/.test(p)) return ok(null);
  if (p === "/tickets") return ok([]);
  return fail(404, `No preview handler for ${method} ${p}`);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/v1/")) return api(request, url);
    // Static assets with spaces or brackets are stored under safe names in site-dist.
    let decoded = url.pathname;
    try { decoded = decodeURIComponent(url.pathname); } catch { /* keep raw path */ }
    if (assetMap[decoded]) {
      const mapped = new URL(assetMap[decoded] + url.search, url);
      request = new Request(mapped.toString(), request);
    }
    let res = await env.ASSETS.fetch(request);
    if (res.status !== 404) return res;
    if (!url.pathname.startsWith("/assets/") && !url.pathname.includes(".")) {
      res = await env.ASSETS.fetch(new Request(new URL("/index.html", request.url), request));
    }
    return res;
  },
};
