import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useInfiniteQuery, useQueries } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownUp, Filter, Grid2X2, Heart, List, SearchX, ShoppingCart, SlidersHorizontal, Trash2, X, Zap } from "lucide-react";
import SearchBox from "../components/SearchBox";
import { toast } from "sonner";
import { api, errorText, useApi } from "../lib/api";
import { catalogApi } from "../services";
import { money, promoText, stockLabel, words } from "../lib/format";
import { Countdown, FlashSaleStrip, timedPromotions } from "../components/FlashSale";
import { useCompare } from "../lib/client";
import { cn } from "../lib/cn";
import { Badge, Breadcrumbs, Chip, Drawer, Empty, ErrorState, GridSkeleton, PageHeader, Query, Skeleton } from "../components/ui";
import ProductCard, { ProductGrid, addToCart } from "../components/ProductCard";
import { ProductImage, RatingStars } from "../components/ProductImage";
import { CATEGORY_BY_SLUG, subLabel } from "../data/categories";
import { visibleCategories, findCategory, isExcludedProduct, productMatchesSub } from "../lib/catalog";
import { useWishlistToggle } from "../lib/wishlist";
import Seo from "../components/Seo";

/* "new" is the default order: most wanted category first (phones, then
 * accessories, then other items). */
const SORTS = [
  ["new", "shop.sortRecommended"], ["popular", "shop.sortPopular"], ["rating", "shop.sortRating"], ["price_asc", "shop.sortAsc"], ["price_desc", "shop.sortDesc"], ["name", "shop.sortName"],
];
const CONDITIONS = [["NEW", "New"], ["USED", "Used"], ["REFURBISHED", "Refurbished"]];
const PRICE_MAX = 1_000_000;

