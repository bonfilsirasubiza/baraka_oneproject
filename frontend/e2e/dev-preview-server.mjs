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
const done = (res, message) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ success: true, data: null, message })); };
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
// Same permission sets as the real Super Admin and Admin roles (see database/migrations).
const SUPER_ADMIN_PERMISSIONS = ["PRODUCT_CREATE", "PRODUCT_READ", "PRODUCT_UPDATE", "PRODUCT_DELETE", "STOCK_IN", "STOCK_OUT", "STOCK_TRANSFER_APPROVE", "ORDER_MANAGE", "DELIVERY_ASSIGN", "DELIVERY_EXECUTE", "PROMOTION_MANAGE", "ADVERTISEMENT_MANAGE", "FINANCE_READ", "EXPENSE_MANAGE", "EXPENSE_APPROVE", "REFUND_APPROVE", "PAYMENT_RECORD", "REPORT_EXPORT", "USER_MANAGE", "ROLE_MANAGE", "SERVICE_REQUEST_HANDLE", "SUPPORT_HANDLE", "SUPPLIER_MANAGE", "CONTENT_MANAGE", "AUDIT_LOG_READ", "SYSTEM_SETTINGS_MANAGE", "BOOKING_HANDLE", "WALLET_VIEW"];
const ADMIN_PERMISSIONS = ["PRODUCT_CREATE", "PRODUCT_READ", "PRODUCT_UPDATE", "PRODUCT_DELETE", "STOCK_IN", "STOCK_OUT", "ORDER_MANAGE", "DELIVERY_ASSIGN", "DELIVERY_EXECUTE", "PROMOTION_MANAGE", "ADVERTISEMENT_MANAGE", "REPORT_EXPORT", "SERVICE_REQUEST_HANDLE", "SUPPORT_HANDLE", "SUPPLIER_MANAGE", "CONTENT_MANAGE", "BOOKING_HANDLE", "WALLET_VIEW"];
// Preview rule: any email with "superadmin" gets Super Admin, any other email with "admin" gets Admin, all others stay customers.
const roleFor = (email) => {
  const e = String(email || "").toLowerCase();
  if (e.includes("superadmin")) return { label: "Super Admin", permissions: SUPER_ADMIN_PERMISSIONS };
  if (e.includes("admin")) return { label: "Admin", permissions: ADMIN_PERMISSIONS };
  return { label: "Customer", permissions: [] };
};
const demoUser = (email) => {
  const mail = String(email || "aline@example.com").trim();
  const role = roleFor(mail);
  const name = role.label === "Super Admin" ? "Preview Super Admin" : role.label === "Admin" ? "Preview Admin" : "Aline Uwase";
  return { id: 1, fullName: name, email: mail, phone: "+250788123456", district: "Gasabo", permissions: role.permissions };
};
const demoAccount = (user) => ({ id: user.id, fullName: user.fullName, email: user.email, phone: user.phone, district: user.district, address: "" });

