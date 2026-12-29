import { useRef, useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, ShoppingBag } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from "framer-motion";
import ScrambleText from "./effects/ScrambleText";
import { useCalmMotion } from "../lib/theme";

/* Each slide shows two devices on the right. Left content keys stay by slide index. */
const SLIDES = [
  { id: "phones", devices: [
      { image: "/images/hero-phone.png", transparent: true },
      { image: "/images/products/smartphones.png", transparent: false },
  ]},
  { id: "headphones", devices: [
      { image: "/images/hero-headphones.png", transparent: true },
      { image: "/images/products/headphones.png", transparent: false },
  ]},
  { id: "radios", devices: [
      { image: "/images/products/radios.png", transparent: false, monochrome: true },
      { image: "/images/products/telecommands.png", transparent: false, monochrome: true },
  ]},
  { id: "solar", devices: [
      { image: "/images/products/solar-led-lights.png", transparent: false, monochrome: true },
      { image: "/images/products/torches.png", transparent: false, monochrome: true },
  ]},
  { id: "powerbanks", devices: [
      { image: "/images/products/power-banks.jpg", transparent: false, monochrome: true },
      { image: "/images/products/multi-sockets.png", transparent: false, monochrome: true },
  ]},
];

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.12 } },
  exit: { transition: { staggerChildren: 0.05, staggerDirection: -1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 26, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -18, filter: "blur(6px)", transition: { duration: 0.32, ease: "easeIn" } },
};

function Device({ device, className, floatDelay = 0, calm }) {
  const mono = device.monochrome ? " grayscale contrast-125" : "";
  if (device.transparent) {
    return (
      <motion.div
        className={className}
        animate={calm ? undefined : { y: [0, -16, 0], rotate: [0, 1.5, 0, -1.5, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: floatDelay }}
      >
        <img
          src={device.image}
          alt=""
          fetchPriority="high"
          className={`h-full w-auto select-none drop-shadow-[0_28px_32px_rgba(10,61,42,0.2)]${mono}`}
          draggable={false}
        />
      </motion.div>
    );
  }
  return (
    <motion.img
      src={device.image}
      alt=""
      draggable={false}
      className={`${className} select-none object-contain mix-blend-multiply drop-shadow-[0_28px_32px_rgba(10,61,42,0.22)]${mono}`}
      animate={calm ? undefined : { y: [0, -14, 0], scale: [1, 1.02, 1] }}
      transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut", delay: floatDelay }}
    />
  );
}

function DeviceStage({ slide, calm }) {
  const { t } = useTranslation();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 120, damping: 18 });
  const sy = useSpring(py, { stiffness: 120, damping: 18 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [10, -10]);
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

  const [d0, d1] = slide.devices;

  return (
    <div
      ref={stageRef}
      onPointerMove={move}
      onPointerLeave={leave}
      className="relative flex w-full items-center justify-center [perspective:1200px]"
      role="img"
      aria-label={alt}
    >
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/10 blur-3xl sm:h-[30rem] sm:w-[30rem]" />

      <motion.div
        className="relative aspect-[5/4] w-full max-w-[36rem] [transform-style:preserve-3d]"
        style={calm ? undefined : { rotateX, rotateY, transformPerspective: 1200 }}
      >
        {/* Back device, smaller, offset right */}
        <Device
          device={d1}
          calm={calm}
          floatDelay={1.2}
          className="absolute right-[2%] top-[16%] z-10 h-[46%] [transform:translateZ(0px)]"
        />
        {/* Front device, larger, offset left */}
        <Device
          device={d0}
          calm={calm}
          floatDelay={0}
          className="absolute left-[2%] top-[4%] z-20 h-[86%] [transform:translateZ(30px)]"
        />

        {/* Floor shadows */}
        <div aria-hidden="true" className="absolute bottom-[14%] left-[8%] h-4 w-32 rounded-full bg-black/15 blur-xl" />
        <div aria-hidden="true" className="absolute bottom-[6%] right-[10%] h-5 w-40 rounded-full bg-black/15 blur-xl" />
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
            variants={containerVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            className="min-w-0 text-center lg:text-left"
          >
            <motion.p variants={itemVariants} className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-2xs font-bold uppercase tracking-wider text-brand">
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />{t(`home.heroSlides.${active}.badge`)}
            </motion.p>
            <motion.h1 variants={itemVariants} id="hero-title" className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0B1712] sm:text-5xl lg:text-6xl">
              <ScrambleText text={t(`home.heroSlides.${active}.title`)} />
            </motion.h1>
            <motion.p variants={itemVariants} className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#4B5A53] sm:text-lg lg:mx-0">
              {t(`home.heroSlides.${active}.sub`)}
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
              initial={{ opacity: 0, scale: 0.94, filter: "blur(8px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.94, filter: "blur(8px)" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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