import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, ShoppingBag } from "lucide-react";
import Hero3D from "./Hero3D";
import FluidHero from "./effects/FluidHero";
import ScrambleText from "./effects/ScrambleText";

/**
 * Home hero: dark-to-primary green panel, one headline, one main button and
 * a 3D product stage (right of the text on desktop, below the text on phones).
 * FluidHero is the pointer-reactive backdrop; it stays still for reduced motion
 * and weak devices. The product stage falls back to a still photo on touch,
 * small screens, missing WebGL or reduced motion.
 */
export default function HeroBold() {
  return (
    <section aria-labelledby="hero-title" className="hero-panel relative isolate overflow-hidden text-white shadow-depth2">
      <FluidHero className="absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0A3D2A]/85 via-[#0F7A4D]/70 to-[#0A3D2A]/80" />
      <div className="relative mx-auto grid w-full max-w-page items-center gap-8 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-12 lg:py-20">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-2xs font-bold uppercase tracking-wider text-white/90 backdrop-blur">
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />Shop and services · Rwanda
          </p>
          <h1 id="hero-title" className="mt-4 font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-7xl">
            <ScrambleText text="Electronics and digital services in Rwanda." />
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Phones, solar lights and power banks, plus real help with Irembo, RRA, RDB and Mobile Money. Delivered across Rwanda.
          </p>
          <div className="mt-7 flex flex-col gap-3 xs:flex-row xs:items-center">
            <Link to="/shop" className="btn-accent btn-lg w-full justify-center xs:w-auto">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />Shop now
            </Link>
            <Link to="/services" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control px-2 text-sm font-bold text-white underline-offset-4 hover:underline">
              Book a service <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-white/80">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />Genuine products</span>
            <span>MTN MoMo and Airtel Money</span>
            <span>Cash on delivery</span>
          </p>
        </div>

        {/* 3D product stage: below the text on phones, beside the text on desktop. */}
        <div className="flex min-w-0 items-center justify-center">
          <div className="rounded-modal bg-card/10 p-3 backdrop-blur-sm sm:p-5">
            <div className="rounded-card bg-surface/95 p-2 text-ink shadow-depth3 sm:p-3">
              <Hero3D />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
