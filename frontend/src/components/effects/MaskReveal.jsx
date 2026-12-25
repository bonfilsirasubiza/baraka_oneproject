import { motion } from "framer-motion";
import { usePrefersReducedMotion } from "../../lib/motion";
import { cn } from "../../lib/cn";

/** Content revealed by a mask (clip-path) when it scrolls into view. Plain block for reduced motion. */
export default function MaskReveal({ children, className, delay = 0, direction = "up" }) {
  const reduced = usePrefersReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  const from = direction === "up" ? "inset(100% 0% 0% 0%)" : direction === "left" ? "inset(0% 100% 0% 0%)" : "inset(0% 100% 0% 0%)";
  return (
    <motion.div
      className={cn("will-change-[clip-path]", className)}
      initial={{ clipPath: from, opacity: 0.9 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
