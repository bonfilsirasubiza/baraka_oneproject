import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "../../lib/motion";

/**
 * Scroll-driven 3D: children sit in 3D space and tilt/rotate as the section moves
 * through the viewport. Uses transform only; plain block for reduced motion.
 */
export default function Scroll3D({ children, className, tiltX = 14, tiltY = 12, lift = 60 }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [tiltX, 0, -tiltX]);
  const rotateY = useTransform(scrollYProgress, [0, 0.5, 1], [-tiltY, 0, tiltY]);
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [lift, 0, -lift]);

  if (reduced) return <div className={className}>{children}</div>;
  return (
    <div ref={ref} className={["overflow-x-clip px-4 -mx-4", className].filter(Boolean).join(" ")} style={{ perspective: 1200 }}>
      <motion.div style={{ rotateX, rotateY, y, transformStyle: "preserve-3d" }}>{children}</motion.div>
    </div>
  );
}
