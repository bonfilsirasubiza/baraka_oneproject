import { useEffect, useState } from "react";
import { useInViewOnce, usePrefersReducedMotion } from "../../lib/motion";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ#%&@0123456789";

/**
 * Text scramble on headings: characters settle from random glyphs to the final text
 * when the heading enters the screen. Screen readers get the final text from aria-label.
 */
export default function ScrambleText({ text = "", as: Tag = "span", className, duration = 700, delay = 0 }) {
  const [ref, inView] = useInViewOnce();
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!inView || reduced) { setDisplay(text); return undefined; }
    const chars = Array.from(text);
    let raf;
    let start = 0;
    const tick = (now) => {
      if (!start) start = now + delay;
      const elapsed = now - start;
      if (elapsed < 0) { raf = requestAnimationFrame(tick); return; }
      const progress = Math.min(1, elapsed / duration);
      const settled = Math.floor(progress * chars.length);
      setDisplay(chars.map((ch, i) => {
        if (i < settled || ch === " ") return ch;
        return CHARS[Math.floor(Math.random() * CHARS.length)];
      }).join(""));
      if (progress < 1) raf = requestAnimationFrame(tick);
      else setDisplay(text);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, text, duration, delay]);

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      <span aria-hidden="true">{display}</span>
    </Tag>
  );
}
