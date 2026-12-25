import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePrefersReducedMotion } from "../../lib/motion";
import { cn } from "../../lib/cn";

/**
 * Image trail: images appear along the pointer path inside the section and fade away.
 * On phones and for reduced-motion users the trail is replaced by a tap: each tap
 * shows one image at the tap point. Images never block clicks.
 */
export default function ImageTrail({ images = [], className, children }) {
  const hostRef = useRef(null);
  const lastPoint = useRef({ x: 0, y: 0, t: 0 });
  const counter = useRef(0);
  const [floaters, setFloaters] = useState([]);
  const reduced = usePrefersReducedMotion();
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    setFinePointer(Boolean(window.matchMedia?.("(pointer: fine)").matches));
  }, []);

  const spawn = useCallback((clientX, clientY) => {
    if (!images.length) return;
    const rect = hostRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    const id = ++counter.current;
    const image = images[id % images.length];
    const rot = (Math.random() - 0.5) * 30;
    setFloaters((list) => [...list.slice(-7), { id, x, y, rot, image }]);
    window.setTimeout(() => setFloaters((list) => list.filter((f) => f.id !== id)), 900);
  }, [images]);

  const onPointerMove = (e) => {
    if (reduced || !finePointer || e.pointerType !== "mouse") return;
    const now = performance.now();
    const dx = e.clientX - lastPoint.current.x;
    const dy = e.clientY - lastPoint.current.y;
    if (now - lastPoint.current.t < 60 && Math.hypot(dx, dy) < 70) return;
    lastPoint.current = { x: e.clientX, y: e.clientY, t: now };
    spawn(e.clientX, e.clientY);
  };

  const onPointerDown = (e) => {
    if (e.pointerType === "mouse") return;
    spawn(e.clientX, e.clientY);
  };

  return (
    <div ref={hostRef} className={cn("relative overflow-hidden", className)} onPointerMove={onPointerMove} onPointerDown={onPointerDown}>
      {children}
      <AnimatePresence>
        {floaters.map((f) => (
          <motion.img
            key={f.id}
            src={f.image.src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            initial={{ opacity: 0, scale: 0.6, rotate: f.rot * 0.4 }}
            animate={{ opacity: 1, scale: 1, rotate: f.rot }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute z-10 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-card border border-line object-cover shadow-depth2 sm:h-32 sm:w-32"
            style={{ left: f.x, top: f.y }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
