import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import i18n from "../i18n";
import { Bell, Eye, Minus, Plus, ShieldCheck, ShoppingCart, Star } from "lucide-react";
import { toast } from "sonner";
import { cart, cartDrawer } from "../lib/cart";
import { compare, useCompare } from "../lib/client";
import { money, percentOff, stockLabel } from "../lib/format";
import { analytics } from "../lib/analytics";
import { useApi } from "../lib/api";
import { usePrefersReducedMotion } from "../lib/motion";
import { useWishlistToggle } from "../lib/wishlist";
import { cn } from "../lib/cn";
import { Badge, Modal, Query } from "./ui";
import { ProductImage, RatingStars } from "./ProductImage";
import TiltCard from "./TiltCard";
import FloatImage from "./FloatImage";
import GlassHeart from "./GlassHeart";
import HoverPreview from "./effects/HoverPreview";
import { useFlyToCart } from "./FlyToCart";

const CONDITION_TONE = { NEW: "blue", USED: "amber", REFURBISHED: "cyan" };

export function addToCart(product, quantity = 1) {
  if (cart.add(product, quantity)) {
    analytics.cartAdd(product.id, quantity, Number(product.discountPrice ?? product.price) * quantity);
    toast.success(i18n.t("common.addedTitle", { name: product.name }), { description: money(product.discountPrice ?? product.price) });
    cartDrawer.open();
    return true;
  }
  toast.error(i18n.t("common.outOfStockToast"));
  return false;
}

