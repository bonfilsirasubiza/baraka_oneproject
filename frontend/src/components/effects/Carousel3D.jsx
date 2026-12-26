import { useCallback, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/cn";

/**
 * 3D coverflow carousel with swipe, arrow buttons and keyboard (arrow keys, Home, End).
 * Items are real DOM nodes; only the active slide is focusable.
 */
export default function Carousel3D({ items = [], renderItem, ariaLabel = "Carousel", className, itemClass }) {
  const [index, setIndex] = useState(0);
  const drag = useRef(null);
  const count = items.length;

  const go = useCallback((next) => {
    if (!count) return;
    setIndex(((next % count) + count) % count);
  }, [count]);

  if (!count) return null;
  const active = Math.min(index, count - 1);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={cn("relative select-none", className)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); }
        if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); }
        if (e.key === "Home") { e.preventDefault(); go(0); }
        if (e.key === "End") { e.preventDefault(); go(count - 1); }
      }}
      onPointerDown={(e) => { drag.current = e.pointerType === "mouse" && e.button !== 0 ? null : e.clientX; }}
      onPointerUp={(e) => {
        if (drag.current == null) return;
        const dx = e.clientX - drag.current;
        drag.current = null;
        if (dx > 45) go(active - 1);
        else if (dx < -45) go(active + 1);
      }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <div className="relative mx-auto flex min-h-[24rem] w-full items-center justify-center overflow-hidden" style={{ perspective: "1200px", touchAction: "pan-y" }}>
        <div className="relative h-[22rem] w-full sm:h-[24rem]" style={{ transformStyle: "preserve-3d" }}>
          {items.map((item, i) => {
            const offset = i - active;
            const hidden = Math.abs(offset) > 2;
            return (
              <div
                key={item.key ?? item.id ?? i}
                aria-hidden={offset !== 0}
                className={cn(
                  "absolute inset-0 flex items-center justify-center px-4 transition-all duration-500 ease-out",
                  itemClass,
                  offset === 0 ? "z-20 opacity-100" : hidden ? "pointer-events-none opacity-0" : "z-10 opacity-70",
                )}
                style={{
                  transform: `translateX(${offset * 52}%) translateZ(${offset === 0 ? 0 : -140}px) rotateY(${offset * -32}deg) scale(${offset === 0 ? 1 : 0.82})`,
                  transitionTimingFunction: "var(--ease-out)",
                }}
                onClick={() => { if (offset !== 0) go(i); }}
              >
                <div className="w-[min(78vw,17rem)]" tabIndex={offset === 0 ? undefined : -1}>{renderItem(item, i)}</div>
              </div>
            );
          })}
        </div>
      </div>

      {count > 1 && (
        <>
          <button type="button" onClick={() => go(active - 1)} aria-label="Previous"
            className="absolute left-1 top-1/2 z-30 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-card text-ink shadow-e2 transition hover:border-brand sm:left-3">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(active + 1)} aria-label="Next"
            className="absolute right-1 top-1/2 z-30 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-card text-ink shadow-e2 transition hover:border-brand sm:right-3">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Choose slide">
            {items.map((item, i) => (
              <button key={item.key ?? item.id ?? i} type="button" onClick={() => go(i)} aria-label={`Go to ${i + 1} of ${count}`} aria-current={i === active ? "true" : undefined}
                className={cn("h-2.5 rounded-full transition-all", i === active ? "w-7 bg-brand" : "w-2.5 bg-line hover:bg-ink-muted")} />
            ))}
          </div>
        </>
      )}
      <p className="sr-only" role="status">{active + 1} of {count}</p>
    </section>
  );
}