function FilterPanel({ categories, activeCat, sub, setCategory, setSub, params, set, clearAll }) {
  const { t } = useTranslation();
  const store = useApi("/public/store", null, { staleTime: 300_000 }).data;
  const brands = store?.brands ?? [];
  const get = (k) => params.get(k) ?? "";
  const maxPrice = Number(get("maxPrice") || PRICE_MAX);
  const meta = activeCat ? CATEGORY_BY_SLUG[activeCat.slug] : null;
  const groups = meta?.groups ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold"><SlidersHorizontal className="h-4 w-4 text-brand" />{t("shop.filters")}</p>
        <button type="button" className="text-xs font-semibold text-brand hover:underline" onClick={clearAll}>{t("shop.clearAll")}</button>
      </div>
      <fieldset>
        <legend className="label">{t("shop.category")}</legend>
        <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-1.5 py-1 text-sm hover:bg-elevated">
            <input type="radio" name="category" className="accent-brand" checked={!activeCat} onChange={() => setCategory("")} />{t("shop.allCategories")}
          </label>
          {categories.map((c) => (
            <label key={c.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-1.5 py-1 text-sm hover:bg-elevated">
              <input type="radio" name="category" className="accent-brand" checked={activeCat?.slug === c.slug} onChange={() => setCategory(c.slug)} />{c.name}
            </label>
          ))}
        </div>
      </fieldset>
      {activeCat && groups.length > 0 && (
        <div>
          <label className="label" htmlFor="filter-sub">{t("shop.subcategory")}</label>
          <select id="filter-sub" className="input" value={sub} onChange={(e) => setSub(e.target.value)}>
            <option value="">{t("shop.allSubcategories", { name: activeCat.name })}</option>
            {groups.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.options.map((o) => <option key={o} value={o}>{subLabel(o)}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="label" htmlFor="filter-brand">{t("shop.brand")}</label>
        <select id="filter-brand" className="input" value={get("brand")} onChange={(e) => set("brand", e.target.value)}>
          <option value="">{t("shop.allBrands")}</option>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>
      <div>
        <p className="label">{t("shop.maxPrice")}</p>
        <input type="range" aria-label={t("shop.maxPrice")} min="0" max={PRICE_MAX} step="10000" value={Math.min(maxPrice, PRICE_MAX)} onChange={(e) => set("maxPrice", e.target.value === String(PRICE_MAX) ? "" : e.target.value)} className="w-full accent-brand" />
        <div className="mt-1.5 flex items-center gap-2 text-xs">
          <input type="number" min="0" inputMode="numeric" aria-label={t("shop.maxPriceAria")} placeholder={t("shop.any")} value={get("maxPrice")} onChange={(e) => set("maxPrice", e.target.value)} className="input py-1.5" />
          <span className="shrink-0 font-semibold text-ink-muted">{t("shop.upTo", { amount: money(maxPrice) })}</span>
        </div>
      </div>
      <fieldset>
        <legend className="label">{t("shop.condition")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {CONDITIONS.map(([v]) => (
            <button key={v} type="button" aria-pressed={get("condition") === v} onClick={() => set("condition", get("condition") === v ? "" : v)}
              className={cn("chip min-h-11 transition duration-200 active:scale-95", get("condition") === v && "border-brand bg-brand/10 text-brand")}>{words(v)}</button>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="filter-rating">{t("shop.rating")}</label>
        <select id="filter-rating" className="input" value={get("minRating")} onChange={(e) => set("minRating", e.target.value)}>
          <option value="">{t("shop.anyRating")}</option>
          <option value="4">{t("shop.starsUp", { n: 4 })}</option>
          <option value="3">{t("shop.starsUp", { n: 3 })}</option>
          <option value="2">{t("shop.starsUp", { n: 2 })}</option>
        </select>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="h-4 w-4 accent-brand" checked={get("inStock") === "true"} onChange={(e) => set("inStock", e.target.checked ? "true" : "")} />
        {t("shop.inStockOnly")}
      </label>
    </div>
  );
}

export function Shop() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const storeQ = useApi("/public/store", null, { staleTime: 300_000 });
  const store = storeQ.data;
  const categories = useMemo(() => visibleCategories(store?.categories ?? []), [store]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const page = Math.max(0, Number(params.get("page") ?? 0) || 0);
  const view = params.get("view") === "list" ? "list" : "grid";
  const catParam = params.get("category") ?? "";
  const sub = params.get("sub") ?? "";
  const activeCat = useMemo(() => findCategory(categories, catParam), [categories, catParam]);
  const meta = activeCat ? CATEGORY_BY_SLUG[activeCat.slug] : null;

  /* Filters and sort go to the API. "page" is kept only in the URL so a
   * refreshed or shared link can load the same number of pages. */
  const listQuery = useMemo(() => {
    const allowed = ["q", "category", "sub", "brand", "minPrice", "maxPrice", "condition", "inStock", "minRating", "sort", "size"];
    const out = Object.fromEntries([...params.entries()].filter(([k]) => allowed.includes(k)));
    // The API takes the numeric category id. The URL keeps the readable slug.
    if (out.category) {
      const c = findCategory(categories, out.category);
      if (c) out.category = String(c.id); else delete out.category;
    }
    if (out.sub) out.sub = out.sub.trim(); else delete out.sub;
    return out;
  }, [params, categories]);

  /* Infinite list: each scroll step appends the next page. It stops when all
   * rows are loaded, so it can never loop forever. */
  const q = useInfiniteQuery({
    queryKey: ["/products", "infinite", listQuery],
    queryFn: ({ pageParam = 0 }) => api.get("/products", { ...listQuery, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, all) => {
      const loaded = all.reduce((n, p) => n + (p.items?.length ?? 0), 0);
      const total = Number(last.total ?? 0);
      return (last.items?.length ?? 0) > 0 && loaded < total ? Number(last.page ?? 0) + 1 : undefined;
    },
    staleTime: 60_000,
  });
  const { data, isPending, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = q;

  /* Remove duplicates by product id (for example when a new product shifts a page). */
  const items = useMemo(() => {
    const map = new Map();
    (data?.pages ?? []).forEach((pg) => (pg.items ?? []).forEach((p) => {
      if (!isExcludedProduct(p) && productMatchesSub(p, sub)) map.set(p.id, p);
    }));
    return [...map.values()];
  }, [data, sub]);
  const total = Number(data?.pages?.[0]?.total ?? items.length);
  const hasResults = !isPending && !isError && items.length > 0;

  /* Deep link with ?page=N: load the earlier pages until page N is included. */
  useEffect(() => {
    if (isPending || isError) return;
    const loadedPage = (data?.pages?.length ?? 1) - 1;
    if (loadedPage < page && hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [page, data?.pages?.length, hasNextPage, isFetchingNextPage, isPending, isError, fetchNextPage]);

  const sentinelRef = useRef(null);
  const loadMore = useCallback((retry = false) => {
    if (!hasNextPage || isFetchingNextPage) return;
    if (isFetchNextPageError && !retry) return;
    fetchNextPage().then((res) => {
      if (!res.data) return;
      const last = res.data.pages.length - 1;
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        if (last > 0) next.set("page", String(last)); else next.delete("page");
        return next;
      }, { replace: true });
    });
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, setParams]);
  const loadMoreRef = useRef(loadMore);
  useEffect(() => { loadMoreRef.current = loadMore; }, [loadMore]);

  /* Skeleton cards appear when the bottom sentinel comes near the screen. */
  useEffect(() => {
    if (!hasResults) return undefined;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver((entries) => { if (entries[0].isIntersecting) loadMoreRef.current?.(); }, { rootMargin: "320px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasResults, items.length]);

  const set = (k, v) => {
    const next = new URLSearchParams(params);
    if (v === "" || v == null || v === false) next.delete(k); else next.set(k, v);
    if (k !== "page") next.delete("page");
    setParams(next);
  };
  const setCategory = (slug) => {
    const next = new URLSearchParams(params);
    next.delete("category"); next.delete("sub"); next.delete("page");
    if (slug) next.set("category", slug);
    setParams(next);
  };
  const setSub = (value) => {
    const next = new URLSearchParams(params);
    next.delete("sub"); next.delete("page");
    if (value) next.set("sub", value);
    setParams(next);
  };
  const clearAll = () => {
    const next = new URLSearchParams();
    if (params.get("q")) next.set("q", params.get("q"));
    setParams(next);
  };

  const activeFilters = [];
  const add = (key, label, remove) => activeFilters.push({ key, label, remove });
  if (activeCat) add("category", activeCat.name, () => setCategory(""));
  if (sub) add("sub", subLabel(sub), () => setSub(""));
  if (params.get("brand") && store) add("brand", store.brands.find((b) => String(b.id) === params.get("brand"))?.name ?? t("shop.brand"), () => set("brand", ""));
  if (params.get("condition")) add("condition", words(params.get("condition")), () => set("condition", ""));
  if (params.get("minRating")) add("minRating", t("shop.starsUp", { n: params.get("minRating") }), () => set("minRating", ""));
  if (params.get("maxPrice")) add("maxPrice", t("shop.under", { amount: money(params.get("maxPrice")) }), () => set("maxPrice", ""));
  if (params.get("minPrice")) add("minPrice", t("shop.from", { amount: money(params.get("minPrice")) }), () => set("minPrice", ""));
  if (params.get("inStock") === "true") add("inStock", t("shop.inStockOnly"), () => set("inStock", ""));

  const searchTerm = params.get("q");
  const filterProps = { categories, activeCat, sub, setCategory, setSub, params, set, clearAll };
  /* Fade and reorder key: changes only when a filter, sort or view changes. */
  const resultKey = [activeCat?.slug ?? "all", sub, params.get("q") ?? "", params.get("sort") ?? "new", params.get("view") ?? "grid", params.get("brand") ?? "", params.get("minPrice") ?? "", params.get("maxPrice") ?? "", params.get("condition") ?? "", params.get("minRating") ?? "", params.get("inStock") ?? ""].join("|");

  return (
    <>
      <Seo title={searchTerm ? `Search: ${searchTerm}` : activeCat ? activeCat.name : "Shop electronics"} description="Shop genuine smartphones, chargers, earphones, batteries, screen protectors, phone pouches, covers, small phones and accessories at BARAKA RWANDA. Real stock, clear prices in RWF and delivery across Rwanda." path="/shop" />
      <Breadcrumbs items={[{ label: t("nav.home"), to: "/" }, { label: t("nav.shop"), to: activeCat ? "/shop" : undefined }, ...(activeCat ? [{ label: activeCat.name }] : [])]} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="h1">{searchTerm ? t("shop.resultsFor", { q: searchTerm }) : activeCat ? activeCat.name : t("shop.title")}</h1>
          <p className="mt-1 text-sm text-ink-muted">{activeCat ? (meta?.tagline || t("shop.subtitle")) : t("shop.subtitle")}</p>
          <div className="mt-3 max-w-xl"><SearchBox key={searchTerm ?? ""} /></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-outline btn-sm min-h-11 lg:hidden" onClick={() => setFiltersOpen(true)}><Filter className="h-3.5 w-3.5" />{t("shop.filters")}{activeFilters.length > 0 && ` (${activeFilters.length})`}</button>
          <div className="relative hidden rounded-control border border-line bg-card p-0.5 sm:flex" role="group" aria-label={t("shop.layout")}>
            {[["", "grid", Grid2X2, "Grid view"], ["list", "list", List, "List view"]].map(([val, key, Icon, label]) => (
              <button key={key} type="button" aria-label={label} aria-pressed={view === key} onClick={() => set("view", val)} className={cn("relative grid h-11 w-11 place-items-center rounded-[0.4rem]", view === key ? "text-on-brand" : "text-ink-muted hover:text-ink")}>
                {view === key && <motion.span layoutId="shop-view-indicator" className="absolute inset-0 rounded-[0.4rem] bg-brand shadow-e1" transition={{ type: "spring", stiffness: 420, damping: 32 }} aria-hidden="true" />}
                <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
              </button>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2 rounded-control border border-line bg-card px-2.5 py-1.5 text-xs font-semibold">
            <ArrowDownUp className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span className="sr-only">{t("shop.sortLabel")}</span>
            <select aria-label={t("shop.sortLabel")} value={params.get("sort") === "newest" ? "new" : params.get("sort") ?? "new"} onChange={(e) => set("sort", e.target.value === "new" ? "" : e.target.value)} className="bg-transparent text-xs font-semibold outline-none">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
            </select>
          </label>
        </div>
      </div>

      {/* Category row: swipeable on phones, wraps on larger screens. */}
      <div className="mb-3 -mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label={t("shop.category")}>
        <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          <button type="button" onClick={() => setCategory("")} aria-pressed={!activeCat}
            className={cn("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition duration-200 active:scale-95", !activeCat ? "border-brand bg-brand text-on-brand shadow-e1" : "border-line bg-card text-ink-muted hover:border-brand hover:text-ink")}>
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />{t("home.all")}
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" onClick={() => setCategory(c.slug)} aria-pressed={activeCat?.slug === c.slug}
              className={cn("inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition duration-200 active:scale-95", activeCat?.slug === c.slug ? "border-brand bg-brand text-on-brand shadow-e1" : "border-line bg-card text-ink-muted hover:border-brand hover:text-ink")}>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Subcategories of the active category. */}
      {activeCat && meta?.groups?.length > 0 && (
        <div className="mb-4 space-y-2 rounded-card border border-line bg-card p-3">
          {meta.groups.map((g) => (
            <div key={g.label} className="flex flex-col gap-1 sm:flex-row sm:items-center">
              <p className="shrink-0 text-2xs font-bold uppercase tracking-wider text-ink-muted sm:w-28">{g.label}</p>
              <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {g.options.map((opt) => (
                  <button key={opt} type="button" onClick={() => setSub(sub === opt ? "" : opt)} aria-pressed={sub === opt}
                    className={cn("inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold transition duration-200 active:scale-95", sub === opt ? "border-brand bg-brand/10 text-brand" : "border-line bg-elevated text-ink-muted hover:border-brand hover:text-ink")}>
                    {subLabel(opt)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {sub && (
            <button type="button" onClick={() => setSub("")} className="min-h-11 text-xs font-bold text-brand hover:underline">{t("shop.clearFilter")}: {subLabel(sub)}</button>
          )}
        </div>
      )}

      {activeFilters.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {activeFilters.map((f) => <Chip key={f.key} onRemove={f.remove || (() => set(f.key, ""))}>{f.label}</Chip>)}
          <button type="button" className="min-h-11 text-xs font-bold text-danger hover:underline" onClick={clearAll}>{t("shop.clearAll")}</button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="card-flat sticky top-36"><FilterPanel {...filterProps} /></div>
        </aside>

        <div className="min-w-0">
          {isPending ? (
            <div role="status" aria-busy="true" aria-label={t("home.loadingFeatured")}>
              <div className="mb-3 h-5 w-48 skeleton" />
              <GridSkeleton count={8} />
            </div>
          ) : isError ? (
            <ErrorState message={errorText(error)} retry={refetch} />
          ) : items.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="content-fade">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-bold text-ink">{activeCat ? activeCat.name : t("shop.allCategories")}{sub ? ` › ${subLabel(sub)}` : ""}</span>
                <span className="chip">0 {t("shop.products")}</span>
              </div>
              <Empty icon={SearchX} message={t("shop.noProductsFound")}
                action={<button type="button" className="btn-primary btn-sm min-h-11" onClick={clearAll}>{t("shop.showAll")}</button>} />
            </motion.div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={resultKey} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
                <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-bold text-ink">{activeCat ? activeCat.name : t("shop.allCategories")}{sub ? ` › ${subLabel(sub)}` : ""}</span>
                  <span className="chip">{total} {total === 1 ? t("shop.product") : t("shop.products")}</span>
                  <span className="text-xs text-ink-muted">{t("shop.showing", { shown: items.length, total })}</span>
                </div>
                <ProductGrid products={items} variant={view} />
                <div ref={sentinelRef} className="mt-6 flex flex-col items-center gap-3">
                  {isFetchingNextPage && (
                    <div className="w-full" role="status" aria-busy="true" aria-label={t("shop.loadMore", { defaultValue: "Loading more products" })}>
                      <GridSkeleton count={4} />
                    </div>
                  )}
                  {isFetchNextPageError && (
                    <div role="alert" className="flex flex-wrap items-center justify-center gap-2 rounded-card border border-line bg-elevated px-4 py-3 text-sm">
                      <span>{t("home.checkConn")}</span>
                      <button type="button" className="btn-outline btn-sm" onClick={() => loadMore(true)}>{t("common.tryAgain")}</button>
                    </div>
                  )}
                  {hasNextPage && !isFetchingNextPage && !isFetchNextPageError && (
                    <button type="button" className="btn-outline btn-sm" onClick={() => loadMore()}>{t("shop.loadMore", { defaultValue: "Load more products" })}</button>
                  )}
                  {!hasNextPage && !isFetchingNextPage && (
                    <p className="py-2 text-xs font-medium text-ink-muted">{t("shop.endOfResults", { defaultValue: "You have seen all products." })}</p>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title={t("shop.filters")} side="left"
        footer={<button type="button" className="btn-primary min-h-11 w-full" onClick={() => setFiltersOpen(false)}>{t("shop.showResults")}</button>}>
        <FilterPanel {...filterProps} />
      </Drawer>
    </>
  );
}

export function Wishlist() {
  const { t } = useTranslation();
  const q = useApi("/wishlist");
  const { toggle } = useWishlistToggle();
  return (
    <>
      <Seo title="My wishlist" description="Items you saved for later at BARAKA RWANDA." path="/wishlist" />
      <PageHeader title={t("shop.wishlistTitle")} subtitle={t("shop.wishlistSub")}>
        {q.data?.length > 0 && (
          <button type="button" className="btn-primary btn-sm" onClick={() => {
            let added = 0;
            q.data.forEach((p) => { if (stockLabel(p.available).inStock) { added += 1; addToCartNoOpen(p); } });
            if (added) toast.success(t("shop.wishlistAdded", { n: added })); else toast.error(t("shop.wishlistNoStock"));
          }}><ShoppingCart className="h-4 w-4" />{t("shop.addAll")}</button>
        )}
      </PageHeader>
      <Query q={q} skeleton={<GridSkeleton count={4} />}>
        {(list) => list.length === 0 ? <Empty icon={Heart} message={t("shop.wishlistEmpty")} action={<Link to="/shop" className="btn-primary btn-sm">{t("common.browseProducts")}</Link>} /> : (
          <>
            <ProductGrid products={list} />
            <div className="mt-4 flex flex-wrap gap-2">
              {list.map((p) => <button key={p.id} type="button" className="btn-danger btn-sm" onClick={() => toggle(p)}><Trash2 className="h-3.5 w-3.5" />{t("common.remove")} {p.name}</button>)}
            </div>
          </>
        )}
      </Query>
    </>
  );
}

function addToCartNoOpen(p) {
  // Uses cart directly to avoid opening the drawer once per item.
  import("../lib/cart").then(({ cart }) => cart.add(p));
}

export function Compare() {
  const { t } = useTranslation();
  const { ids, remove, clear } = useCompare();
  const results = useQueries({
    queries: ids.map((id) => ({ queryKey: [`/products/${id}`, null], queryFn: () => catalogApi.product(id), retry: false })),
  });
  if (ids.length === 0) {
    return <><Seo title={t("shop.compareTitle")} description="Compare products side by side at BARAKA RWANDA." path="/compare" /><PageHeader title={t("shop.compareTitle")} /><Empty message={t("shop.compareEmpty")} action={<Link to="/shop" className="btn-primary btn-sm">{t("common.browseProducts")}</Link>} /></>;
  }
  const loading = results.some((r) => r.isPending);
  const products = results.map((r) => r.data).filter(Boolean);
  const errors = results.filter((r) => r.isError).length;
  const rows = [
    [t("shop.rowPrice"), (p) => <span className="font-extrabold">{money(p.discountPrice ?? p.price)}{p.discountPrice != null && <s className="ml-1 block text-xs font-normal text-ink-muted">{money(p.price)}</s>}</span>],
    [t("shop.condition"), (p) => <Badge value={p.condition} />],
    [t("shop.brand"), (p) => p.brand || "—"],
    [t("shop.category"), (p) => p.category || "—"],
    [t("shop.rating"), (p) => p.rating != null ? <RatingStars value={p.rating} /> : t("common.noReviews")],
    [t("shop.rowAvailability"), (p) => { const s = stockLabel(p.available); return <span className={s.inStock ? "text-success" : "text-danger"}>{s.text}</span>; }],
    [t("shop.rowWarranty"), (p) => p.warrantyMonths > 0 ? t("shop.months", { n: p.warrantyMonths }) : t("shop.none")],
    ["SKU", (p) => p.sku],
  ];
  return (
    <>
      <PageHeader title={t("shop.compareTitle")} subtitle={t("shop.compareSelected", { n: ids.length })}>
        <button type="button" className="btn-outline btn-sm" onClick={clear}>{t("shop.clearComparison")}</button>
      </PageHeader>
      {errors > 0 && <p className="mb-3 rounded-control bg-warning/10 px-3 py-2 text-xs text-warning">{t("shop.compareErrors", { n: errors })}</p>}
      {loading ? <div className="space-y-3"><Skeleton className="h-28 w-full" /><Skeleton className="h-60 w-full" /></div> : products.length === 0 ? <Empty message={t("shop.compareNone")} /> : (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-e1">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-elevated">
                <th scope="col" className="sticky left-0 z-10 w-28 bg-elevated p-3 text-2xs font-bold uppercase text-ink-muted">{t("shop.rowProduct")}</th>
                {products.map((p) => (
                  <td key={p.id} className="min-w-40 p-3 align-top">
                    <div className="relative">
                      <button type="button" className="absolute right-0 top-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-elevated text-ink-muted hover:text-danger" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}><X className="h-3.5 w-3.5" /></button>
                      <Link to={`/product/${p.id}`} className="mx-auto block h-24 w-24 overflow-hidden rounded-control bg-elevated p-1"><ProductImage product={p} /></Link>
                      <Link to={`/product/${p.id}`} className="mt-2 line-clamp-2 block text-center text-sm font-bold hover:text-brand">{p.name}</Link>
                    </div>
                  </td>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, render]) => (
                <tr key={label} className="border-t border-line/70">
                  <th scope="row" className="sticky left-0 z-10 bg-card p-3 text-xs font-bold text-ink-muted">{label}</th>
                  {products.map((p) => <td key={p.id} className="p-3 align-top">{render(p)}</td>)}
                </tr>
              ))}
              <tr className="border-t border-line/70">
                <th scope="row" className="sticky left-0 z-10 bg-card p-3 text-xs font-bold text-ink-muted">{t("common.addToCart")}</th>
                {products.map((p) => {
                  const inStock = stockLabel(p.available).inStock;
                  return <td key={p.id} className="p-3"><button type="button" className="btn-primary btn-sm w-full" disabled={!inStock} onClick={() => addToCart(p)}>{inStock ? t("common.addToCart") : t("stock.out")}</button></td>;
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function Promotions() {
  const { t } = useTranslation();
  const q = useApi("/public/store");
  return (
    <>
      <Seo title="Promotions and offers" description="Real, active discounts on selected electronics at BARAKA RWANDA while stock lasts." path="/promotions" />
      <PageHeader eyebrow={t("shop.promoEyebrow")} title={t("shop.promoTitle")} subtitle={t("shop.promoSub")} />
      <Query q={q} skeleton={<GridSkeleton count={8} />}>
        {(s) => {
          const seen = new Set();
          const offers = [...s.featured, ...s.latest, ...s.bestSellers].filter((p) => {
            if (p.discountPrice == null || seen.has(p.id)) return false;
            seen.add(p.id); return true;
          });
          const banners = s.ads.filter((a) => a.placement !== "HOME_HERO");
          const campaigns = timedPromotions(s.promotions);
          return (
            <>
              <FlashSaleStrip campaigns={s.promotions} className="mb-6" />
              {campaigns.length > 0 && (
                <section aria-label="Active offers" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {campaigns.map((c) => (
                    <article key={c.id} className="offer-sweep card-flat flex flex-col gap-2 border-accent/30 bg-gradient-to-br from-brand/10 via-card to-accent/10">
                      <p className="flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wider text-brand"><Zap className="h-3.5 w-3.5" />{c.scope === "ALL" ? t("shop.scopeAll") : c.scope === "CATEGORY" ? t("shop.scopeCategory") : t("shop.scopeProduct")}</p>
                      <h2 className="text-base font-extrabold leading-snug">{c.name}</h2>
                      <p className="text-sm text-ink-muted">{t("shop.promoApplied", { promo: promoText(c) })}</p>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                        <span className="text-2xs font-bold uppercase tracking-wider text-ink-muted">{t("flash.endsIn")}</span>
                        <Countdown to={c.endsAt} />
                      </div>
                    </article>
                  ))}
                </section>
              )}
              {banners.length > 0 && (
                <div className="mb-6 grid gap-3 md:grid-cols-2">
                  {banners.map((a) => (
                    <div key={a.id} className="card-flat flex items-center gap-4 bg-gradient-to-r from-brand/10 to-accent/10">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-control bg-elevated"><ProductImage product={{ name: a.headline, imageUrl: a.imageUrl }} /></div>
                      <div><p className="text-2xs font-bold uppercase text-warning">{t("shop.sponsored")}</p><h2 className="font-bold">{a.headline}</h2><p className="text-sm text-ink-muted">{a.message}</p></div>
                    </div>
                  ))}
                </div>
              )}
              {offers.length === 0 ? <Empty message={t("shop.promoEmpty")} action={<Link to="/shop" className="btn-primary btn-sm">{t("shop.browseAll")}</Link>} /> : (
                <>
                  <p className="mb-3 text-sm text-ink-muted">{t("shop.onOffer", { n: offers.length })}</p>
                  <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {offers.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
                  </div>
                </>
              )}
            </>
          );
        }}
      </Query>
    </>
  );
}
