import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "../lib/cn";
import { useCalmMotion } from "../lib/theme";
import Seo from "../components/Seo";
import { Eyebrow } from "../components/ui";
import MaskReveal from "../components/effects/MaskReveal";

function Shell({ eyebrow, title, description, children, seoPath }) {
  const { t } = useTranslation();
  return (
    <>
      <Seo title={title} description={description} path={seoPath} />
      <div className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-muted">
          <Link to="/" className="hover:text-brand">{t("nav.home")}</Link> <span aria-hidden="true">/</span> <span className="font-semibold text-ink">{title}</span>
        </nav>
        <MaskReveal>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="h1">{title}</h1>
          <p className="mt-2 text-base text-ink-muted sm:text-lg">{description}</p>
        </MaskReveal>
        <div className="mt-8 space-y-5">{children}</div>
      </div>
    </>
  );
}

export function Faq() {
  const { t } = useTranslation();
  return (
    <Shell eyebrow={t("info.help")} title={t("faq.title")} description={t("info.faqDesc")} seoPath="/faq">
      <FaqAccordion />
      <p className="text-center text-sm text-ink-muted">{t("info.stillHelp")} <Link to="/support" className="link">{t("info.contactSupport")}</Link>.</p>
    </Shell>
  );
}

function FaqAccordion() {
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

