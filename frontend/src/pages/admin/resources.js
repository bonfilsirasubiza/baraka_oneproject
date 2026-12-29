const f = (name, type, extra) => ({ name, type, ...extra });
const req = { required: true };
const active = f("active", "checkbox", { default: true });
const from = (source, label = "name") => ({ type: "select", numeric: true, source, optionLabel: label });
const opts = (...o) => ({ type: "select", options: o });
const yesNo = (name, label, on = "Yes", off = "No") => ({ name, label, options: [["true", on], ["false", off]] });

/** Screen definitions for the generic management pages. `columns` defaults to the first five fields. */
export const RESOURCES = {
  products: { title: "Products", addLabel: "Add product", permission: "PRODUCT_READ", create: "PRODUCT_CREATE", update: "PRODUCT_UPDATE", remove: "PRODUCT_DELETE",
    columns: ["imageUrl", "sku", "name", "price", "condition", "published", "active"],
    filters: [{ name: "published", label: "Status", options: [["true", "Published"], ["false", "Draft"]] }, yesNo("active", "Active"), yesNo("featured", "Featured")],
    fields: [
      f("sku", "text", req), f("name", "text", req), f("barcode"), { name: "categoryId", ...from("categories"), required: true }, { name: "brandId", ...from("brands") }, { name: "supplierId", ...from("suppliers") },
      f("price", "number", req), f("discountPrice", "number"), f("purchaseCost", "number", req), f("openingStock", "number", { label: "Opening stock (new products only)", min: 0 }),
      { name: "condition", ...opts("NEW", "USED", "REFURBISHED"), default: "NEW", required: true },
      f("warrantyMonths", "number", { default: 0 }), f("minStock", "number", { default: 3, label: "Low-stock alert level" }), f("imageUrl", "image", { label: "Photo" }), f("description", "textarea"), f("specifications", "textarea"), f("compatibleModels", "textarea", { label: "Compatible phone models" }),
      f("featured", "checkbox"), f("published", "checkbox", { label: "Published (visible in the shop)" }), active] },
  categories: { title: "Categories", permission: "PRODUCT_UPDATE", filters: [yesNo("active", "Active")], fields: [f("name", "text", req), f("slug", "text", req), { name: "parentId", ...from("categories"), label: "Parent category" }, f("sortOrder", "number", { default: 0 }), active] },
  brands: { title: "Brands", permission: "PRODUCT_UPDATE", filters: [yesNo("active", "Active")], fields: [f("name", "text", req), active] },
  warehouses: { title: "Warehouses", permission: "STOCK_TRANSFER_APPROVE", filters: [yesNo("active", "Active")], fields: [f("name", "text", req), f("location"), active] },
  suppliers: { title: "Suppliers", permission: "SUPPLIER_MANAGE", filters: [yesNo("active", "Active")], fields: [f("name", "text", req), f("contactPerson"), f("phone"), f("email", "email"), f("address"), active] },
  purchases: { title: "Purchase orders", permission: "SUPPLIER_MANAGE", columns: ["id", "supplierId", "productId", "quantity", "receivedQty", "unitCost", "status"], fields: [
    { name: "supplierId", ...from("suppliers"), required: true }, { name: "warehouseId", ...from("warehouses"), required: true }, { name: "productId", ...from("products"), required: true },
    f("quantity", "number", { ...req, min: 1 }), f("unitCost", "number", req), f("invoiceRef"), f("paidAmount", "number", { default: 0 })] },
  "delivery-zones": { title: "Delivery zones", permission: "DELIVERY_ASSIGN", columns: ["name", "district", "fee", "etaDays", "active"], filters: [yesNo("active", "Active")], fields: [
    f("name", "text", req), f("district", "text", req), f("sector"), f("fee", "number", req), f("freeOver", "number"), f("etaDays", "number", { default: 1 }), f("codAllowed", "checkbox", { default: true }), active] },
  promotions: { title: "Promotions and coupons", addLabel: "Add promo code", permission: "PROMOTION_MANAGE", filters: [yesNo("active", "Active")], columns: ["name", "code", "kind", "value", "scope", "active"], fields: [
    f("name", "text", req), f("code", "text", { label: "Coupon code (empty = automatic)" }), { name: "kind", ...opts("PERCENT", "FIXED", "BOGO"), required: true }, f("value", "number", req),
    { name: "scope", ...opts("ALL", "PRODUCT", "CATEGORY", "BRAND"), default: "ALL", required: true }, f("targetId", "number", { label: "Product, category or brand ID" }), f("minOrder", "number", { default: 0 }), f("maxDiscount", "number"),
    f("usageLimit", "number"), f("perCustomerLimit", "number"), f("priority", "number", { default: 0 }), f("startsAt", "datetime-local", req), f("endsAt", "datetime-local"), f("firstOrderOnly", "checkbox"), f("stackable", "checkbox"), active] },
  bookings: { title: "Bookings", addLabel: "Add booking", permission: "BOOKING_HANDLE",
    columns: ["reference", "customerName", "serviceName", "preferredDate", "preferredTime", "status"],
    filters: [{ name: "status", label: "Status", options: [["PENDING", "Pending"], ["CONFIRMED", "Confirmed"], ["COMPLETED", "Completed"], ["CANCELLED", "Cancelled"]] }],
    fields: [
      f("customerName", "text", req), f("phone", "tel", req), f("email", "email"), { name: "serviceId", ...from("services"), label: "Service (from the list)" },
      f("serviceName", "text", req), f("preferredDate", "date", req), f("preferredTime", "text", { label: "Preferred time (e.g. 10:00 or morning)" }),
      { name: "status", ...opts("PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"), default: "PENDING", required: true }, f("notes", "textarea")] },
  advertisements: { title: "Advertising campaigns", permission: "ADVERTISEMENT_MANAGE", columns: ["name", "placement", "status", "budget", "spend"], filters: [{ name: "status", label: "Status", options: [["DRAFT", "Draft"], ["PUBLISHED", "Published"], ["PAUSED", "Paused"]] }], fields: [
    f("name", "text", req), f("headline", "text", req), { name: "placement", ...opts("HOME_HERO", "HOME_BANNER", "CATEGORY", "RECOMMENDATION", "PROMO_PAGE"), required: true }, { name: "status", ...opts("DRAFT", "PUBLISHED", "PAUSED"), default: "DRAFT", required: true },
    { name: "productId", ...from("products") }, f("budget", "number", { default: 0 }), f("spend", "number", { default: 0 }), f("priority", "number", { default: 0 }), f("startsAt", "datetime-local", req), f("endsAt", "datetime-local"), f("imageUrl", "image"), f("message", "textarea")] },
  "digital-services": { title: "Services", addLabel: "Add service", permission: "CONTENT_MANAGE", columns: ["name", "institution", "price", "published", "active"], filters: [{ name: "published", label: "Status", options: [["true", "Published"], ["false", "Draft"]] }, yesNo("active", "Active")], fields: [
    f("name", "text", req), f("institution"), f("price", "number", { default: 0, label: "Starting price (RWF)", note: "Leave 0 when there is no fixed price. Staff agree the price on each request." }),
    f("officialUrl", "url", { label: "Official link" }), f("imageUrl", "image", { label: "Service photo" }), f("description", "textarea", req),
    f("published", "checkbox", { default: true, label: "Published (ready for requests and bookings)" }), { ...active, label: "Available" }] },
  content: { title: "Landing page content", permission: "CONTENT_MANAGE", filters: [yesNo("active", "Active")], columns: ["slot", "title", "sortOrder", "active"], fields: [{ name: "slot", ...opts("HERO", "TESTIMONIAL"), required: true }, f("title", "text", req), f("sortOrder", "number", { default: 0 }), f("body", "textarea"), f("imageUrl", "image", { label: "Photo" }), active] },
  stories: { title: "Stories", permission: "CONTENT_MANAGE", filters: [yesNo("active", "Active")], columns: ["slot", "title", "sortOrder", "active"], fields: [{ name: "slot", ...opts("STORY", "TESTIMONIAL"), default: "STORY", required: true }, f("title", "text", req), f("sortOrder", "number", { default: 0 }), f("body", "textarea"), f("imageUrl", "image", { label: "Photo" }), active] },
  warranties: { title: "Warranties", permission: "SUPPORT_HANDLE", columns: ["serialNumber", "customerPhone", "startsOn", "endsOn"], noDelete: true, fields: [
    { name: "productId", ...from("products"), required: true }, f("serialNumber", "text", req), f("customerPhone", "tel", req), f("startsOn", "date", req), f("endsOn", "date", req), f("orderId", "number")] },
  repairs: { title: "Repair jobs", permission: "SUPPORT_HANDLE", columns: ["reference", "customerName", "device", "status", "cost"], filters: [{ name: "status", label: "Status", options: [["RECEIVED", "Received"], ["INSPECTING", "Inspecting"], ["REPAIRING", "Repairing"], ["READY", "Ready"], ["COLLECTED", "Collected"], ["CANCELLED", "Cancelled"]] }], fields: [
    f("customerName", "text", req), f("customerPhone", "tel", req), f("device", "text", req), { name: "status", ...opts("RECEIVED", "INSPECTING", "REPAIRING", "READY", "COLLECTED", "CANCELLED"), default: "RECEIVED", required: true }, f("cost", "number", { default: 0 }), f("technicianId", "number", { label: "Technician user ID" }), f("problem", "textarea", req)] },
  expenses: { title: "Expenses", permission: "EXPENSE_MANAGE", columns: ["spentOn", "category", "amount", "reference", "status"], noDelete: true, filters: [{ name: "status", label: "Status", options: [["PENDING", "Pending"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"]] }], fields: [
    { name: "category", ...opts("RENT", "SALARIES", "ELECTRICITY", "INTERNET", "TRANSPORT", "MARKETING", "PACKAGING", "MAINTENANCE", "OTHER"), required: true }, f("amount", "number", { ...req, min: 1 }), f("spentOn", "date", req), f("reference", "text", req)] },
};
