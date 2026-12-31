/**
 * Shared shop catalogue rules. Used by the frontend pages AND the local mock
 * API, so the navbar menu, the shop filters and the API always agree.
 * Plain JavaScript only (no React imports).
 */

/* Power banks are removed from the shop, categories, filters and search.
 * Past order records are kept in the database. */
export const EXCLUDED_CATEGORY_SLUGS = ["power-banks"];

const POWER_BANK_TEXT = /power[\s-]*bank/i;

export function isExcludedCategory(category) {
  const slug = String(category?.slug ?? "").toLowerCase();
  const name = String(category?.name ?? "").toLowerCase();
  return EXCLUDED_CATEGORY_SLUGS.includes(slug) || POWER_BANK_TEXT.test(name);
}

export function isExcludedProduct(product) {
  const slug = String(product?.categorySlug ?? "").toLowerCase();
  const cat = String(product?.category ?? "").toLowerCase();
  const name = String(product?.name ?? "");
  return EXCLUDED_CATEGORY_SLUGS.includes(slug)
    || POWER_BANK_TEXT.test(cat)
    || POWER_BANK_TEXT.test(name);
}

/* Most wanted first: phones, then related accessories, then other items. */
export const CATEGORY_ORDER = [
  "smartphones",
  "small-phones",
  "earphones",
  "chargers",
  "batteries",
  "bluetooth",
  "microphones",
  "usb",
  "memory-cards",
  "screen-protectors",
  "phone-covers",
  "phone-pouches",
  "radios",
  "torches",
  "telecommands",
  "multi-sockets",
];

const ORDER_INDEX = Object.fromEntries(CATEGORY_ORDER.map((slug, i) => [slug, i]));

export function categoryRank(slug) {
  const i = ORDER_INDEX[String(slug ?? "").toLowerCase()];
  return i == null ? CATEGORY_ORDER.length : i;
}

/** Shop categories only (no power banks), in the most-wanted order. */
export function visibleCategories(categories = []) {
  return [...categories]
    .filter((c) => c && !isExcludedCategory(c))
    .sort((a, b) => categoryRank(a.slug) - categoryRank(b.slug) || String(a.name).localeCompare(String(b.name)));
}

/** Find a category by slug or numeric id. */
export function findCategory(categories, value) {
  if (value == null || value === "") return null;
  const v = String(value);
  return categories.find((c) => c.slug === v || String(c.id) === v) || null;
}

/** Does a product belong to this category (or one of its child categories)? */
export function productInCategory(product, category, categories = []) {
  if (!category) return true;
  if (String(product.categoryId) === String(category.id)) return true;
  if (product.categorySlug && product.categorySlug === category.slug) return true;
  if (product.category && category.name && product.category.toLowerCase() === String(category.name).toLowerCase()) return true;
  const ids = categories.filter((c) => String(c.parentId ?? c.parent_id) === String(category.id)).map((c) => String(c.id));
  return ids.includes(String(product.categoryId));
}

/** Subcategory text match: name, description, specification or compatible models. */
export function productText(product) {
  return `${product?.name || ""} ${product?.description || ""} ${product?.specifications || ""} ${product?.compatibleModels || ""}`.toLowerCase();
}

export function productMatchesSub(product, sub) {
  const needle = String(sub || "").trim().toLowerCase();
  if (!needle) return true;
  return productText(product).includes(needle);
}

export const SORTS = ["new", "popular", "rating", "price_asc", "price_desc", "name"];

/** Sort a product list. Default keeps category order (most wanted first). */
export function sortProducts(items, sort, categories = [], comparePrice = (p) => Number(p.discountPrice ?? p.price)) {
  const list = [...items];
  if (sort === "price_asc") return list.sort((a, b) => comparePrice(a) - comparePrice(b));
  if (sort === "price_desc") return list.sort((a, b) => comparePrice(b) - comparePrice(a));
  if (sort === "name") return list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  if (sort === "rating") return list.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
  if (sort === "popular") return list.sort((a, b) => (Number(b.sold ?? b.popularity ?? 0) - Number(a.sold ?? a.popularity ?? 0)));
  // Default: category order, then newest first (higher id first).
  const slugOf = (p) => {
    if (p.categorySlug) return p.categorySlug;
    const c = categories.find((x) => String(x.id) === String(p.categoryId) || (x.name && x.name.toLowerCase() === String(p.category || "").toLowerCase()));
    return c?.slug || "";
  };
  return list.sort((a, b) => categoryRank(slugOf(a)) - categoryRank(slugOf(b)) || Number(b.id) - Number(a.id));
}
