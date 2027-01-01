import { motion, useMotionTemplate, useSpring, useTransform, useMotionValue } from "framer-motion";
import { useRef, useState } from "react";
import { usePrefersReducedMotion } from "../lib/motion";
import { cn } from "../lib/cn";

/**
 * 3D tilt card with mouse AND touch support.
 * - Mouse: card tilts toward the pointer (max 6 degrees) with a spring return.
 * - Touch: pressing gives a small press-in feedback; dragging tilts the card.
 * - Reduced motion: no tilt and no press transform; the card stays flat.
 * Text stays at its normal depth so it is always sharp; put lifted images in a
 * child with translateZ inside the card.
 */
export default function TiltCard({ children, className, max = 6, glare = true }) {
  const reduced = usePrefersReducedMotion();
  const [hover, setHover] = useState(false);
  const [pressed, setPressed] = useState(false);
  const touching = useRef(false);
  const limit = Math.min(Math.abs(max), 6);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 190, damping: 22, mass: 0.4 });
  const sy = useSpring(py, { stiffness: 190, damping: 22, mass: 0.4 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-limit, limit]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [limit, -limit]);
  const gx = useTransform(sx, (v) => `${(v + 0.5) * 100}%`);
  const gy = useTransform(sy, (v) => `${(v + 0.5) * 100}%`);
  const shine = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.45), transparent 55%)`;

  const move = (e) => {
    if (reduced) return;
    if (e.pointerType === "touch" && !touching.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !r.height) return;
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => { px.set(0); py.set(0); setHover(false); setPressed(false); touching.current = false; };

  return (
    <motion.div
      className={cn("relative h-full [transform-style:preserve-3d]", className)}
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 1000 }}
      onPointerDown={(e) => { if (e.pointerType === "touch") { touching.current = true; setPressed(true); move(e); } }}
      onPointerMove={move}
      onPointerEnter={(e) => { if (!reduced && e.pointerType === "mouse") setHover(true); }}
      onPointerUp={reset}
      onPointerCancel={reset}
      onPointerLeave={reset}
    >
      <div
        className="h-full [transform-style:preserve-3d] transition-transform duration-150 ease-out"
        style={reduced ? undefined : { transform: pressed ? "scale(.975)" : "scale(1)" }}
      >
        {children}
      </div>
      {glare && !reduced && (
        <span
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300", hover ? "opacity-100" : "opacity-0")}
          style={{ background: shine }}
        />
      )}
    </motion.div>
  );
}
