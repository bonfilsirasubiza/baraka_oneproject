import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { HERO_SLIDES } from "../data/images";
import { cn } from "../lib/cn";
import SmartImage from "./SmartImage";
import FluidHero from "./effects/FluidHero";
import ScrambleText from "./effects/ScrambleText";

const EYEBROWS = { electronics: "Electronics", services: "Services", solar: "Solar and power", money: "Mobile Money and Bank Agent" };

/**
 * Full-width hero: photo + fluid simulation + headline. Autoplay every 6 seconds,
 * paused on hover, focus, touch and for reduced-motion users. Arrows, dots, swipe
 * and keyboard arrows are supported. Every slide has a Shop button.
 */
export default function HeroSlideshow({ slides = HERO_SLIDES }) {
  const [[index, direction], setState] = useState([0, 0]);
  const [paused, setPaused] = useState(false);
  const [reduced] = useState(() => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  const touchX = useRef(null);
  const count = slides.length;

  const go = useCallback((next) => {
    setState(([current]) => {
      const target = ((next % count) + count) % count;
      return [target, target === current ? 0 : target > current ? 1 : -1];
    });
  }, [count]);

  useEffect(() => {
    if (paused || reduced || count < 2) return undefined;
    const t = setInterval(() => go(index + 1), 6000);
    return () => clearInterval(t);
  }, [paused, reduced, count, index, go]);

  const slide = slides[Math.min(index, count - 1)];
  const variants = {
    enter: (d) => ({ opacity: 0, x: d * 48 }),
    center: { opacity: 1, x: 0 },
    exit: (d) => ({ opacity: 0, x: d * -48 }),
  };
  const hasShop = slide.primary.to === "/shop" || slide.secondary?.to === "/shop";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured from Baraka"
      tabIndex={0}
      className="relative isolate overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-brand"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
      }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx > 45) go(index - 1);
        else if (dx < -45) go(index + 1);
      }}
    >
      <div className="relative min-h-[30rem] overflow-hidden border-y border-line bg-surface sm:min-h-[32rem] lg:min-h-[36rem]">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={slide.key}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduced ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <SmartImage src={slide.image} fallback={slide.fallback} alt={slide.alt} eager={index === 0} className="absolute inset-0 h-full w-full" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-surface via-surface/90 to-surface/30" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-surface/80 via-transparent to-transparent sm:hidden" />
          </motion.div>
        </AnimatePresence>

        <FluidHero className="z-[1]" />

        <div className="relative z-[2] mx-auto flex min-h-[30rem] w-full max-w-page items-center px-4 py-10 sm:min-h-[32rem] sm:px-6 lg:min-h-[36rem] lg:px-8">
          <div className="max-w-2xl">
            <p className="eyebrow">{EYEBROWS[slide.key] || "Baraka"}</p>
            {index === 0
              ? <ScrambleText as="h1" text={slide.title} className="text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl" />
              : <ScrambleText as="h2" text={slide.title} className="text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl" />}
            <p className="mt-3 max-w-xl text-base text-ink-muted sm:text-lg">{slide.text}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link to={slide.primary.to} className="btn-primary btn-lg">
                {slide.primary.to === "/shop" && <ShoppingBag className="h-5 w-5" aria-hidden="true" />}{slide.primary.label}
              </Link>
              {!hasShop && <Link to="/shop" className="btn-accent btn-lg"><ShoppingBag className="h-5 w-5" aria-hidden="true" />Shop</Link>}
              {slide.secondary && slide.secondary.to !== "/shop" && <Link to={slide.secondary.to} className="btn-outline btn-lg">{slide.secondary.label}</Link>}
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-xs font-semibold text-ink-muted">
              <li>✓ Delivery across Rwanda</li>
              <li>✓ MTN MoMo and Airtel Money</li>
              <li>✓ Cash on delivery</li>
            </ul>
          </div>
        </div>

        <div className="absolute inset-y-0 left-2 z-[3] hidden items-center sm:flex">
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide"
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card/90 text-ink shadow-e2 backdrop-blur transition hover:bg-card active:scale-95">
            <ChevronLeft className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <div className="absolute inset-y-0 right-2 z-[3] hidden items-center sm:flex">
          <button type="button" onClick={() => go(index + 1)} aria-label="Next slide"
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card/90 text-ink shadow-e2 backdrop-blur transition hover:bg-card active:scale-95">
            <ChevronRight className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-4 z-[3] flex items-center justify-center gap-2" role="group" aria-label="Choose slide">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}: ${s.title}`}
              aria-current={i === index ? "true" : undefined}
              className={cn("h-3 rounded-full transition-all duration-300", i === index ? "w-8 bg-brand" : "w-3 bg-ink/30 hover:bg-ink/60")}
            />
          ))}
        </div>
        <p className="sr-only" role="status">Slide {index + 1} of {count}: {slide.title}</p>
      </div>
    </section>
  );
}
