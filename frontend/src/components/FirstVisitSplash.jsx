import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePrefersReducedMotion } from "../lib/motion";

const KEY = "baraka.visited";

/** Centered "Baraka Shop" splash shown only on the first visit. */
export default function FirstVisitSplash() {
  const reduced = usePrefersReducedMotion();
  const [show, setShow] = useState(() => {
    try {
      return !window.localStorage.getItem(KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!show) return undefined;
    const timer = window.setTimeout(() => setShow(false), reduced ? 700 : 1500);
    return () => window.clearTimeout(timer);
  }, [show, reduced]);

  useEffect(() => {
    if (!show) {
      try {
        window.localStorage.setItem(KEY, "1");
      } catch {
        // Ignore storage errors.
      }
    }
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="first-visit-splash"
          role="status"
          aria-live="polite"
          aria-label="Loading Baraka Shop"
          initial={reduced ? { opacity: 0 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.15 : 0.4, ease: "easeOut" }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-surface"
        >
          <div className="flex flex-col items-center gap-4 px-6 text-center">
            <motion.span
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: reduced ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl"
            >
              Baraka <span className="text-brand">Shop</span>
            </motion.span>
            <motion.span
              initial={reduced ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : 0.25 }}
              className="text-sm font-medium text-ink-muted"
            >
              Loading…
            </motion.span>
            <motion.div
              aria-hidden="true"
              initial={reduced ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.35 }}
              className="mt-2 h-1 w-32 overflow-hidden rounded-full bg-elevated"
            >
              <motion.span
                aria-hidden="true"
                className="block h-full w-1/3 rounded-full bg-brand"
                animate={reduced ? undefined : { x: ["-100%", "300%"] }}
                transition={reduced ? undefined : { duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
              />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}