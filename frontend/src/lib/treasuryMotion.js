import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Motion tokens for the Baraka treasury site.
 * Keep these in sync with the CSS custom properties in styles/treasury.css.
 */
export const TR_MOTION = {
  tap: 150,
  ui: 300,
  reveal: [600, 900],
  chart: 1000,
  float: 6000,
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
  stagger: 70,
};

/** True when the user prefers reduced motion. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => Boolean(typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

/** Weak / low-memory devices get still images instead of 3D. */
export function useWeakDevice() {
  const [weak, setWeak] = useState(false);
  useEffect(() => {
    const mem = navigator.deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency ?? 8;
    const saveData = Boolean(navigator.connection?.saveData);
    setWeak(mem <= 2 || cores <= 2 || saveData);
  }, []);
  return weak;
}

/** Runs once when the element enters the viewport. */
export function useInViewOnce(options = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return undefined;
    if (typeof IntersectionObserver === "undefined") { setInView(true); return undefined; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); io.disconnect(); }
    }, { rootMargin: options.rootMargin ?? "80px", threshold: options.threshold ?? 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [inView, options.rootMargin, options.threshold]);
  return [ref, inView];
}

/** Reports whether an element is visible. Used to pause 3D loops off screen. */
export function useVisible(ref, rootMargin = "120px") {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return visible;
}

/** True while the browser tab is visible. */
export function useTabVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", on);
    on();
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return visible;
}

/** Count from 0 to value on first view, then settle on the exact value. */
export function useCountUp(value, { duration = TR_MOTION.chart, start = true, format } = {}) {
  const reduced = useReducedMotion();
  const numeric = Number(value);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const [shown, setShown] = useState(reduced || !start ? safe : 0);
  const started = useRef(false);

  useEffect(() => {
    if (!start || reduced) { setShown(safe); return undefined; }
    if (started.current && shown === safe) return undefined;
    started.current = true;
    let raf;
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(t >= 1 ? safe : safe * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safe, duration, reduced, start]);

  const text = format ? format(shown) : Math.round(shown).toLocaleString("en-US");
  return { value: shown, text };
}

/** Pointer / device tilt values in -1..1, smoothed. */
export function usePointerTilt(ref, enabled = true) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;
    let raf = 0;
    let target = { x: 0, y: 0 };
    let current = { x: 0, y: 0 };
    const loop = () => {
      current = {
        x: current.x + (target.x - current.x) * 0.08,
        y: current.y + (target.y - current.y) * 0.08,
      };
      setTilt({ x: current.x, y: current.y });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      target = {
        x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)),
        y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2)),
      };
    };
    const onLeave = () => { target = { x: 0, y: 0 }; };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [ref, enabled]);
  return tilt;
}

/** Ripple wave on click or tap. Attach to a button. */
export function useRipple() {
  const [ripples, setRipples] = useState([]);
  const trigger = useCallback((e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height);
    const id = Date.now() + Math.random();
    const x = (e.clientX ?? r.left + r.width / 2) - r.left - size / 2;
    const y = (e.clientY ?? r.top + r.height / 2) - r.top - size / 2;
    setRipples((list) => [...list, { id, x, y, size }]);
    window.setTimeout(() => setRipples((list) => list.filter((p) => p.id !== id)), 650);
  }, []);
  return { ripples, trigger };
}
