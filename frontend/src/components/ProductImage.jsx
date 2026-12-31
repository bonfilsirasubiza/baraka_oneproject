import { useState } from "react";
import { BatteryCharging, Flashlight, Headphones, Package, PlugZap, Radio, SlidersHorizontal, Smartphone, Star } from "lucide-react";
import { cn } from "../lib/cn";
import { productImageFor } from "../data/images";

const RULES = [
  [/phone|smart|mobile|iphone|android|tecno|itel|infinix|samsung a|redmi/i, Smartphone],
  [/telecommand|remote/i, SlidersHorizontal],
  [/torch|flashlight/i, Flashlight],
  [/multi.?socket|plug|extension/i, PlugZap],
  [/radio|fm|am\//i, Radio],
  [/charger|battery|cable|adapter/i, BatteryCharging],
  [/earbud|headphone|earphone|headset/i, Headphones],
];

function iconFor(product) {
  const text = `${product?.category ?? ""} ${product?.name ?? ""}`;
  return RULES.find(([re]) => re.test(text))?.[1] ?? Package;
}

/**
 * Product photo with a clean contained fit: the whole product is visible,
 * with even padding in the frame. Uses the product's OWN photo only.
 * If a product has no correct photo yet, it shows a clear "Photo coming soon"
 * tile instead of a wrong or shared image.
 */
export function ProductImage({ product, src, alt, className, imgClass, priority = false, iconClass }) {
  const ownSrc = src || product?.imageUrl || null;
  const mapped = ownSrc ? null : productImageFor(product);
  const url = ownSrc || mapped?.image || null;
  const altText = alt ?? (product?.name || "Product photo");
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (url && !failed) {
    return (
      <span className={cn("relative block h-full w-full overflow-hidden bg-elevated", className)}>
        {!loaded && <span aria-hidden="true" className="skeleton absolute inset-0 rounded-none" />}
        <img
          src={url}
          alt={altText}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => { setLoaded(false); setFailed(true); }}
          className={cn(
            "absolute inset-0 h-full w-full object-contain object-center p-2.5 transition-[opacity,transform] duration-500 ease-out sm:p-3.5",
            loaded ? "opacity-100" : "opacity-0",
            imgClass,
          )}
        />
      </span>
    );
  }

  const Icon = iconFor(product);
  return (
    <div
      role="img"
      aria-label={alt ?? product?.name ?? "Product image"}
      className={cn("flex h-full w-full flex-col items-center justify-center gap-1.5 overflow-hidden bg-elevated p-2 text-center text-ink-muted", className)}
    >
      <Icon className={cn("h-8 w-8 shrink-0 opacity-60 sm:h-10 sm:w-10", iconClass)} strokeWidth={1.5} aria-hidden="true" />
      <span className="max-w-full truncate text-[9px] font-semibold leading-tight sm:text-[10px]">Photo coming soon</span>
    </div>
  );
}

export function RatingStars({ value = 0, count, size = "sm", className }) {
  const rating = Number(value) || 0;
  const px = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <span className={cn("inline-flex items-center gap-1", className)} aria-label={`Rated ${rating} out of 5${count != null ? ` from ${count} reviews` : ""}`}>
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(px, i <= Math.round(rating) ? "fill-warning text-warning" : "fill-transparent text-line")} strokeWidth={1.8} />
        ))}
      </span>
      {rating > 0 && <span className="text-xs font-semibold text-ink">{rating.toFixed(1)}</span>}
      {count != null && <span className="text-xs text-ink-muted">({count})</span>}
    </span>
  );
}
