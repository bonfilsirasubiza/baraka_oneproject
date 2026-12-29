import { useRef, useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, ShoppingBag } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from "framer-motion";
import ScrambleText from "./effects/ScrambleText";
import { useCalmMotion } from "../lib/theme";

/* Slides: right-side electronics image + matching left-side content keys. */
const SLIDES = [
  { id: "phones", image: "/images/hero-phone.png", transparent: true },
  { id: "headphones", image: "/images/hero-headphones.png", transparent: true },
  { id: "radios", image: "/images/products/radios.png", transparent: false },
  { id: "solar", image: "/images/products/solar-led-lights.png", transparent: false },
  { id: "powerbanks", image: "/images/products/power-banks.jpg", transparent: false },
];

function DeviceStage({ slide, calm }) {
  const { t } = useTranslation();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 120, damping: 18 });
  const sy = useSpring(py, { stiffness: 120, damping: 18 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-16, 16]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [12, -12]);
  const stageRef = useRef(null);

  const move = (e) => {
    if (calm || e.pointerType === "touch") return;
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return;
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const leave = () => { px.set(0); py.set(0); };

  const alt = t(`home.heroAlt.${slide.id}`);

  return (
    <div
      ref={stageRef}
      onPointerMove={move}
      onPointerLeave={leave}
      className="relative flex w-full items-center justify-center [perspective:1200px]"
      role="img"
      aria-label={alt}
    >
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/10 blur-3xl sm:h-[28rem] sm:w-[28rem]" />

      <motion.div
        className="relative aspect-[5/4] w-full max-w-[34rem] [transform-style:preserve-3d]"
        style={calm ? undefined : { rotateX, rotateY, transformPerspective: 1200 }}
      >
        {slide.transparent ? (
          <motion.div
            className="absolute left-[8%] top-[6%] z-10 h-[78%] [transform:translateZ(20px)]"
            animate={calm ? undefined : { y: [0, -14, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <img
              src={slide.image}
              alt=""
              fetchPriority="high"
              className="h-full w-auto select-none drop-shadow-[0_24px_28px_rgba(10,61,42,0.18)]"
              draggable={false}
            />
          </motion.div>
        ) : (
          <motion.div
            className="absolute left-1/2 top-1/2 z-10 w-[78%] -translate-x-1/2 -translate-y-1/2 [transform:translateZ(20px)]"
            animate={calm ? undefined : { y: [0, -12, 0], scale: [1, 1.02, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="rounded-2xl border border-line bg-white p-4 shadow-e2">
              <img
                src={slide.image}
                alt=""
                className="h-auto w-full select-none object-contain"
                draggable={false}
              />
            </div>
          </motion.div>
        )}

        {/* Floor shadows */}
        <div aria-hidden="true" className="absolute bottom-[18%] left-[10%] h-4 w-28 rounded-full bg-black/15 blur-xl" />
        <div aria-hidden="true" className="absolute bottom-[8%] right-[12%] h-5 w-36 rounded-full bg-black/15 blur-xl" />
      </motion.div>
    </div>
  );
}

export default function HeroBold() {
  const { t } = useTranslation();
  const calm = useCalmMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);

  const go = useCallback((i) => setActive((i + SLIDES.length) % SLIDES.length), []);
  const next = useCallback(() => go(active + 1), [active, go]);
  const prev = useCallback(() => go(active - 1), [active, go]);

  useEffect(() => {
    if (paused || calm) return;
    timerRef.current = setInterval(() => setActive((i) => (i + 1) % SLIDES.length), 6000);
    return () => clearInterval(timerRef.current);
  }, [paused, calm]);

  const slide = SLIDES[active];

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate -mx-4 -mt-6 overflow-hidden bg-white text-[#0B1712] sm:-mx-8 lg:-mx-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative mx-auto grid w-full max-w-page items-center gap-8 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-12 lg:py-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="min-w-0 text-center lg:text-left"
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-2xs font-bold uppercase tracking-wider text-brand">
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />{t(`home.heroSlides.${active}.badge`)}
            </p>
            <h1 id="hero-title" className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0B1712] sm:text-5xl lg:text-6xl">
              <ScrambleText text={t(`home.heroSlides.${active}.title`)} />
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#4B5A53] sm:text-lg lg:mx-0">
              {t(`home.heroSlides.${active}.sub`)}
            </p>
            <div className="mt-7 flex flex-col gap-3 xs:flex-row xs:items-center xs:justify-center lg:xs:justify-start">
              <Link to="/shop" className="btn-primary btn-lg w-full justify-center xs:w-auto">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />{t("home.shopNow")}
              </Link>
              <Link to="/services" className="btn-outline btn-lg w-full justify-center xs:w-auto">
                {t("home.bookService")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#4B5A53] lg:justify-start">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />{t("home.genuine")}</span>
              <span>{t("home.momo")}</span>
              <span>{t("home.cod")}</span>
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="flex min-w-0 items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id + "-stage"}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="w-full"
            >
              <DeviceStage slide={slide} calm={calm} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls */}
      <div className="relative mx-auto flex w-full max-w-page items-center justify-between px-4 pb-6 sm:px-8 lg:px-12">
        <div className="flex items-center gap-2">
          <button type="button" onClick={prev} aria-label={t("ui.previous")} className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-ink transition hover:bg-elevated active:scale-95">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={next} aria-label={t("ui.next")} className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-ink transition hover:bg-elevated active:scale-95">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Slide ${i + 1}`}
              onClick={() => go(i)}
              className={`h-2 rounded-full transition-all ${i === active ? "w-8 bg-brand" : "w-2 bg-line hover:bg-brand/40"}`}
            />
          ))}
        </div>
        <div className="hidden text-xs font-medium text-ink-muted sm:block">
          {active + 1} / {SLIDES.length}
        </div>
      </div>
    </section>
  );
}
