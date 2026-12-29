import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { cn } from "../lib/cn";
import { useCalmMotion } from "../lib/theme";
import { Eyebrow } from "./ui";
import { Reveal } from "./Reveal";

export function TestimonialCarousel({ items = [] }) {
  const { t } = useTranslation();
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

  if (!count) return <p className="mt-4 text-center text-sm text-ink-muted">{t("testimonials.empty")}</p>;
  const item = items[index];

  return (
    <div
      className="card mx-auto max-w-2xl text-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={t("testimonials.eyebrow")}
    >
      {item.image && <img src={item.image} alt="" loading="lazy" className="mx-auto mb-3 h-16 w-16 rounded-full object-cover" />}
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
          <button type="button" onClick={() => go(index - 1)} aria-label={t("testimonials.prev")}
            className="btn-icon border border-line bg-card shadow-e1 active:scale-95">
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <div className="flex items-center gap-1.5" role="group" aria-label={t("testimonials.choose")}>
            {items.map((item, i) => (
              <button key={`${item.name}-${i}`} type="button" onClick={() => go(i)} aria-label={t("testimonials.story", { n: i + 1, name: item.name })}
                aria-current={i === index ? "true" : undefined}
                className={cn("h-2.5 rounded-full transition-all", i === index ? "w-6 bg-ink" : "w-2.5 bg-ink/30 hover:bg-ink/55")} />
            ))}
          </div>
          <button type="button" onClick={() => go(index + 1)} aria-label={t("testimonials.next")}
            className="btn-icon border border-line bg-card shadow-e1 active:scale-95">
            <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export function FaqAccordion() {
  const { t } = useTranslation();
  const calm = useCalmMotion();
  const [open, setOpen] = useState(0);
  const FAQS = [1, 2, 3, 4, 5].map((i) => ({ q: t(`faq.q${i}`), a: t(`faq.a${i}`) }));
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
  const { t } = useTranslation();
  return (
    <section className="section" aria-labelledby="testimonials-heading">
      <Reveal>
        <Eyebrow>{t("testimonials.eyebrow")}</Eyebrow>
        <h2 id="testimonials-heading" className="h2">{t("testimonials.title")}</h2>
        <TestimonialCarousel items={items} />
      </Reveal>
    </section>
  );
}

export function FaqSection() {
  const { t } = useTranslation();
  return (
    <section className="section" aria-labelledby="faq-heading">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-10">
        <Reveal>
          <Eyebrow>{t("faq.eyebrow")}</Eyebrow>
          <h2 id="faq-heading" className="h2">{t("faq.title")}</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{t("faq.intro")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/contact" className="btn-primary btn-sm">{t("faq.talk")}</Link>
            <Link to="/faq" className="btn-outline btn-sm">{t("faq.all")}</Link>
          </div>
        </Reveal>
        <Reveal>
          <FaqAccordion />
        </Reveal>
      </div>
    </section>
  );
}
