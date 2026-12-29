import { useMemo, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, ShoppingCart, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "../lib/api";
import { cart, cartDrawer } from "../lib/cart";
import { useWishlistToggle } from "../lib/wishlist";
import { money, stockLabel } from "../lib/format";
import { useFlyToCart } from "./FlyToCart";
import SmartImage from "./SmartImage";
import { cn } from "../lib/cn";
import ScrambleText from "./effects/ScrambleText";

const TABS = ["All", "Phones", "Laptops", "TVs", "Audio", "Smartwatches", "Accessories"];

function matchesTab(product, tab) {
  if (tab === "All") return true;
  const cat = String(product.category || "").toLowerCase();
  const name = String(product.name || "").toLowerCase();
  switch (tab) {
    case "Phones": return cat.includes("phone") || cat.includes("smartphone");
    case "Laptops": return cat.includes("laptop") || name.includes("laptop");
    case "TVs": return cat.includes("tv") || name.includes("tv");
    case "Audio": return cat.includes("headphone") || cat.includes("radio") || cat.includes("audio") || name.includes("headphone");
    case "Smartwatches": return cat.includes("watch") || name.includes("watch");
    case "Accessories": return cat.includes("torch") || cat.includes("socket") || cat.includes("telecommand") || cat.includes("charger") || cat.includes("cable") || cat.includes("cover") || cat.includes("pouch") || cat.includes("protector");
    default: return true;
  }
}

function specsFor(p) {
  const out = [];
  if (p.brand) out.push(p.brand);
  if (p.condition) out.push(p.condition);
  if (p.warrantyMonths > 0) out.push(`${p.warrantyMonths}-month warranty`);
  if (out.length === 0 && p.category) out.push(p.category);
  return out.slice(0, 3);
}

function DeviceCard({ p }) {
  const item = p;
  const { toggle, isWished } = useWishlistToggle();
  const wished = isWished(item.id);
  const stock = stockLabel(item.available);
  const { fly, layer } = useFlyToCart();
  const specs = specsFor(item);
  const imgSrc = item.imageUrl || null;

  const addToBasket = (e) => {
    fly(e, item);
    if (cart.add(item, 1)) {
      toast.success(`${item.name} added to basket`, { description: money(item.discountPrice ?? item.price) });
      cartDrawer.open();
    } else {
      toast.error("This item is out of stock");
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-card shadow-depth1"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-elevated">
        {imgSrc ? (
          <SmartImage src={imgSrc} alt={item.name} className="h-full w-full" imgClassName="object-contain" />
        ) : (
          <div className="grid h-full w-full place-items-center text-ink-muted/60" aria-hidden="true">
            <Smartphone className="h-12 w-12" strokeWidth={1.25} />
          </div>
        )}
        <button
          type="button"
          aria-label={wished ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
          aria-pressed={wished}
          onClick={() => toggle(item)}
          className={cn("absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full border border-line/80 bg-card/95 shadow-e1 backdrop-blur transition hover:scale-105", wished ? "text-danger" : "text-ink-muted hover:text-danger")}
        >
          <Heart className="h-5 w-5" fill={wished ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <p className="truncate text-2xs font-semibold uppercase tracking-wide text-ink-muted">{item.category}{item.brand ? ` · ${item.brand}` : ""}</p>
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink">{item.name}</h3>
        </div>
        <ul className="space-y-0.5 text-xs text-ink-muted">
          {specs.map((s, i) => (
            <li key={i} className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-brand" aria-hidden="true" />
              {s}
            </li>
          ))}
        </ul>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-base font-extrabold tracking-tight text-ink">{money(item.discountPrice ?? item.price)}</span>
          {item.discountPrice != null && <s className="text-xs text-ink-muted">{money(item.price)}</s>}
        </div>
        <p className={cn("text-2xs font-semibold", stock.tone === "danger" ? "text-danger" : stock.tone === "warning" ? "text-warning" : "text-success")}>
          {stock.inStock ? "●" : "○"} {stock.text}
        </p>
        <div className="mt-auto pt-2">
          {stock.inStock ? (
            <button type="button" className="btn-primary btn-sm w-full" onClick={addToBasket}>
              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />Add to Basket
            </button>
          ) : (
            <Link to="/support" className="btn-outline btn-sm w-full justify-center">Notify me</Link>
          )}
        </div>
      </div>
      {layer}
    </motion.article>
  );
}

export default function QuickViewDevices() {
  const [tab, setTab] = useState("All");
  const q = useApi("/products", { size: 24 }, { staleTime: 60_000 });
  const items = useMemo(() => q.data?.items || [], [q.data]);
  const shown = useMemo(() => items.filter((p) => matchesTab(p, tab)), [items, tab]);
  const tabsRef = useRef(null);

  return (
    <section id="quick-view" className="section" aria-labelledby="quick-view-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Quick View Devices</p>
          <h2 id="quick-view-heading" className="h2"><ScrambleText text="Quick View Devices" /></h2>
        </div>
      </div>

      {/* Sliding tabs */}
      <div className="mt-4 overflow-x-auto" ref={tabsRef}>
        <div className="relative inline-flex min-w-full gap-1 rounded-control border border-line bg-elevated p-1">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={cn(
                "relative z-10 min-h-11 rounded-control px-4 py-2 text-sm font-semibold transition",
                tab === t ? "text-on-brand" : "text-ink-muted hover:text-ink"
              )}
            >
              {tab === t && (
                <motion.span
                  layoutId="quickview-tab"
                  className="absolute inset-0 -z-10 rounded-control bg-brand"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              {t}
            </button>
          ))}
        </div>
      </div>

      {q.isLoading && (
        <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-4" role="status" aria-label="Loading devices">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="card-flat overflow-hidden p-0">
              <div className="skeleton aspect-[4/3] w-full rounded-none" />
              <div className="space-y-2 p-3">
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-4 w-1/3" />
                <div className="skeleton h-9 w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {q.isError && (
        <div className="mt-6 rounded-card border border-line bg-elevated p-5 text-sm" role="alert">
          <p className="font-semibold">We could not load the devices.</p>
          <p className="mt-1 text-ink-muted">Check your connection and try again.</p>
        </div>
      )}

      {!q.isLoading && !q.isError && shown.length === 0 && (
        <div className="mt-6 rounded-card border border-line bg-elevated p-5 text-sm text-ink-muted">
          No devices in this category yet.
        </div>
      )}

      {!q.isLoading && shown.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-4">
          {shown.map((p) => (
            <DeviceCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </section>
  );
}