// ---- Preview admin data (demo only, kept in memory) ----
const nowIso = () => new Date().toISOString();
const MOCK_ROLES = [
  { id: 1, code: "SUPER_ADMIN", name: "Super Admin", permissions: SUPER_ADMIN_PERMISSIONS.join(",") },
  { id: 2, code: "ADMIN", name: "Admin", permissions: ADMIN_PERMISSIONS.join(",") },
  { id: 3, code: "CUSTOMER", name: "Customer", permissions: "" },
];
let nextUserId = 100;
const users = [
  { id: 1, fullName: "Preview Super Admin", email: "superadmin@baraka.test", phone: "+250788000010", roles: "SUPER_ADMIN", status: "ACTIVE" },
  { id: 2, fullName: "Preview Admin", email: "admin@baraka.test", phone: "+250788000011", roles: "ADMIN", status: "ACTIVE" },
  { id: 3, fullName: "Aline Uwase", email: "aline@example.com", phone: "+250788123456", roles: "CUSTOMER", status: "ACTIVE" },
  { id: 4, fullName: "Eric Mugisha", email: "eric@example.com", phone: "+250788654321", roles: "CUSTOMER", status: "SUSPENDED" },
];
const adminProducts = PRODUCTS.map((p) => ({
  ...p, purchaseCost: Math.round(Number(p.price) * 0.7), minStock: 3, published: true, active: true,
  featured: Boolean(p.featured), supplierId: 1, brandId: null, barcode: null,
}));
const warehouses = [{ id: 1, name: "Main warehouse", location: "Kigali", active: true }];
const suppliers = [{ id: 1, name: "Demo supplier", contactPerson: "Jean", phone: "+250788000001", email: "supplier@example.com", address: "Kigali", active: true }];
const adminOrders = [
  { id: 101, number: "BRK-0101", contactName: "Aline Uwase", status: "PENDING", paymentStatus: "UNPAID", paymentMethod: "COD", subtotal: 165000, discount: 0, deliveryFee: 1500, total: 166500, tax: 0, zoneId: 1, createdAt: nowIso(),
    items: [{ id: 1, productId: 1, name: PRODUCTS[0]?.name ?? "Product", quantity: 1, unitPrice: 165000, lineTotal: 165000, returnedQty: 0 }] },
  { id: 102, number: "BRK-0102", contactName: "Eric Mugisha", status: "DELIVERED", paymentStatus: "PAID", paymentMethod: "MTN_MOMO", subtotal: 3500, discount: 0, deliveryFee: 1500, total: 5000, tax: 0, zoneId: 1, createdAt: nowIso(),
    items: [{ id: 1, productId: 1, name: PRODUCTS[0]?.name ?? "Product", quantity: 1, unitPrice: 3500, lineTotal: 3500, returnedQty: 0 }] },
  { id: 103, number: "BRK-0103", contactName: "Aline Uwase", status: "CONFIRMED", paymentStatus: "PAID", paymentMethod: "CASH", subtotal: 8500, discount: 0, deliveryFee: 0, total: 8500, tax: 0, zoneId: null, createdAt: nowIso(),
    items: [{ id: 1, productId: 2, name: PRODUCTS[1]?.name ?? "Product", quantity: 1, unitPrice: 8500, lineTotal: 8500, returnedQty: 0 }] },
];
const orderDetailOf = (o) => ({ ...o, history: [{ toStatus: o.status, createdAt: o.createdAt }], deliveryCode: null, invoiceNumber: null });
const REPORT_PERMS = { finance: "FINANCE_READ", sales: "FINANCE_READ", orders: "ORDER_MANAGE", products: "FINANCE_READ", customers: "USER_MANAGE", stock: "REPORT_EXPORT" };
const reportRows = (name) => {
  if (name === "orders") return adminOrders.map((o) => ({ number: o.number, contact_name: o.contactName, status: o.status, payment_status: o.paymentStatus, total: o.total, created_at: o.createdAt }));
  if (name === "products") return adminProducts.slice(0, 5).map((p) => ({ name: p.name, units: p.available, sales: Number(p.price) * 5, cost: p.purchaseCost * 5 }));
  if (name === "customers") return users.filter((u) => u.roles === "CUSTOMER").map((u) => ({ full_name: u.fullName, email: u.email, orders: 2, paid_total: 171500 }));
  if (name === "stock") return adminProducts.map((p) => ({ sku: p.sku, name: p.name, warehouse: warehouses[0].name, on_hand: p.available, reserved: 0, avg_cost: p.purchaseCost, value: p.available * p.purchaseCost }));
  if (name === "finance") return [{ metric: "revenue", amount: 950000 }, { metric: "order_count", amount: 18 }];
  return [{ day: nowIso().slice(0, 10), orders: 3, total: 180000, discounts: 10000 }];
};
const pageOf = (list, url, size = 20) => {
  const page = Math.max(0, Number(url.searchParams.get("page")) || 0);
  const n = Math.max(1, Number(url.searchParams.get("size")) || size);
  return { items: list.slice(page * n, page * n + n), total: list.length, size: n, page };
};

