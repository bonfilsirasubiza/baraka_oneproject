import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, ShieldCheck, ShoppingBag } from "lucide-react";
import { CATEGORY_IMAGES } from "../data/images";
import { cn } from "../lib/cn";
import SmartImage from "./SmartImage";
import ScrambleText from "./effects/ScrambleText";

const SHOTS = [
  { ...CATEGORY_IMAGES.smartphones, caption: "Phones and accessories" },
  { ...CATEGORY_IMAGES["solar-led-lights"], caption: "Solar lights" },
  { ...CATEGORY_IMAGES["power-banks"], caption: "Power banks" },
];

/** Simple white hero: headline, one line, two buttons, real photos. */
export default function HeroBold() {
  return (
    <section aria-labelledby="hero-title" className="relative border-y border-line bg-surface text-ink">
      <div className="relative mx-auto grid w-full max-w-page items-center gap-8 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-12 lg:py-20">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-2xs font-bold uppercase tracking-wider text-ink-muted">
            <ShoppingBag className="h-3.5 w-3.5 text-brand" aria-hidden="true" />Shop and services · Rwanda
          </p>
          <h1 id="hero-title" className="mt-4 font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-ink sm:text-5xl lg:text-6xl xl:text-7xl">
            <ScrambleText text="Electronics and digital services in Rwanda." />
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
            Phones, solar lights and power banks, plus real help with Irembo, RRA, RDB and Mobile Money. Delivered across Rwanda.
          </p>
          <div className="mt-7 flex flex-col gap-3 xs:flex-row xs:flex-wrap">
            <a href="#featured" className="btn-primary btn-lg w-full justify-center xs:w-auto">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />Shop Devices
            </a>
            <Link to="/services" className="btn-outline btn-lg w-full justify-center xs:w-auto">
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />Our Services
            </Link>
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-ink-muted">
            <span>Delivery across Rwanda</span>
            <span>MTN MoMo and Airtel Money</span>
            <span>Cash on delivery</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="relative col-span-1 row-span-2 min-h-[15rem] overflow-hidden rounded-modal border border-line bg-elevated shadow-e2">
            <SmartImage src={SHOTS[0].image} fallback={SHOTS[0].fallback} alt={SHOTS[0].alt} eager className="absolute inset-0 h-full w-full" />
            <span className="absolute inset-x-2 bottom-2 rounded-control bg-ink/80 px-2.5 py-1.5 text-2xs font-bold text-surface backdrop-blur">{SHOTS[0].caption}</span>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-modal border border-line bg-elevated shadow-e1">
            <SmartImage src={SHOTS[1].image} fallback={SHOTS[1].fallback} alt={SHOTS[1].alt} className="absolute inset-0 h-full w-full" />
            <span className="absolute inset-x-2 bottom-2 rounded-control bg-ink/80 px-2.5 py-1.5 text-2xs font-bold text-surface backdrop-blur">{SHOTS[1].caption}</span>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-modal border border-line bg-elevated shadow-e1">
            <SmartImage src={SHOTS[2].image} fallback={SHOTS[2].fallback} alt={SHOTS[2].alt} className="absolute inset-0 h-full w-full" />
            <span className="absolute inset-x-2 bottom-2 rounded-control bg-ink/80 px-2.5 py-1.5 text-2xs font-bold text-surface backdrop-blur">{SHOTS[2].caption}</span>
          </div>
          <Link to="/services" className="col-span-2 flex items-center justify-between gap-3 rounded-card border border-line bg-elevated px-4 py-3 text-sm font-bold text-ink transition hover:bg-card">
            <span className="flex min-w-0 items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />Seven services: Irembo, RRA, RDB, RSSB, RURA, banks, Mobile Money</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}