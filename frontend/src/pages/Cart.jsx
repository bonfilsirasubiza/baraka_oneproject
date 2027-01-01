import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Bookmark, ShoppingBag, Trash2 } from "lucide-react";
import { money } from "../lib/format";
import { cart, useCart } from "../lib/cart";
import { cn } from "../lib/cn";
import { Empty } from "../components/ui";
import { ProductImage } from "../components/ProductImage";
import TiltCard from "../components/TiltCard";
import { AnimatedCounter } from "../components/Reveal";

export function Cart() {
  const { t } = useTranslation();
  const { items, saved, total, count } = useCart();
  const reduce = useReducedMotion();
  if (!items.length && !saved.length) {
    return <><Empty icon={ShoppingBag} message={t("cart.empty")} action={<Link className="btn-primary btn-sm" to="/shop">{t("common.browseProducts")}</Link>} /></>;
  }
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="h1">{t("cart.yourCart")}</h1><p className="mt-1 text-sm text-ink-muted">{t("cart.inCart", { count })}</p></div>
        <Link to="/shop" className="btn-outline btn-sm"><ArrowLeft className="h-4 w-4" />{t("cart.continue")}</Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          {items.length === 0 ? <Empty message={t("cart.emptyShort")} /> : <AnimatePresence initial={false}>{items.map((i) => (
            <motion.article layout key={i.productId} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, height: 0, marginBottom: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }} className="card-flat flex gap-4 p-3.5 hover:shadow-depth2">
              <Link to={`/product/${i.productId}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-control bg-elevated"><ProductImage product={{ name: i.name, category: i.category, imageUrl: i.image }} /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/product/${i.productId}`} className="line-clamp-2 text-sm font-bold hover:text-brand">{i.name}</Link>
                    <p className="mt-0.5 text-xs text-ink-muted">{t("common.each", { price: money(i.price) })}{i.max ? ` · ${t("cart.available", { n: i.max })}` : ""}</p>
                  </div>
                  <strong className="shrink-0 text-sm tabular-nums">{money(i.price * i.quantity)}</strong>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <div className="flex items-center rounded-control border border-line">
                    <button type="button" className="btn-icon h-8 w-8" aria-label={t("cart.decreaseFor", { name: i.name })} onClick={() => cart.setQuantity(i.productId, i.quantity - 1)}>−</button>
                    <span className="w-8 text-center text-sm font-bold tabular-nums" aria-live="polite"><motion.span key={i.quantity} initial={reduce ? false : { y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">{i.quantity}</motion.span></span>
                    <button type="button" className="btn-icon h-8 w-8" aria-label={t("cart.increaseFor", { name: i.name })} onClick={() => { const changed = i.quantity >= i.max; cart.setQuantity(i.productId, i.quantity + 1); if (changed) return; }} disabled={i.quantity >= i.max}>+</button>
                  </div>
                  <button type="button" className="flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-brand" onClick={() => cart.moveToSaved(i.productId)}><Bookmark className="h-3.5 w-3.5" />{t("cart.saveForLater")}</button>
                  <button type="button" className="flex items-center gap-1 text-xs font-semibold text-danger hover:underline" onClick={() => cart.remove(i.productId)}><Trash2 className="h-3.5 w-3.5" />{t("common.remove")}</button>
                </div>
              </div>
            </motion.article>
          ))}</AnimatePresence>}

          {saved.length > 0 && (
            <section className="pt-3">
              <h2 className="mb-2 text-sm font-bold">Saved for later ({saved.length})</h2>
              <ul className="space-y-2">
                {saved.map((i) => (
                  <li key={i.productId} className="card-flat flex items-center gap-3 p-2.5 text-sm">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-control bg-elevated"><ProductImage product={{ name: i.name, category: i.category, imageUrl: i.image }} /></span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{i.name}</span>
                    <span className="text-xs font-bold">{money(i.price)}</span>
                    <button type="button" className="btn-outline btn-sm" onClick={() => cart.restore(i.productId)}>{t("cart.moveToCart")}</button>
                    <button type="button" className="btn-icon h-8 w-8 text-danger" aria-label={t("cart.removeSaved", { name: i.name })} onClick={() => cart.removeSaved(i.productId)}><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <TiltCard max={4} className="rounded-card lg:sticky lg:top-36">
        <aside className="card-flat h-fit shadow-depth1">
          <h2 className="mb-3 text-base font-bold">{t("cart.summary")}</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.itemsSubtotal")}</dt><dd className="font-semibold">{money(total)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.delivery")}</dt><dd className="text-ink-muted">{t("cart.atCheckout")}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.discounts")}</dt><dd className="text-ink-muted">{t("cart.atCheckout")}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">{t("cart.estimatedTotal")}</dt><dd className="font-extrabold tabular-nums"><AnimatedCounter value={total} format={money} duration={500} /></dd></div>
          </dl>
          <p className="mt-2 text-2xs text-ink-muted">{t("cart.finalNote")}</p>
          <Link to="/checkout" className={cn("btn-primary mt-4 w-full", !items.length && "pointer-events-none opacity-50")}>{t("cart.proceed")} <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/shop" className="btn-ghost btn-sm mt-2 w-full">{t("cart.continue")}</Link>
        </aside>
        </TiltCard>
      </div>
    </>
  );
}