async function adminRoute(req, res, p, url) {
  if (!session) return fail(res, 401, "Please sign in");
  const perms = roleFor(session.email).permissions;
  if (perms.length === 0) return fail(res, 403, "You do not have permission to do this");
  const body = req.method === "GET" || req.method === "DELETE" ? {} : await readJson(req);

  // Users
  if (p === "/admin/users" && req.method === "GET") {
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const role = url.searchParams.get("role") || "";
    const status = url.searchParams.get("status") || "";
    let list = users.filter((u) => (!q || `${u.fullName} ${u.email} ${u.phone}`.toLowerCase().includes(q)) && (!role || u.roles.split(",").includes(role)) && (!status || u.status === status));
    const sort = url.searchParams.get("sort") || "id";
    const dir = url.searchParams.get("dir") === "asc" ? 1 : -1;
    list = [...list].sort((a, b) => String(a[sort] ?? "").localeCompare(String(b[sort] ?? ""), undefined, { numeric: true }) * dir);
    return ok(res, pageOf(list, url, 10));
  }
  if (p === "/admin/users" && req.method === "POST") {
    const row = { id: nextUserId++, fullName: body.fullName, email: body.email, phone: body.phone, roles: (body.roles ?? []).join(","), status: "ACTIVE" };
    users.unshift(row);
    return ok(res, row);
  }
  const um = p.match(/^\/admin\/users\/(\d+)(?:\/(status|roles|reset-password))?$/);
  if (um) {
    const row = users.find((u) => u.id === Number(um[1]));
    if (!row) return fail(res, 404, "User not found");
    const action = um[2];
    if (!action && req.method === "PUT") { Object.assign(row, { fullName: body.fullName, email: body.email, phone: body.phone }); return ok(res, row); }
    if (!action && req.method === "DELETE") { row.status = "DEACTIVATED"; return ok(res, null); }
    if (action === "status" && req.method === "PUT") { row.status = body.status; return ok(res, row); }
    if (action === "roles" && req.method === "PUT") { row.roles = (body.roles ?? []).join(","); return ok(res, row); }
    if (action === "reset-password" && req.method === "POST") return ok(res, null);
  }

  // Roles and permissions
  if (p === "/admin/roles" && req.method === "GET") {
    return ok(res, { roles: MOCK_ROLES, permissions: SUPER_ADMIN_PERMISSIONS.map((code) => ({ code, description: code })) });
  }
  const rm = p.match(/^\/admin\/roles\/(\d+)\/permissions$/);
  if (rm && req.method === "PUT") {
    const role = MOCK_ROLES.find((r) => r.id === Number(rm[1]));
    if (!role) return fail(res, 404, "Role not found");
    role.permissions = (body.permissions ?? []).join(",");
    return ok(res, role);
  }

  // Reports
  if (p === "/admin/reports" && req.method === "GET") {
    return ok(res, Object.entries(REPORT_PERMS).filter(([, perm]) => perms.includes(perm)).map(([name]) => name));
  }
  const rep = p.match(/^\/admin\/reports\/([a-z-]+)$/);
  if (rep && req.method === "GET") {
    const name = rep[1];
    if (!REPORT_PERMS[name]) return fail(res, 404, "Report not found");
    if (!perms.includes(REPORT_PERMS[name])) return fail(res, 403, "You do not have permission to view this report");
    if (url.searchParams.get("format") && url.searchParams.get("format") !== "json") {
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "content-disposition": `attachment; filename="${name}.csv"` });
      return res.end("Report export preview\n");
    }
    return ok(res, reportRows(name));
  }

  // Orders
  if (p === "/admin/orders" && req.method === "GET") {
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const status = url.searchParams.get("status") || "";
    const list = adminOrders.filter((o) => (!q || `${o.number} ${o.contactName}`.toLowerCase().includes(q)) && (!status || o.status === status));
    return ok(res, pageOf(list, url, 20));
  }
  const oa = p.match(/^\/admin\/orders\/(\d+)\/(confirm|status|return)$/);
  if (oa && req.method === "POST") {
    const o = adminOrders.find((x) => x.id === Number(oa[1]));
    if (!o) return fail(res, 404, "Order not found");
    if (oa[2] === "confirm") o.status = "CONFIRMED";
    if (oa[2] === "status") o.status = body.status;
    return ok(res, o);
  }
  if (p === "/admin/payments" && req.method === "POST") {
    const o = adminOrders.find((x) => x.id === Number(body.orderId));
    if (o) o.paymentStatus = "PAID";
    return ok(res, null);
  }

  // Manage records: products, suppliers and other resource lists
  const resList = p.match(/^\/admin\/resources\/([a-z-]+)$/);
  if (resList) {
    const name = resList[1];
    if (req.method === "GET") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      let list = [];
      if (name === "products") {
        list = adminProducts.filter((x) => (!q || `${x.name} ${x.sku}`.toLowerCase().includes(q))
          && (url.searchParams.get("published") === null || String(Boolean(x.published)) === url.searchParams.get("published"))
          && (url.searchParams.get("active") === null || String(Boolean(x.active)) === url.searchParams.get("active"))
          && (url.searchParams.get("featured") === null || String(Boolean(x.featured)) === url.searchParams.get("featured")));
      } else if (name === "suppliers") list = suppliers;
      else if (name === "warehouses") list = warehouses;
      else if (name === "categories") list = STORE.categories.map((c) => ({ ...c, active: true, parentId: null, sortOrder: 0 }));
      else if (name === "brands") list = (STORE.brands ?? []).map((b) => ({ ...b, active: true }));
      else if (name === "promotions") list = STORE.promotions ?? [];
      else if (name === "delivery-zones") list = STORE.zones ?? [];
      else if (name === "digital-services") list = STORE.services ?? [];
      else if (name === "content" || name === "stories") list = STORE.content ?? [];
      return ok(res, pageOf(list.filter((x) => !q || String(x.name ?? x.title ?? "").toLowerCase().includes(q)), url, 20));
    }
    if (req.method === "POST") {
      const list = name === "products" ? adminProducts : name === "suppliers" ? suppliers : null;
      const row = { id: list ? Math.max(0, ...list.map((x) => Number(x.id) || 0)) + 1 : nextUserId++, ...body };
      if (list) list.unshift(row);
      return ok(res, row);
    }
  }
  const resItem = p.match(/^\/admin\/resources\/([a-z-]+)\/(\d+)$/);
  if (resItem) {
    const name = resItem[1];
    const list = name === "products" ? adminProducts : name === "suppliers" ? suppliers : name === "warehouses" ? warehouses : null;
    const row = list?.find((x) => x.id === Number(resItem[2]));
    if (row) {
      if (req.method === "PUT") { Object.assign(row, body); return ok(res, row); }
      if (req.method === "DELETE") { row.active = false; return ok(res, null); }
    }
    return ok(res, null);
  }

  return fail(res, 404, `No mock for ${req.method} ${p}`);
}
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
  if (req.method === "GET" && p === "/account") return ok(res, session ? demoAccount(session) : { fullName: "Aline Uwase", email: "aline@example.com", phone: "+250788123456", district: "Gasabo", address: "" });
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
  if (req.method === "POST" && p === "/auth/forgot-password") return done(res, "If the account exists, a reset link has been sent");
  if (req.method === "POST" && p === "/auth/reset-password") {
    const body = await reqBody(req);
    if (!body.token) return fail(res, 400, "This link is invalid or has expired");
    if (String(body.password || "").length < 8) return fail(res, 400, "Password must have at least 8 characters");
    return done(res, "Password changed. Please sign in");
  }
  if (req.method === "POST" && p === "/auth/verify-email") {
    const body = await reqBody(req);
    if (!body.token) return fail(res, 400, "This link is invalid or has expired");
    return done(res, "Email verified");
  }
  if (req.method === "POST" && p === "/auth/verify-email-code") {
    const body = await reqBody(req);
    if (!body.email || String(body.code || "") !== "123456") return fail(res, 400, "Wrong code. 4 tries left.");
    return done(res, "Email verified. You can sign in now.");
  }
  if (req.method === "POST" && p === "/auth/resend-code") {
    const body = await reqBody(req);
    return done(res, "We sent a new 6-digit code to " + String(body.email || "your email") + ".");
  }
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
  if (req.method === "POST" && p === "/auth/resend-verification") return done(res, "We sent a new 6-digit code to your email.");
  // ---- Preview admin screens: orders, users, roles, reports, products ----
  if (p === "/admin/images" && req.method === "POST") return ok(res, { url: "https://placehold.co/600x600?text=Product" });
  const om = p.match(/^\/orders\/(\d+)$/);
  if (req.method === "GET" && om) {
    const o = adminOrders.find((x) => x.id === Number(om[1]));
    if (o) return ok(res, orderDetailOf(o));
  }
  const cancel = p.match(/^\/orders\/(\d+)\/cancel$/);
  if (req.method === "POST" && cancel) {
    const o = adminOrders.find((x) => x.id === Number(cancel[1]));
    if (o) o.status = "CANCELLED";
    return ok(res, null);
  }
  if (p.startsWith("/admin/")) return adminRoute(req, res, p, url);
  if (p === "/tickets") return ok(res, []);
  return fail(res, 404, `No mock for ${req.method} ${p}`);
}).listen(8080, "127.0.0.1", () => console.log("mock API on 8080"));
