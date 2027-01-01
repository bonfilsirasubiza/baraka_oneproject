/**
 * Local preview mock API for design checks (NOT production code).
 * Serves the same fixture shapes as e2e/mock-api.js on port 8080 so the Vite
 * dev server can render the shop without the Spring Boot backend.
 * It uses the same shared catalogue rules as the app (src/lib/catalog.js), so
 * the navbar menu, the shop filters, search, sort and pagination agree.
 * Run: node e2e/dev-preview-server.mjs
 */
import http from "node:http";
import { CHECKOUT_ORDER_ID, DASHBOARD, orderDetail } from "./fixtures.js";
import { PRODUCTS, STORE } from "./preview-catalog.js";
import { visibleCategories, findCategory, isExcludedProduct, productMatchesSub, productInCategory, sortProducts } from "../src/lib/catalog.js";

const ok = (res, data) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ success: true, data })); };
const fail = (res, status, message) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify({ success: false, message })); };
const readJson = (req) => new Promise((resolve) => {
  let raw = "";
  req.on("data", (c) => { raw += c; });
  req.on("end", () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
});

const priceOf = (p) => Number(p.discountPrice ?? p.price);

/* Store payload: power banks are removed from categories and product lists.
 * Past orders and /products/:id keep working. */
const publicStore = () => {
  const categories = visibleCategories(STORE.categories);
  const keep = (p) => !isExcludedProduct(p);
  return {
    ...STORE,
    categories,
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
  const total = items.length;
  return { items: items.slice(page * size, page * size + size), total, size, page };
}
const categoriesForSort = () => STORE.categories;

// In-memory demo session for preview only (test data, no real accounts).
let session = null;
let lastCheckout = null;
const demoUser = (email) => ({ id: 1, fullName: "Aline Uwase", email: email || "aline@example.com", phone: "+250788123456", district: "Gasabo", permissions: [] });
const reqBody = (req) => readJson(req);

// In-memory product gallery for preview only. Shape matches ProductImageController.
let nextImageId = 1;
const gallery = new Map(); // productId -> [{id, productId, url, sortOrder}]
const imagesOf = (productId) => [...(gallery.get(productId) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
const GALLERY_URL = /^(https?:\/\/\S+|\/api\/v1\/public\/images\/[A-Za-z0-9._-]+)$/;

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname.replace(/^\/api\/v1/, "");
  if (req.method === "GET" && p === "/public/store") return ok(res, publicStore());
  if (req.method === "GET" && p === "/products") {
    const result = productPage(url);
    result.items = result.items.map((x) => ({ ...x, images: imagesOf(x.id).map((i) => ({ url: i.url })) }));
    return ok(res, result);
  }
  const m = p.match(/^\/products\/(\d+)$/);
  if (req.method === "GET" && m) {
    const product = PRODUCTS.find((x) => x.id === Number(m[1]));
    return product ? ok(res, { ...product, images: imagesOf(product.id).map((i) => ({ url: i.url })) }) : fail(res, 404, "Product not found");
  }
  const gm = p.match(/^\/admin\/resources\/products\/(\d+)\/images(?:\/(order|\d+))?$/);
  if (gm) {
    const productId = Number(gm[1]);
    const sub = gm[2];
    if (!PRODUCTS.some((x) => x.id === productId)) return fail(res, 404, "Not found");
    const body = req.method === "GET" || req.method === "DELETE" ? {} : await readJson(req);
    if (req.method === "GET" && !sub) return ok(res, imagesOf(productId));
    if (req.method === "POST" && !sub) {
      const link = String(body.url ?? "").trim();
      if (!GALLERY_URL.test(link)) return fail(res, 400, "Image URL must start with http:// or https://, or an uploaded photo");
      const list = gallery.get(productId) ?? [];
      if (list.length >= 12) return fail(res, 400, "A product can have at most 12 gallery photos");
      const row = { id: nextImageId++, productId, url: link, sortOrder: list.reduce((mx, i) => Math.max(mx, i.sortOrder), -1) + 1 };
      gallery.set(productId, [...list, row]);
      return ok(res, row);
    }
    if (req.method === "PUT" && sub === "order") {
      const ids = Array.isArray(body.ids) ? body.ids.map(Number) : [];
      const list = imagesOf(productId);
      if (ids.length !== list.length || new Set(ids).size !== ids.length || !ids.every((id) => list.some((i) => i.id === id))) {
        return fail(res, 400, "The photo list is out of date. Reload the product and try again");
      }
      gallery.set(productId, list.map((img) => ({ ...img, sortOrder: ids.indexOf(img.id) })));
      return ok(res, imagesOf(productId));
    }
    if (sub && sub !== "order" && (req.method === "PUT" || req.method === "DELETE")) {
      const imageId = Number(sub);
      const list = gallery.get(productId) ?? [];
      const row = list.find((i) => i.id === imageId);
      if (!row) return fail(res, 404, "Not found");
      if (req.method === "DELETE") {
        gallery.set(productId, list.filter((i) => i.id !== imageId));
        return ok(res, null);
      }
      if (body.url != null) {
        const link = String(body.url).trim();
        if (!GALLERY_URL.test(link)) return fail(res, 400, "Image URL must start with http:// or https://, or an uploaded photo");
        row.url = link;
      }
      if (body.sortOrder != null) row.sortOrder = Number(body.sortOrder);
      return ok(res, row);
    }
    return fail(res, 405, "Method not allowed");
  }
  if (req.method === "GET" && p === "/wishlist") return ok(res, []);
  if (req.method === "GET" && p === "/account/notifications") return ok(res, []);
  if (req.method === "GET" && p === "/account") return ok(res, session || { fullName: "Aline Uwase", email: "aline@example.com", phone: "+250788123456", district: "Gasabo", address: "" });
  if (req.method === "GET" && p === "/wallet") return ok(res, { enabled: false, balance: 0 });
  if (req.method === "GET" && p === "/orders") return ok(res, lastCheckout ? [orderDetail(CHECKOUT_ORDER_ID, lastCheckout)] : []);

  if (req.method === "GET" && p === "/service-requests") return ok(res, []);
  if (req.method === "GET" && p === "/admin/dashboard") return ok(res, DASHBOARD);
  if (req.method === "GET" && p === `/orders/${CHECKOUT_ORDER_ID}`) return ok(res, orderDetail(CHECKOUT_ORDER_ID, lastCheckout ?? undefined));
  if (req.method === "POST" && p === "/auth/login") {
    const body = await reqBody(req);
    if (!body.email || String(body.password || "").length < 6) return fail(res, 401, "Invalid email or password");
    session = demoUser(body.email);
    return ok(res, { accessToken: "mock-access-token", user: session });
  }
  if (req.method === "POST" && p === "/auth/refresh") return session ? ok(res, { accessToken: "mock-access-token", user: session }) : fail(res, 401, "No active session");
  if (req.method === "POST" && p === "/auth/logout") { session = null; return ok(res, null); }
  if (req.method === "POST" && p === "/orders/checkout") {
    if (!session) return fail(res, 401, "Please sign in");
    lastCheckout = await reqBody(req);
    return ok(res, { id: CHECKOUT_ORDER_ID, number: "BRK-0099" });
  }
  if (req.method === "POST" && p === "/public/newsletter") return ok(res, null);
  if (req.method === "POST" && p === "/service-requests") {
    const body = await reqBody(req);
    if (!session) return fail(res, 401, "Please sign in");
    return ok(res, { id: 1, reference: "SR-0001", serviceId: body.serviceId, details: body.details, status: "SUBMITTED" });
  }
  if (req.method === "GET" && p === "/service-requests/1") return ok(res, { id: 1, reference: "SR-0001", service: "Irembo", status: "SUBMITTED", paid: false, charge: 0, details: "Phone: +250788123456\n\nApply for a service", documents: [], messages: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  if (req.method === "POST" && /^\/service-requests\/\d+\/messages$/.test(p)) return ok(res, null);
  if (p === "/tickets") return ok(res, []);
  return fail(res, 404, `No mock for ${req.method} ${p}`);
}).listen(8080, "127.0.0.1", () => console.log("mock API on 8080"));