/** Premium card used across the shop, homepage, wishlist, compare and quick view. */
export default function ProductCard({ p, product, variant = "grid", priority = false, index = 0 }) {
  const { t } = useTranslation();
  const reduced = usePrefersReducedMotion();
  const item = product ?? p;
  const { toggle, isWished } = useWishlistToggle();
  const { has, toggle: toggleCompare, ids } = useCompare();
  const [quick, setQuick] = useState(false);
  const { fly, layer } = useFlyToCart();
  const stock = stockLabel(item.available);
  const off = percentOff(item.price, item.discountPrice);
  const wished = isWished(item.id);
  const delay = reduced ? 0 : Math.min(index, 7) * 0.055;

  const wishBtn = (
    <button type="button" aria-label={wished ? t("common.removeWishlist", { name: item.name }) : t("common.addWishlist", { name: item.name })} aria-pressed={wished}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(item); }}
      className={cn("z-10 grid h-11 w-11 place-items-center rounded-full border border-line/80 bg-card/95 shadow-e1 backdrop-blur transition-transform duration-200 hover:scale-105 active:scale-90", wished ? "text-danger" : "text-ink-muted hover:text-danger")}>
      <GlassHeart active={wished} size={18} />
    </button>
  );

  const previewNode = (
    <div className="space-y-2">
      <div className="aspect-square overflow-hidden rounded-control bg-elevated p-2"><ProductImage product={item} /></div>
      <p className="line-clamp-2 text-sm font-bold">{item.name}</p>
      <p className="text-sm font-extrabold text-brand">{money(item.discountPrice ?? item.price)}</p>
      <p className="text-2xs text-ink-muted">{stock.text} · {item.category}{item.brand ? ` · ${item.brand}` : ""}</p>
    </div>
  );

  const compareBox = (
    <label className="flex cursor-pointer items-center gap-1.5 text-2xs font-semibold text-ink-muted" onClick={(e) => e.stopPropagation()}>
      <input type="checkbox" className="h-4 w-4 accent-brand" checked={has(item.id)} disabled={!has(item.id) && ids.length >= 4}
        onChange={() => { if (!has(item.id) && ids.length >= 4) { toast.info(t("common.compareMax")); return; } toggleCompare(item.id); }} />
      {t("common.compare")}
    </label>
  );

  if (variant === "row") {
    return (
      <article className="card-flat flex gap-3 p-3 transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-e2">
        <Link to={`/product/${item.id}`} className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-control bg-elevated p-1">
          <ProductImage product={item} className="transition duration-300 hover:scale-105" />
        </Link>
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-2xs font-semibold uppercase tracking-wide text-ink-muted">{item.brand || item.category}</p>
          <Link to={`/product/${item.id}`} className="line-clamp-2 text-sm font-semibold hover:text-brand">{item.name}</Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-bold">{money(item.discountPrice ?? item.price)}</span>
            {item.discountPrice != null && <s className="text-xs text-ink-muted">{money(item.price)}</s>}
            {!stock.inStock && <Badge value="OUT OF STOCK" />}
          </div>
          <div className="mt-auto flex items-center gap-2 pt-1">
            <button type="button" className="btn-primary btn-sm" disabled={!stock.inStock} onClick={(e) => { fly(e, item); addToCart(item); }}><ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />{t("common.add")}</button>
            {wishBtn}
          </div>
        </div>
        {layer}
      </article>
    );
  }

  return (
    <>
      <motion.article
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: reduced ? 0.2 : 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
        className="group relative h-full"
      >
        <TiltCard max={6} className="h-full">
        <div className="relative flex h-full flex-col overflow-hidden rounded-card border border-line/80 bg-card shadow-depth1 transition-[transform,box-shadow,border-color] duration-300 ease-out [transform-style:preserve-3d] group-hover:-translate-y-1 group-hover:border-brand/30 group-hover:shadow-depth3">
        <div className="relative m-2 aspect-square overflow-hidden rounded-[1.15rem] bg-elevated [transform:translateZ(18px)]">
          <HoverPreview preview={previewNode} onTap={() => setQuick(true)} label={t("common.preview", { name: item.name })} className="h-full w-full">
            <Link to={`/product/${item.id}`} aria-label={item.name} className="block h-full w-full">
              <FloatImage className="h-full p-1">
                <ProductImage product={item} priority={priority} className="h-full transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
              </FloatImage>
            </Link>
          </HoverPreview>
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
            <Badge value={item.condition} tone={CONDITION_TONE[item.condition] ?? "grey"} />
            {off > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-2xs font-extrabold text-on-accent shadow">-{off}%</span>}
          </div>
          <div className="absolute right-2.5 top-2.5">{wishBtn}</div>
          <div className="absolute inset-x-2 bottom-2 flex translate-y-0 items-center justify-between gap-1.5 opacity-100 transition duration-200">
            <button type="button" className="btn-secondary btn-sm min-w-0 grow justify-center gap-1 rounded-full border-line/70 bg-card/95 px-1.5 text-2xs font-bold shadow-e2 backdrop-blur" onClick={() => setQuick(true)}><Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{t("common.quickView")}</button>
            <span className="shrink-0 rounded-full border border-line/70 bg-card/95 px-2 py-1.5 shadow-e2 backdrop-blur">{compareBox}</span>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-1 p-4 pt-2">
          <p className="truncate text-2xs font-semibold uppercase tracking-wide text-ink-muted">{item.brand || item.category}</p>
          <Link to={`/product/${item.id}`} className="line-clamp-2 min-h-[2.75rem] font-display text-base font-extrabold leading-snug hover:text-brand">{item.name}</Link>
          <p className="truncate text-2xs text-ink-muted">Compatible: {item.compatibleModels ? item.compatibleModels : "—"}</p>
          <div className="flex items-center justify-between gap-1">
            {item.rating != null ? <RatingStars value={item.rating} /> : <span className="whitespace-nowrap text-2xs text-ink-muted">{t("common.noReviews")}</span>}
            <span className={cn("whitespace-nowrap text-2xs font-semibold", stock.tone === "danger" ? "text-danger" : stock.tone === "warning" ? "text-warning" : "text-success")}>{stock.inStock ? "●" : "○"} {stock.text}</span>
          </div>
          <div className="mt-1 flex min-h-[1.75rem] flex-wrap items-baseline gap-x-2">
            <span className="text-lg font-extrabold tracking-tight">{money(item.discountPrice ?? item.price)}</span>
            {item.discountPrice != null && <s className="text-xs text-ink-muted">{money(item.price)}</s>}
          </div>
          {item.warrantyMonths > 0 ? (
            <p className="flex items-center gap-1 text-2xs text-ink-muted"><ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />{t("common.warrantyMonths", { n: item.warrantyMonths })}</p>
          ) : <span className="h-4" aria-hidden="true" />}
          <div className="mt-auto pt-2">
            {stock.inStock ? (
              <button type="button" className="btn-primary btn-sm w-full" onClick={(e) => { fly(e, item); addToCart(item); }}>Order</button>
            ) : (
              <Link to="/support" className="btn-outline btn-sm w-full"><Bell className="h-3.5 w-3.5" aria-hidden="true" />{t("common.notifyMe")}</Link>
            )}
          </div>
        </div>
        </div>
        </TiltCard>
      </motion.article>
      {layer}
      {quick && <QuickView id={item.id} fallback={item} onClose={() => setQuick(false)} />}
    </>
  );
}

