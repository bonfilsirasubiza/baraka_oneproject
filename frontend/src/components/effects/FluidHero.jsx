import { useEffect, useRef } from "react";
import { usePrefersReducedMotion, useWeakDevice, useVisible } from "../../lib/motion";
import { cn } from "../../lib/cn";

const COLORS = [[11, 110, 79], [52, 211, 153], [245, 165, 36], [16, 185, 129], [52, 211, 153]];

/**
 * Fluid simulation background for the hero: soft coloured ink blobs drift, push away from
 * the pointer and wrap around the edges. Canvas 2D, no library.
 *  - pauses when off screen or when the tab is hidden
 *  - static gradient for reduced-motion and weak devices
 *  - device pixel ratio capped at 1.5
 */
export default function FluidHero({ className }) {
  const canvasRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const weak = useWeakDevice();
  const visible = useVisible(canvasRef, "80px");
  const staticMode = reduced || weak;

  useEffect(() => {
    if (staticMode) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 1;
    let h = 1;
    let raf = 0;
    let running = false;

    const blobs = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random(), y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0005, vy: (Math.random() - 0.5) * 0.0005,
      r: 0.16 + Math.random() * 0.24, c: COLORS[i % COLORS.length],
      phase: Math.random() * Math.PI * 2,
    }));
    const pointer = { x: -1, y: -1, active: false };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = (e.clientY - rect.top) / rect.height;
      pointer.active = pointer.x >= -0.1 && pointer.x <= 1.1 && pointer.y >= -0.1 && pointer.y <= 1.1;
    };

    let last = 0;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (!running) return;
      const dt = Math.min(32, now - last || 16);
      last = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, w, h);

      for (const b of blobs) {
        // Gentle flow field plus pointer repulsion.
        b.vx += Math.sin(t * 0.4 + b.phase + b.y * 6) * 0.000008 * dt;
        b.vy += Math.cos(t * 0.35 + b.phase + b.x * 5) * 0.000008 * dt;
        if (pointer.active) {
          const dx = b.x - pointer.x;
          const dy = (b.y - pointer.y) * (h / w);
          const d2 = dx * dx + dy * dy + 0.01;
          if (d2 < 0.06) {
            const push = 0.00005 * dt / d2;
            b.vx += dx * push;
            b.vy += dy * push * (w / h);
          }
        }
        b.vx *= 0.995;
        b.vy *= 0.995;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < -0.2) b.x = 1.2;
        if (b.x > 1.2) b.x = -0.2;
        if (b.y < -0.2) b.y = 1.2;
        if (b.y > 1.2) b.y = -0.2;

        const cx = b.x * w;
        const cy = b.y * h;
        const radius = b.r * Math.min(w, h);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        const [r, gr, bl] = b.c;
        g.addColorStop(0, `rgba(${r},${gr},${bl},0.30)`);
        g.addColorStop(0.55, `rgba(${r},${gr},${bl},0.10)`);
        g.addColorStop(1, `rgba(${r},${gr},${bl},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const start = () => {
      if (raf) return;
      raf = requestAnimationFrame(draw);
    };
    const onVisibility = () => { running = !document.hidden; if (running) last = 0; };

    resize();
    running = !document.hidden;
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [staticMode]);

  // Pause rendering when the hero scrolls off screen.
  useEffect(() => {
    if (staticMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.style.visibility = visible ? "visible" : "hidden";
  }, [visible, staticMode]);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {staticMode ? (
        <div
          className="absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(45% 60% at 18% 25%, rgb(var(--c-primary) / .28), transparent 70%), radial-gradient(40% 55% at 82% 30%, rgb(var(--c-accent) / .30), transparent 70%), radial-gradient(50% 60% at 55% 85%, rgb(var(--c-primary) / .22), transparent 70%)",
          }}
        />
      ) : (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  );
}
