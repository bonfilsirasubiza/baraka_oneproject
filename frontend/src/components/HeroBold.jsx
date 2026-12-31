import { useRef, useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, ShoppingBag } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from "framer-motion";
import ScrambleText from "./effects/ScrambleText";
import { usePrefersReducedMotion } from "../lib/motion";

/**
 * Hero slides. Every image is a product image from this project with the
 * background removed (transparent PNG in /images/hero).
 * depth controls how strongly each device moves with the pointer (3D layering).
 */
const SLIDES = [
  {
    id: "phones",
    devices: [
      { image: "/images/hero/phone.png", className: "left-[6%] top-[2%] z-20 h-[92%]", depth: 46, delay: 0 },
      { image: "/images/hero/earbuds-black.png", className: "right-[0%] bottom-[5%] z-10 h-[44%]", depth: 20, delay: 0.9 },
    ],
  },
  {
    id: "headphones",
    devices: [
      { image: "/images/hero/headphones.png", className: "left-[8%] top-[4%] z-20 h-[88%]", depth: 44, delay: 0 },
      { image: "/images/hero/earbuds-red.png", className: "right-[0%] bottom-[2%] z-10 h-[44%]", depth: 18, delay: 1.0 },
    ],
  },
  {
    id: "radios",
    devices: [
      { image: "/images/hero/radios-clean.png", className: "left-[4%] top-[8%] z-20 h-[80%]", depth: 40, delay: 0 },
      { image: "/images/hero/telecommands-clean.png", className: "right-[0%] bottom-[3%] z-10 h-[52%]", depth: 22, delay: 0.8 },
    ],
  },
  {
    id: "accessories",
    devices: [
      { image: "/images/hero/multi-sockets-clean.png", className: "left-[-2%] top-[16%] z-20 h-[64%]", depth: 36, delay: 0 },
      { image: "/images/hero/torches-clean.png", className: "right-[12%] top-[0%] z-10 h-[84%]", depth: 24, delay: 0.8 },
    ],
  },
];

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.08 } },
  exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -16, transition: { duration: 0.3, ease: "easeIn" } },
};

/** One transparent product image with float, 3D depth and pointer parallax. */
function Device({ device, sx, sy, reduced }) {
  const tx = useTransform(sx, [-0.5, 0.5], [-device.depth, device.depth]);
  const ty = useTransform(sy, [-0.5, 0.5], [-device.depth * 0.55, device.depth * 0.55]);

  const inner = (
    <motion.img
      src={device.image}
      alt=""
      fetchPriority="high"
      draggable={false}
      className="h-full w-full select-none object-contain drop-shadow-[0_26px_30px_rgba(10,61,42,0.22)]"
    />
  );

  return (
    <motion.div
      className={`absolute [transform-style:preserve-3d] ${device.className}`}
      style={reduced ? undefined : { x: tx, y: ty, z: device.depth }}
    >
      {reduced ? inner : (
        <motion.div
          className="h-full w-full"
          animate={{ y: [0, -14, 0], rotate: [0, 1.4, 0, -1.4, 0] }}
          transition={{ duration: 6 + device.delay, repeat: Infinity, ease: "easeInOut", delay: device.delay }}
        >
          {inner}
        </motion.div>
      )}
    </motion.div>
  );
}

function DeviceStage({ slide, reduced, sx, sy }) {
  const { t } = useTranslation();
  const rotateX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-12, 12]);
  const alt = t(`home.heroAlt.${slide.id}`, { defaultValue: slide.id });
  return (
    <div
      className="relative flex w-full items-center justify-center [perspective:1200px]"
      role="img"
      aria-label={alt}
    >
      {/* Soft floor shadows under the floating products */}
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[8%] left-[22%] h-6 w-[34%] rounded-[50%] bg-brand/10 blur-xl" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[6%] right-[8%] h-5 w-[22%] rounded-[50%] bg-brand/10 blur-xl" />
      <motion.div
        className="relative aspect-[5/4] w-full max-w-[34rem] [transform-style:preserve-3d]"
        style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 1200 }}
      >
        {slide.devices.map((d) => (
          <Device key={d.image} device={d} sx={sx} sy={sy} reduced={reduced} />
        ))}
      </motion.div>
    </div>
  );
}