export const ProductGrid = ({ products, variant = "grid" }) => (
  <div className={variant === "row" ? "grid gap-3" : "grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}>
    {products.map((p, i) => <ProductCard key={p.id} p={p} variant={variant} priority={i < 4} index={i} />)}
  </div>
);

/** Modal with live product data, quantity selector and add-to-cart. */
export function QuickView({ id, fallback, onClose }) {
  const { t } = useTranslation();
  const q = useApi(`/products/${id}`);
  const [qty, setQty] = useState(1);
  const { toggle, isWished } = useWishlistToggle();
  const { fly, layer } = useFlyToCart();
  return (
    <Modal title={t("common.quickView")} onClose={onClose} size="lg">
      <Query q={q} skeleton={<div className="space-y-3"><div className="skeleton h-48 w-full" /><div className="skeleton h-4 w-2/3" /></div>}>
        {(p) => {
          const product = { ...fallback, ...p };
          const stock = stockLabel(product.available);
          const wished = isWished(product.id);
          return (
            <div className="grid gap-5 sm:grid-cols-2">
              <FloatImage><div className="aspect-square overflow-hidden rounded-card bg-elevated p-3 shadow-depth1"><ProductImage product={product} priority /></div></FloatImage>
              <div className="flex flex-col gap-2">
                <p className="text-2xs font-semibold uppercase tracking-wide text-ink-muted">{product.category}{product.brand ? ` · ${product.brand}` : ""}</p>
                <h3 className="text-lg font-bold leading-snug">{product.name}</h3>
                <div className="flex items-center gap-2"><RatingStars value={product.rating} /><Badge value={product.condition} /><span className="text-xs text-ink-muted">{stock.text}</span></div>
                <p className="text-2xl font-extrabold">{money(product.discountPrice ?? product.price)} {product.discountPrice != null && <s className="text-sm font-normal text-ink-muted">{money(product.price)}</s>}</p>
                {product.description && <p className="line-clamp-3 text-sm text-ink-muted">{product.description}</p>}
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex items-center rounded-control border border-line">
                    <button type="button" className="btn-icon h-11 w-11" aria-label={t("common.decreaseQty")} onClick={() => setQty((n) => Math.max(1, n - 1))}><Minus className="h-4 w-4" aria-hidden="true" /></button>
                    <span className="w-8 text-center text-sm font-bold" aria-live="polite">{qty}</span>
                    <button type="button" className="btn-icon h-11 w-11" aria-label={t("common.increaseQty")} onClick={() => setQty((n) => Math.min(stock.inStock ? (Number(product.available) || 99) : 1, n + 1))}><Plus className="h-4 w-4" aria-hidden="true" /></button>
                  </div>
                  <button type="button" className={cn("btn-icon h-11 w-11 border border-line", wished && "text-danger")} aria-label={wished ? t("common.removeWishlist", { name: product.name }) : t("common.addWishlist", { name: product.name })} aria-pressed={wished} onClick={() => toggle(product)}><GlassHeart active={wished} size={18} /></button>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <button type="button" className="btn-primary flex-1" disabled={!stock.inStock} onClick={(e) => { if (addToCart(product, qty)) { fly(e, product); onClose(); } }}><ShoppingCart className="h-4 w-4" aria-hidden="true" />{t("common.addToCart")}</button>
                  <Link to={`/product/${product.id}`} className="btn-outline" onClick={onClose}>{t("common.fullDetails")}</Link>
                </div>
              </div>
            </div>
          );
        }}
      </Query>
      {layer}
    </Modal>
  );
}

export { Star, compare };
