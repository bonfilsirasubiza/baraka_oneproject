import { useEffect, useRef, useState } from "react";

/**
 * Shared motion tokens. Keep in sync with the CSS variables in src/index.css.
 * Use these values instead of hard-coded durations in components.
 */
export const MOTION = {
  fast: 0.15,
  base: 0.22,
  slow: 0.36,
  hero: 0.55,
  ease: [0.22, 1, 0.36, 1],
  spring: { type: "spring", stiffness: 320, damping: 26 },
  stagger: 0.07,
};

/** CSS variable strings, for style props or canvas code. */
export const MOTION_CSS = {
  fast: "var(--motion-fast)",
  base: "var(--motion-base)",
  slow: "var(--motion-slow)",
  ease: "var(--ease-out)",
};

/** True when the user asked for reduced motion. */
export function usePrefersReducedMotion() {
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

/** Weak / low-memory devices get simpler effects. */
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
    }, { rootMargin: "80px", threshold: options.threshold ?? 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [inView, options.threshold]);
  return [ref, inView];
}

/** Reports whether an element is visible. Used to pause canvas effects off screen. */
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

/**
 * Count from 0 to `value` with ease-out, ending on the exact value.
 * Reduced motion (or `instant`) shows the value immediately.
 */
export function useCountUp(value, { duration = 900, format, start = true } = {}) {
  const reduced = usePrefersReducedMotion();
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
      // End exactly on the target value on the last frame.
      setShown(t >= 1 ? safe : Math.round(safe * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safe, duration, reduced, start]);

  const text = format ? format(shown) : shown.toLocaleString("en-RW");
  return { value: shown, text };
}