export default function HeroBold() {
  const { t } = useTranslation();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);
  const stageRef = useRef(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 130, damping: 18, mass: 0.5 });
  const sy = useSpring(py, { stiffness: 130, damping: 18, mass: 0.5 });

  const go = useCallback((i) => setActive((i + SLIDES.length) % SLIDES.length), []);
  const next = useCallback(() => go(active + 1), [active, go]);
  const prev = useCallback(() => go(active - 1), [active, go]);

  useEffect(() => {
    if (paused || reduced) return undefined;
    timerRef.current = setInterval(() => setActive((i) => (i + 1) % SLIDES.length), 6500);
    return () => clearInterval(timerRef.current);
  }, [paused, reduced]);

  const track = (e) => {
    if (reduced) return;
    const r = stageRef.current?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return;
    px.set(Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)));
    py.set(Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5)));
  };
  const reset = () => { px.set(0); py.set(0); };

  const slide = SLIDES[active];
  const tIndex = t(`home.heroSlides.${active}.badge`) ? active : 0;

  return (
    <section
      aria-labelledby="hero-title"
      className="hero-3d relative isolate -mx-4 -mt-6 overflow-hidden bg-gradient-to-b from-white via-white to-[#F1F7F3] text-[#0B1712] sm:-mx-8 lg:-mx-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { setPaused(false); reset(); }}
    >
      {/* Soft colour light behind the products for depth */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-0 h-[28rem] w-[28rem] rounded-full bg-brand/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

      <div
        ref={stageRef}
        onPointerMove={track}
        onPointerUp={reset}
        onPointerCancel={reset}
        onPointerLeave={reset}
        className="relative mx-auto grid w-full max-w-page touch-pan-y items-center gap-8 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-12 lg:py-16"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            variants={containerVariants}
            initial={reduced ? { opacity: 0 } : "hidden"}
            animate={reduced ? { opacity: 1 } : "show"}
            exit={reduced ? { opacity: 0 } : "exit"}
            className="min-w-0 text-center lg:text-left"
          >
            <motion.p variants={itemVariants} className="inline-flex min-h-8 items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-2xs font-bold uppercase tracking-wider text-brand">
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />{t(`home.heroSlides.${tIndex}.badge`)}
            </motion.p>
            <motion.h1 variants={itemVariants} id="hero-title" className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0B1712] sm:text-5xl lg:text-6xl">
              <ScrambleText text={t(`home.heroSlides.${tIndex}.title`)} />
            </motion.h1>
            <motion.p variants={itemVariants} className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#4B5A53] sm:text-lg lg:mx-0">
              {t(`home.heroSlides.${tIndex}.sub`)}
            </motion.p>
            <motion.div variants={itemVariants} className="mt-7 flex flex-col gap-3 xs:flex-row xs:items-center xs:justify-center lg:xs:justify-start">
              <Link to="/shop" className="btn-primary btn-lg w-full justify-center xs:w-auto">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />{t("home.shopNow")}
              </Link>
              <Link to="/services" className="btn-outline btn-lg w-full justify-center xs:w-auto">
                {t("home.bookService")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
            <motion.p variants={itemVariants} className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#4B5A53] lg:justify-start">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />{t("home.genuine")}</span>
              <span>{t("home.momo")}</span>
              <span>{t("home.cod")}</span>
            </motion.p>
          </motion.div>
        </AnimatePresence>

        <div className="flex min-w-0 items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id + "-stage"}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
              transition={{ duration: reduced ? 0.15 : 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <DeviceStage slide={slide} reduced={reduced} sx={sx} sy={sy} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls: 44px touch targets */}
      <div className="relative mx-auto flex w-full max-w-page items-center justify-between px-4 pb-6 sm:px-8 lg:px-12">
        <div className="flex items-center gap-2">
          <button type="button" onClick={prev} aria-label={t("ui.previous")} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink transition duration-200 hover:bg-elevated active:scale-95">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={next} aria-label={t("ui.next")} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink transition duration-200 hover:bg-elevated active:scale-95">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center gap-1" role="tablist" aria-label="Hero slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Slide ${i + 1}`}
              onClick={() => go(i)}
              className="grid h-11 w-11 place-items-center rounded-full"
            >
              <span className={`h-2 rounded-full transition-all duration-300 ${i === active ? "w-8 bg-brand" : "w-2 bg-line hover:bg-brand/40"}`} />
            </button>
          ))}
        </div>
        <div className="hidden text-xs font-medium text-ink-muted sm:block">
          {active + 1} / {SLIDES.length}
        </div>
      </div>
    </section>
  );
}
