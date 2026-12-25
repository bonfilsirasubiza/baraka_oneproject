import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../lib/motion";

/**
 * Ripple on click / tap for buttons and chips in the public site.
 * Rendered only inside the public Layout, so it never runs on admin screens.
 * Reduced-motion users get no ripple.
 */
export default function RippleLayer() {
  const reduced = usePrefersReducedMotion();
  const host = useRef(null);

  useEffect(() => {
    if (reduced) return undefined;
    const onDown = (e) => {
      const target = e.target?.closest?.(".btn, .btn-icon, .chip, [data-ripple]");
      if (!target || target.disabled) return;
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.1;
      const color = getComputedStyle(target).backgroundColor || "currentColor";
      const span = document.createElement("span");
      span.className = "ripple-ink";
      span.style.width = `${size}px`;
      span.style.height = `${size}px`;
      span.style.left = `${e.clientX - size / 2}px`;
      span.style.top = `${e.clientY - size / 2}px`;
      span.style.background = color;
      span.style.position = "fixed";
      span.style.zIndex = "70";
      host.current?.appendChild(span);
      setTimeout(() => span.remove(), 600);
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [reduced]);

  return <div ref={host} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70]" />;
}
