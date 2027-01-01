import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { MOTION, useCountUp, usePrefersReducedMotion } from "../lib/motion";

/** Shared scroll-reveal and stagger motion. Runs once, animates transform and opacity only. */
export function Reveal({ children, className, delay = 0 }) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={reduced ? { duration: 0 } : { duration: MOTION.slow + 0.09, delay, ease: MOTION.ease }}
    >
      {children}
    </motion.div>
  );
}

const parent = { hidden: {}, show: { transition: { staggerChildren: MOTION.stagger } } };
const child = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: MOTION.slow, ease: MOTION.ease } },
};

export function Stagger({ children, className, ...rest }) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div className={className} variants={reduced ? undefined : parent} initial={reduced ? false : "hidden"} whileInView={reduced ? undefined : "show"} viewport={{ once: true, amount: 0.08 }} {...rest}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div className={className} variants={reduced ? undefined : child}>
      {children}
    </motion.div>
  );
}

/** Number that counts up when it enters the screen. Instant for reduced-motion users. Ends on the exact value. */
export function AnimatedCounter({ value = 0, suffix = "", prefix = "", format, duration = 1200, start }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const { text } = useCountUp(value, {
    duration,
    start: start ?? inView,
    format: (n) => `${prefix}${format ? format(n) : n.toLocaleString("en-RW")}${suffix}`,
  });
  return <span ref={ref}>{text}</span>;
}
