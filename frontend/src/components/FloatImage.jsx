import { motion } from "framer-motion";
import { usePrefersReducedMotion } from "../lib/motion";
import { cn } from "../lib/cn";

/** Floating product image: a gentle up and down motion with a soft shadow under it.
 * Works on phones too (touch). Still for reduced-motion users. */
export default function FloatImage({ children, className, distance = 6, duration = 4.5, delay = 0 }) {
  const reduced = usePrefersReducedMotion();
  return (
    <div className={cn("relative h-full", className)}>
      <motion.div
        className="h-full w-full"
        animate={reduced ? undefined : { y: [0, -distance, 0] }}
        transition={reduced ? undefined : { duration, repeat: Infinity, ease: "easeInOut", delay }}
      >
        {children}
      </motion.div>
      {!reduced && <div aria-hidden="true" className="pointer-events-none absolute inset-x-[22%] bottom-1 h-2 rounded-full bg-ink/10 blur-md" />}
    </div>
  );
}
