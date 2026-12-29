import { useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ShieldCheck, ShoppingBag } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import ScrambleText from "./effects/ScrambleText";
import { useCalmMotion } from "../lib/theme";

/**
 * Interactive 3D device stage: a real phone photo, real headphone photo and
 * real black radio photo, layered at different depths. Moving the pointer
 * over the stage tilts the scene, and each device floats a little. The photos
 * have clear backgrounds, so only the device and its soft shadow show.
 */
function DeviceStage() {
  const { t } = useTranslation();
  const calm = useCalmMotion();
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

  return (
    <div
      ref={stageRef}
      onPointerMove={move}
      onPointerLeave={leave}
      className="relative flex w-full items-center justify-center [perspective:1200px]"
      role="img"
      aria-label={t("home.heroImageAlt")}
    >
      {/* Soft green glow behind the devices. */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/10 blur-3xl sm:h-[28rem] sm:w-[28rem]" />

      <motion.div
        className="relative aspect-[5/4] w-full max-w-[34rem] [transform-style:preserve-3d]"
        style={calm ? undefined : { rotateX, rotateY, transformPerspective: 1200 }}
      >
        {/* Phone (real photo), further back */}
        <motion.div
          className="absolute left-[5%] top-[4%] z-10 h-[72%] [transform:translateZ(10px)]"
          animate={calm ? undefined : { y: [0, -12, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <img
            src="/images/hero-phone.png"
            alt=""
            width="352"
            height="798"
            fetchPriority="high"
            className="h-full w-auto select-none drop-shadow-[0_24px_28px_rgba(10,61,42,0.18)]"
            draggable={false}
          />
        </motion.div>

        {/* Headphones (real photo), middle depth */}
        <motion.div
          className="absolute right-[0%] top-[7%] z-20 w-[47%] [transform:translateZ(60px)]"
          animate={calm ? undefined : { y: [0, 14, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        >
          <img
            src="/images/hero-headphones.png"
            alt=""
            width="597"
            height="804"
            fetchPriority="high"
            className="h-auto w-full select-none drop-shadow-[0_26px_30px_rgba(10,61,42,0.2)]"
            draggable={false}
          />
        </motion.div>

        {/* Radio (real photo), in front and closest to the viewer */}
        <motion.div
          className="absolute bottom-[1%] left-[23%] z-30 w-[37%] [transform:translateZ(110px)]"
          animate={calm ? undefined : { y: [0, -9, 0] }}
          transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <img
            src="/images/hero-radio.png"
            alt=""
            width="560"
            height="744"
            className="h-auto w-full select-none drop-shadow-[0_26px_30px_rgba(10,61,42,0.22)]"
            draggable={false}
          />
        </motion.div>

        {/* Floor shadows */}
        <div aria-hidden="true" className="absolute bottom-[20%] left-[8%] h-4 w-28 rounded-full bg-black/15 blur-xl" />
        <div aria-hidden="true" className="absolute bottom-[8%] right-[14%] h-5 w-36 rounded-full bg-black/15 blur-xl" />
        <div aria-hidden="true" className="absolute bottom-[0%] left-[24%] h-5 w-44 rounded-full bg-black/20 blur-xl" />
      </motion.div>
    </div>
  );
}

/**
 * Home hero: pure white, full page width (not a card). Headline, main button
 * and trust points on the left; the interactive 3D phone and headphone stage
 * on the right. On phones the stage sits below the text.
 */
export default function HeroBold() {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate -mx-4 -mt-6 overflow-hidden bg-white text-[#0B1712] sm:-mx-8 lg:-mx-12"
    >
      <div className="relative mx-auto grid w-full max-w-page items-center gap-8 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-12 lg:py-16">
        <div className="min-w-0 text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-2xs font-bold uppercase tracking-wider text-brand">
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />{t("home.heroBadge")}
          </p>
          <h1 id="hero-title" className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0B1712] sm:text-5xl lg:text-6xl">
            <ScrambleText text={t("home.heroTitle")} />
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#4B5A53] sm:text-lg lg:mx-0">
            {t("home.heroSub")}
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
        </div>

        <div className="flex min-w-0 items-center justify-center">
          <DeviceStage />
        </div>
      </div>
    </section>
  );
}
