import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { cn } from "../lib/cn";
import { useCalmMotion } from "../lib/theme";
import { Eyebrow } from "./ui";
import { Reveal } from "./Reveal";

export function TestimonialCarousel({ items = [] }) {
  const [[index, direction], setState] = useState([0, 0]);
  const [paused, setPaused] = useState(false);
  const [reduced] = useState(() => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  const count = items.length;

  const go = useCallback((next) => {
    if (count < 2) return;
    setState(([current]) => {
      const target = ((next % count) + count) % count;
      return [target, target === current ? 0 : target > current ? 1 : -1];
    });
  }, [count]);

  useEffect(() => {
    if (paused || reduced || count < 2) return undefined;
    const t = setInterval(() => go(index + 1), 6000);
    return () => clearInterval(t);
  }, [paused, reduced, index, go, count]);

  if (!count) return <p className="mt-4 text-center text-sm text-ink-muted">Customer stories will appear here when approved feedback is added.</p>;
  const item = items[index];

  return (
    <div
      className="card mx-auto max-w-2xl text-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Customer stories"
    >
      <Quote className="mx-auto h-6 w-6 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
      <div className="relative mt-3 min-h-24">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.figure
            key={`${item.name}-${index}`}
            custom={direction}
            initial={{ opacity: 0, x: direction * 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -32 }}
            transition={{ duration: reduced ? 0 : 0.35, ease: "easeOut" }}
          >
            <blockquote className="text-base font-medium leading-relaxed sm:text-lg">{item.text}</blockquote>
            <figcaption className="mt-3">
              <span className="block text-sm font-bold">{item.name}</span>
              {item.place && <span className="text-xs text-ink-muted">{item.place}</span>}
            </figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous story"
            className="btn-icon border border-line bg-card shadow-e1 active:scale-95">
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <div className="flex items-center gap-1.5" role="group" aria-label="Choose story">
            {items.map((t, i) => (
              <button key={`${t.name}-${i}`} type="button" onClick={() => go(i)} aria-label={`Story ${i + 1}: ${t.name}`}
                aria-current={i === index ? "true" : undefined}
                className={cn("h-2.5 rounded-full transition-all", i === index ? "w-6 bg-ink" : "w-2.5 bg-ink/30 hover:bg-ink/55")} />
            ))}
          </div>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next story"
            className="btn-icon border border-line bg-card shadow-e1 active:scale-95">
            <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

const FAQS = [
  { q: "How much does a service cost?", a: "Price depends on the service you need. Send a request, and we confirm the price with you before any work starts. Official fees, if any, are paid to the institution." },
  { q: "How do I pay for a product?", a: "You can pay by card, MTN MoMo, Airtel Money, bank transfer, or cash when we deliver. The total is shown at checkout before you pay." },
  { q: "Do you deliver outside the capital?", a: "Yes. We deliver to districts across Rwanda. The fee and time depend on your zone, and you see them at checkout." },
  { q: "Can you help me with Irembo, RRA or RSSB?", a: "Yes. We help with Irembo, RRA, RDB, RSSB, RURA, bank agent and Mobile Money. BARAKA is a private business, not an official government platform." },
  { q: "What if my product stops working?", a: "Many products carry a warranty. You can check your warranty on the support page, or open a support ticket and we will help you." },
];

export function FaqAccordion() {
  const calm = useCalmMotion();
  const [open, setOpen] = useState(0);
  return (
    <div className="w-full space-y-3">
      {FAQS.map((f, i) => {
        const isOpen = open === i;
        return (
          <div
            key={f.q}
            className={cn(
              "overflow-hidden rounded-card border bg-card transition-all duration-300",
              isOpen ? "border-brand/40 shadow-depth2" : "border-line shadow-e1 hover:border-brand/30 hover:shadow-depth1",
            )}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                id={`faq-button-${i}`}
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"
              >
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold transition-colors", isOpen ? "bg-brand text-on-brand" : "bg-elevated text-ink-muted")} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 text-sm font-bold leading-snug sm:text-base">{f.q}</span>
                <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors", isOpen ? "border-brand/40 bg-brand/10 text-brand" : "border-line bg-card text-ink-muted")} aria-hidden="true">
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", isOpen && "rotate-180")} strokeWidth={2} />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-button-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: calm ? 0 : 0.28, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <p className="max-w-prose pb-5 pl-[3.75rem] pr-5 text-sm leading-relaxed text-ink-muted sm:pl-[4rem] sm:pr-6">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export function TestimonialsSection({ items = [] }) {
  return (
    <section className="section" aria-labelledby="testimonials-heading">
      <Reveal>
        <Eyebrow>Customer stories</Eyebrow>
        <h2 id="testimonials-heading" className="h2">What customers say</h2>
        <TestimonialCarousel items={items} />
      </Reveal>
    </section>
  );
}

export function FaqSection() {
  return (
    <section className="section" aria-labelledby="faq-heading">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-10">
        <Reveal>
          <Eyebrow>Questions</Eyebrow>
          <h2 id="faq-heading" className="h2">Frequently asked questions</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">Quick answers about prices, payment, delivery and services. Still need help? Talk to us.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/contact" className="btn-primary btn-sm">Talk to us</Link>
            <Link to="/faq" className="btn-outline btn-sm">All questions</Link>
          </div>
        </Reveal>
        <Reveal>
          <FaqAccordion />
        </Reveal>
      </div>
    </section>
  );
}
