import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, ChevronLeft, ChevronRight, Maximize2, Minus, Plus, Share2, ShieldCheck, ShoppingCart, Truck, Zap } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useApi, useAction } from "../lib/api";
import { catalogApi } from "../services";
import { money, percentOff, promoText, stockLabel, when, words } from "../lib/format";
import { analytics } from "../lib/analytics";
import { Countdown, livePromotions } from "../components/FlashSale";
import { cart } from "../lib/cart";
import { recent, useRecent } from "../lib/client";
import { useAuth } from "../lib/auth";
import { useWishlistToggle } from "../lib/wishlist";
import { useCountUp } from "../lib/motion";
import { cn } from "../lib/cn";
import { Badge, Breadcrumbs, Empty, ErrorState, Modal } from "../components/ui";
import { ProductImage, RatingStars } from "../components/ProductImage";
import ProductCard, { addToCart } from "../components/ProductCard";
import { Form } from "../components/Form";
import FloatImage from "../components/FloatImage";
import GlassHeart from "../components/GlassHeart";
import Seo from "../components/Seo";
import { useFlyToCart } from "../components/FlyToCart";

const CONDITION_TONE = { NEW: "blue", USED: "amber", REFURBISHED: "cyan" };

function Gallery({ product, images, index, setIndex, onZoom }) {
  const { t } = useTranslation();
  const [zoom, setZoom] = useState({ on: false, x: 50, y: 50 });
  const [fine, setFine] = useState(false);
  const current = images[index] ?? null;
  useEffect(() => { setFine(Boolean(window.matchMedia?.("(pointer: fine)").matches)); }, []);

  const point = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ on: true, x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  return (
    <div>
      <div
        className="group relative aspect-square touch-manipulation overflow-hidden rounded-card border border-line bg-elevated"
        onMouseMove={(e) => { if (fine) point(e); }}
        onMouseLeave={() => { if (fine) setZoom({ on: false, x: 50, y: 50 }); }}
        onClick={(e) => { if (!fine) { if (zoom.on) setZoom({ on: false, x: 50, y: 50 }); else point(e); } }}
      >
        {current ? (
          <FloatImage className="h-full">
            <img src={current} alt={`${product.name} image ${index + 1}`} className="h-full w-full object-contain transition-transform duration-200"
              style={{ transformOrigin: `${zoom.x}% ${zoom.y}%`, transform: zoom.on ? "scale(1.9)" : "scale(1)" }} />
          </FloatImage>
        ) : <FloatImage className="h-full"><ProductImage product={product} priority /></FloatImage>}
        <span aria-hidden="true" className={cn("pointer-events-none absolute bottom-3 left-3 rounded-full bg-card/90 px-2.5 py-1 text-2xs font-semibold text-ink shadow-e1 backdrop-blur transition", zoom.on ? "opacity-100" : "opacity-0 lg:opacity-100")}>
          {fine ? t("product.zoomFine") : zoom.on ? t("product.zoomOut") : t("product.zoomIn")}
        </span>
        <button type="button" onClick={(e) => { e.stopPropagation(); onZoom(); }} aria-label={t("product.openViewer")} className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-card/90 text-ink shadow-e1 backdrop-blur transition hover:scale-105">
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
        {percentOff(product.price, product.discountPrice) > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-on-accent">{t("product.save", { n: percentOff(product.price, product.discountPrice) })}</span>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={t("product.imagesAria")}>
          {images.map((u, i) => (
            <button key={u} type="button" role="tab" aria-selected={i === index} aria-label={t("product.showImage", { n: i + 1 })} onClick={() => setIndex(i)}
              className={cn("relative h-16 w-16 shrink-0 overflow-hidden rounded-control border-2 bg-elevated transition", i === index ? "border-brand" : "border-transparent opacity-70 hover:opacity-100")}>
              <img src={u} alt="" className="h-full w-full object-cover" />
              {i === index && <motion.span layoutId="gallery-active-thumb" className="pointer-events-none absolute inset-0 rounded-[0.5rem] ring-2 ring-inset ring-brand" transition={{ type: "spring", stiffness: 420, damping: 32 }} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Viewer({ product, images, start, onClose }) {
  const { t } = useTranslation();
  const [i, setI] = useState(start);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight") setI((n) => (n + 1) % images.length);
      if (e.key === "ArrowLeft") setI((n) => (n - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [images.length]);
  return (
    <Modal title={product.name} onClose={onClose} size="xl">
      <div className="relative h-[60dvh] overflow-hidden rounded-card bg-elevated">
        {images[i] ? <img src={images[i]} alt={`${product.name} enlarged view ${i + 1}`} className="h-full w-full object-contain" /> : <ProductImage product={product} />}
        {images.length > 1 && (
          <>
            <button type="button" aria-label={t("product.prevImage")} onClick={() => setI((n) => (n - 1 + images.length) % images.length)} className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 shadow-e1"><ChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
            <button type="button" aria-label={t("product.nextImage")} onClick={() => setI((n) => (n + 1) % images.length)} className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 shadow-e1"><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
          </>
        )}
      </div>
      <p className="mt-2 text-center text-xs text-ink-muted">{t("product.viewerInfo", { n: i + 1, total: Math.max(1, images.length) })}</p>
    </Modal>
  );
}

function Specs({ text }) {
  const rows = (text ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!rows.length) return null;
  const pairs = rows.map((l) => {
    const idx = l.indexOf(":");
    return idx > 0 ? [l.slice(0, idx).trim(), l.slice(idx + 1).trim()] : null;
  });
  const isTable = pairs.every(Boolean);
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      {isTable ? (
        <table className="w-full text-sm">
          <tbody>
            {pairs.map(([k, v], i) => (
              <tr key={k + i} className={i % 2 ? "bg-elevated/50" : "bg-card"}>
                <th scope="row" className="w-2/5 px-4 py-2.5 text-left font-semibold text-ink-muted">{k}</th>
                <td className="px-4 py-2.5">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <div className="whitespace-pre-line bg-card p-4 text-sm leading-relaxed">{text}</div>}
    </div>
  );
}

export default function Product() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const q = useApi(`/products/${id}`);
  const storeQ = useApi("/public/store", null, { staleTime: 300_000 });
  const store = storeQ.data;
  const { toggle, isWished } = useWishlistToggle();
  const review = useAction((v) => catalogApi.review(id, v));
  const { fly, layer } = useFlyToCart();
  const [imgIndex, setImgIndex] = useState(0);
  const [viewer, setViewer] = useState(false);
  const [qty, setQty] = useState(1);
  const recentList = useRecent();
  const addBtn = useRef(null);
  const barAddBtn = useRef(null);

  const p = q.data;
  useEffect(() => {
    if (!p) return;
    recent.add(p);
    analytics.productView(p.id, p.name);
  }, [p]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); setImgIndex(0); setQty(1); }, [id]);

  const images = useMemo(() => (p ? [p.imageUrl, ...(p.images ?? []).map((i) => i.url)].filter(Boolean) : []), [p]);
  const reviews = p?.reviews ?? [];
  const priceValue = Number(p ? (p.discountPrice ?? p.price) : 0);
  const priceText = useCountUp(priceValue, { format: (n) => money(n), duration: 800, start: Boolean(p) });

  const jsonLd = useMemo(() => {
    if (!p) return null;
    const reviewCount = reviews.length;
    const data = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      sku: p.sku,
      description: p.description ?? undefined,
      image: [p.imageUrl, ...(p.images ?? []).map((i) => i.url)].filter(Boolean),
      brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
      offers: {
        "@type": "Offer",
        priceCurrency: "RWF",
        price: Number(p.discountPrice ?? p.price),
        availability: Number(p.available) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: `${window.location.origin}/product/${p.id}`,
      },
    };
    // Structured data rating only from real reviews.
    if (p.rating != null && reviewCount > 0) {
      data.aggregateRating = { "@type": "AggregateRating", ratingValue: Number(p.rating), reviewCount };
    }
    return data;
  }, [p, reviews.length]);

  if (q.isPending) return <div className="space-y-4 py-4"><div className="skeleton h-8 w-1/3" /><div className="grid gap-6 lg:grid-cols-2"><div className="skeleton aspect-square rounded-card" /><div className="space-y-3"><div className="skeleton h-6 w-2/3" /><div className="skeleton h-10 w-1/2" /><div className="skeleton h-24 w-full" /></div></div></div>;
  if (q.isError) {
    const notFound = q.error?.response?.status === 404;
    return <ErrorState message={notFound ? t("product.notFound") : t("product.loadError")} retry={notFound ? undefined : q.refetch} />;
  }

  const stock = stockLabel(p.available);
  const off = percentOff(p.price, p.discountPrice);
  const zones = store?.zones ?? [];
  const minFee = zones.length ? Math.min(...zones.map((z) => Number(z.fee))) : null;
  const minEta = zones.length ? Math.min(...zones.map((z) => Number(z.etaDays))) : null;
  const codAvailable = zones.some((z) => z.codAllowed);
  const timedOffer = livePromotions(store?.promotions).filter((x) => x.scope === "ALL" && x.endsAt).sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt))[0];
  const breakdown = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  const related = p.related ?? [];
  const wished = isWished(p.id);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else { await navigator.clipboard.writeText(url); toast.success(t("product.linkCopied")); }
    } catch { /* user cancelled */ }
  };

  const add = (e) => { if (addToCart(p, qty)) fly(e, p); };
  const buyNow = () => { if (cart.add(p, qty)) navigate("/checkout"); else toast.error(t("common.outOfStockToast")); };

  return (
    <div className="pb-28 lg:pb-24">
      <Seo
        title={p.name}
        description={(p.description ?? `${p.name} at BARAKA RWANDA. ${money(p.discountPrice ?? p.price)}.`).slice(0, 158)}
        image={p.imageUrl || "/og-image.jpg"}
        path={`/product/${p.id}`}
        type="product"
        jsonLd={jsonLd}
      />
      <Breadcrumbs items={[{ label: t("nav.home"), to: "/" }, { label: t("nav.shop"), to: "/shop" }, ...(p.category ? [{ label: p.category, to: `/shop?q=${encodeURIComponent(p.category)}` }] : []), { label: p.name }]} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-10">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Gallery product={p} images={images} index={imgIndex} setIndex={setImgIndex} onZoom={() => setViewer(true)} />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge value={p.condition} tone={CONDITION_TONE[p.condition] ?? "grey"} />
            {p.brand && <span className="chip">{p.brand}</span>}
            {off > 0 && <span className="chip border-danger/30 text-danger">{t("product.offerBadge", { n: off })}</span>}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">{p.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {p.rating != null && reviews.length > 0 ? <RatingStars value={p.rating} count={reviews.length} size="md" /> : <a href="#reviews" className="text-xs font-semibold text-brand hover:underline">{t("product.firstReview")}</a>}
            <a href="#reviews" className="text-xs text-ink-muted hover:underline">{t("product.reviewsCount", { count: reviews.length })}</a>
            <span className={cn("text-xs font-bold", stock.tone === "danger" ? "text-danger" : stock.tone === "warning" ? "text-warning" : "text-success")}>{stock.text}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <span className="text-3xl font-extrabold tabular-nums tracking-tight md:text-4xl" aria-label={t("product.priceAria", { price: money(p.discountPrice ?? p.price) })}>{priceText.text}</span>
            {p.discountPrice != null && <span className="pb-1"><s className="text-base text-ink-muted">{money(p.price)}</s><span className="ml-2 rounded-full bg-danger/10 px-2 py-0.5 text-xs font-bold text-danger">{t("product.youSave", { amount: money(p.price - p.discountPrice) })}</span></span>}
          </div>
          <p className="mt-1 text-xs text-ink-muted">{t("product.vatSku", { sku: p.sku })}</p>

          <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <li className="flex items-center gap-2 rounded-control bg-elevated px-3 py-2"><ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />{p.warrantyMonths > 0 ? t("common.warrantyMonths", { n: p.warrantyMonths }) : t("product.noWarranty")}</li>
            <li className="flex items-center gap-2 rounded-control bg-elevated px-3 py-2"><Truck className="h-4 w-4 text-brand" aria-hidden="true" />{minFee != null ? t("product.deliveryFrom", { fee: money(minFee) }) + (minEta != null ? t("product.deliveryDays", { from: minEta, to: minEta + 1 }) : "") : t("product.deliveryOrPickup")}</li>
          </ul>

          {timedOffer && (
            <div className="mt-4 rounded-card border border-accent/40 bg-accent/10 p-3">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink"><Zap className="h-4 w-4 text-brand" aria-hidden="true" />{timedOffer.name}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{t("shop.promoApplied", { promo: promoText(timedOffer) })}</p>
              <Countdown to={timedOffer.endsAt} className="mt-2" />
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-control border border-line bg-card">
              <button type="button" className="btn-icon h-11 w-11" aria-label={t("common.decreaseQty")} disabled={!stock.inStock} onClick={() => setQty((n) => Math.max(1, n - 1))}><Minus className="h-4 w-4" aria-hidden="true" /></button>
              <span className="w-10 text-center text-sm font-bold" aria-live="polite">{qty}</span>
              <button type="button" className="btn-icon h-11 w-11" aria-label={t("common.increaseQty")} disabled={!stock.inStock} onClick={() => setQty((n) => Math.min(Number(p.available) || 99, n + 1))}><Plus className="h-4 w-4" aria-hidden="true" /></button>
            </div>
            <button ref={addBtn} type="button" className="btn-primary h-11 flex-1" disabled={!stock.inStock} onClick={add}><ShoppingCart className="h-4 w-4" aria-hidden="true" />{stock.inStock ? t("common.addToCart") : t("stock.out")}</button>
            <button type="button" className={cn("btn-icon h-11 w-11 border border-line", wished && "text-danger")} aria-label={wished ? t("product.wishRemove") : t("product.wishAdd")} aria-pressed={wished} onClick={() => toggle(p)}>
              <GlassHeart active={wished} size={18} />
            </button>
            <button type="button" className="btn-icon h-11 w-11 border border-line" aria-label={t("product.share")} onClick={share}><Share2 className="h-[18px] w-[18px]" aria-hidden="true" /></button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            <button type="button" className="btn-accent h-11 flex-1" disabled={!stock.inStock} onClick={buyNow}>{t("product.buyNow")}</button>
            {!stock.inStock && <Link to="/support" className="btn-outline h-11 flex-1">{t("product.notifyWhen")}</Link>}
          </div>

          <div className="mt-5 rounded-card border border-line/80 bg-card p-4">
            <p className="text-2xs font-bold uppercase tracking-wide text-ink-muted">{t("product.paymentOptions")}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
              {["MTN_MOMO", "AIRTEL_MONEY", "BANK_TRANSFER", ...(codAvailable ? ["COD"] : [])].map((m) => <span key={m} className="rounded-control bg-elevated px-2.5 py-1.5">{words(m)}</span>)}
            </div>
            <p className="mt-2 text-2xs text-ink-muted">{t("product.paymentNote")}</p>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          <section>
            <h2 className="h2">{t("product.description")}</h2>
            <div className="card whitespace-pre-line text-sm leading-relaxed text-ink-muted">{p.description || t("product.noDescription")}</div>
          </section>
          {p.compatibleModels && (
            <section>
              <h2 className="h2">Compatible phone models</h2>
              <div className="card text-sm leading-relaxed text-ink-muted">{p.compatibleModels}</div>
            </section>
          )}
          {p.specifications && (
            <section>
              <h2 className="h2">{t("product.specs")}</h2>
              <Specs text={p.specifications} />
            </section>
          )}
          <section id="reviews" className="scroll-mt-36">
            <h2 className="h2">{t("product.customerReviews")}</h2>
            <div className="grid gap-4 md:grid-cols-[15rem_1fr]">
              <div className="card-flat h-fit text-center">
                <p className="text-4xl font-extrabold">{p.rating != null && reviews.length > 0 ? Number(p.rating).toFixed(1) : "—"}</p>
                <RatingStars value={p.rating ?? 0} size="md" className="mt-1 justify-center" />
                <p className="mt-1 text-xs text-ink-muted">{t("product.reviewsCount", { count: reviews.length })}</p>
                <div className="mt-3 space-y-1.5 text-left">
                  {breakdown.map(({ star, count }) => (
                    <div key={star} className="flex items-center gap-2 text-2xs">
                      <span className="w-6 text-ink-muted">{star}★</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevated"><span className="block h-full rounded-full bg-accent" style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }} /></span>
                      <span className="w-4 text-right text-ink-muted">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                {reviews.length === 0 ? <Empty message={t("product.noReviews")} /> : (
                  <ul className="space-y-2.5">
                    {reviews.map((r, i) => (
                      <li key={i} className="card-flat text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-bold"><span className="grid h-7 w-7 place-items-center rounded-full bg-brand/10 text-xs text-brand">{r.author?.[0] ?? "C"}</span>{r.author}</span>
                          <span className="flex items-center gap-2"><RatingStars value={r.rating} /><span className="text-2xs text-ink-muted">{when(r.createdAt, i18n.language)}</span></span>
                        </div>
                        {r.comment && <p className="mt-2 text-ink-muted">{r.comment}</p>}
                      </li>
                    ))}
                  </ul>
                )}
                {user ? (
                  <div className="card-flat">
                    <p className="mb-3 text-sm font-bold">{t("product.writeReview")}</p>
                    <p className="mb-3 text-xs text-ink-muted">{t("product.reviewNote")}</p>
                    <Form action={review} submitLabel={t("product.postReview")} onSubmit={(v) => review.mutate(v)} fields={[
                      { name: "rating", type: "select", numeric: true, required: true, wide: true, label: t("product.yourRating"), options: ["5", "4", "3", "2", "1"].map((v) => ({ value: v, label: t("product.stars", { n: v }) })) },
                      { name: "comment", type: "textarea", label: t("product.yourReview") },
                    ]} />
                  </div>
                ) : <p className="text-sm">{t("product.signInReview")} <Link to="/login" className="link">{t("nav.signIn")}</Link></p>}
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-32 lg:h-fit">
          <div className="card-flat text-sm">
            <h3 className="flex items-center gap-2 font-bold"><ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />{t("product.warranty")}</h3>
            <p className="mt-1 text-ink-muted">{p.warrantyMonths > 0 ? t("product.warrantyYes", { n: p.warrantyMonths }) : t("product.warrantyNo")}</p>
            <Link to="/support" className="link mt-2 inline-block text-xs">{t("product.checkWarranty")}</Link>
          </div>
          <div className="card-flat text-sm">
            <h3 className="flex items-center gap-2 font-bold"><Truck className="h-4 w-4 text-brand" aria-hidden="true" />{t("product.delivery")}</h3>
            <p className="mt-1 text-ink-muted">{minFee != null ? t("product.deliveryText", { fee: money(minFee), cod: codAvailable ? t("product.codSome") : t("product.prepay") }) : t("product.deliveryShown")}</p>
            <Link to="/support#delivery" className="link mt-2 inline-block text-xs">{t("home.deliveryDetails")}</Link>
          </div>
          <div className="card-flat text-sm">
            <h3 className="flex items-center gap-2 font-bold"><Check className="h-4 w-4 text-brand" aria-hidden="true" />{t("product.confidence")}</h3>
            <ul className="mt-2 space-y-1.5 text-ink-muted">
              <li>• {t("product.confidence1")}</li>
              <li>• {t("product.confidence2")}</li>
              <li>• {t("product.confidence3")}</li>
            </ul>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="section">
          <h2 className="mb-3 text-xl font-extrabold tracking-tight md:text-2xl">{t("product.related")}</h2>
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}

      {recentList.filter((x) => x.id !== p.id).length > 0 && (
        <section className="section">
          <h2 className="mb-3 text-xl font-extrabold tracking-tight md:text-2xl">{t("product.recentlyViewed")}</h2>
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{recentList.filter((x) => x.id !== p.id).slice(0, 4).map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}

      {/* Sticky Add to cart / Buy bar on all screen sizes. Sits above the mobile bottom nav. */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-header border-t border-line bg-card/95 px-4 py-2.5 shadow-[0_-4px_16px_rgb(var(--c-text)/.08)] backdrop-blur lg:bottom-0 lg:px-8">
        <div className="mx-auto flex max-w-page items-center gap-2.5 sm:gap-3">
          <div className="hidden h-11 w-11 shrink-0 overflow-hidden rounded-control bg-elevated sm:block">
            <ProductImage product={p} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink-muted">{p.name}</p>
            <p className="text-base font-extrabold leading-tight tabular-nums">{money(p.discountPrice ?? p.price)} <span className={cn("ml-1 text-2xs font-bold", stock.tone === "danger" ? "text-danger" : stock.tone === "warning" ? "text-warning" : "text-success")}>{stock.text}</span></p>
          </div>
          <button ref={barAddBtn} type="button" className="btn-primary btn-sm sm:btn" disabled={!stock.inStock} onClick={add}>
            <ShoppingCart className="h-4 w-4" aria-hidden="true" /><span className="hidden xs:inline">{stock.inStock ? t("common.addToCart") : t("stock.out")}</span><span className="xs:hidden">{stock.inStock ? t("common.add") : t("product.soldOut")}</span>
          </button>
          <button type="button" className="btn-accent btn-sm sm:btn" disabled={!stock.inStock} onClick={buyNow}>{t("product.buyNow")}</button>
        </div>
      </div>

      {viewer && <Viewer product={p} images={images} start={imgIndex} onClose={() => setViewer(false)} />}
      {layer}
    </div>
  );
}
