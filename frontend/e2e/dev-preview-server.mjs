/**
 * Local preview mock API for design checks (NOT production code).
 * Serves the same fixture shapes as e2e/mock-api.js on port 8080 so the Vite
 * dev server can render the shop without the Spring Boot backend.
 * Run: node e2e/dev-preview-server.mjs
 */
import http from "node:http";
import { CHECKOUT_ORDER_ID, DASHBOARD, orderDetail } from "./fixtures.js";
import { PRODUCTS, STORE } from "./preview-catalog.js";

const ok = (res, data) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ success: true, data })); };
const fail = (res, status, message) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify({ success: false, message })); };
const readJson = (req) => new Promise((resolve) => {
  let raw = "";
  req.on("data", (c) => { raw += c; });
  req.on("end", () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
});

// In-memory product gallery for preview only. Shape matches ProductImageController.
let nextImageId = 1;
const gallery = new Map(); // productId -> [{id, productId, url, sortOrder}]
const imagesOf = (productId) => [...(gallery.get(productId) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
const GALLERY_URL = /^(https?:\/\/\S+|\/api\/v1\/public\/images\/[A-Za-z0-9._-]+)$/;

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname.replace(/^\/api\/v1/, "");
  if (req.method === "GET" && p === "/public/store") return ok(res, STORE);
  if (req.method === "GET" && p === "/products") {
    let items = [...PRODUCTS].map((x) => ({ ...x, images: imagesOf(x.id).map((i) => ({ url: i.url })) }));
    const q = url.searchParams.get("q");
    if (q) items = items.filter((x) => `${x.name} ${x.brand} ${x.category}`.toLowerCase().includes(q.toLowerCase()));
    return ok(res, { items, total: items.length, size: 12, page: 0 });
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
      if (!GALLERY_URL.test(link)) return fail(res, 400, "Image URL must start with http:// or https://, or be an uploaded photo");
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
        if (!GALLERY_URL.test(link)) return fail(res, 400, "Image URL must start with http:// or https://, or be an uploaded photo");
        row.url = link;
      }
      if (body.sortOrder != null) row.sortOrder = Number(body.sortOrder);
      return ok(res, row);
    }
    return fail(res, 405, "Method not allowed");
  }
  if (req.method === "GET" && p === "/wishlist") return ok(res, []);
  if (req.method === "GET" && p === "/account/notifications") return ok(res, []);
  if (req.method === "GET" && p === "/account") return ok(res, { fullName: "Aline Uwase", email: "aline@example.com", phone: "+250788123456", district: "Gasabo", address: "" });
  if (req.method === "GET" && p === "/orders") return ok(res, []);
  if (req.method === "GET" && p === "/service-requests") return ok(res, []);
  if (req.method === "GET" && p === "/admin/dashboard") return ok(res, DASHBOARD);
  if (req.method === "GET" && p === `/orders/${CHECKOUT_ORDER_ID}`) return ok(res, orderDetail(CHECKOUT_ORDER_ID));
  if (req.method === "POST" && p === "/auth/refresh") return fail(res, 401, "No active session");
  if (p === "/tickets") return ok(res, []);
  return fail(res, 404, `No mock for ${req.method} ${p}`);
}).listen(8080, "127.0.0.1", () => console.log("mock API on 8080"));
