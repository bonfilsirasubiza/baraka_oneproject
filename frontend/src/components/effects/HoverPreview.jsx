import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePrefersReducedMotion } from "../../lib/motion";
import { cn } from "../../lib/cn";

/**
 * Hover preview: shows a floating preview card next to the pointer on desktop.
 * On phones (coarse pointer) there is a tap option: tap the card and `onTap` opens
 * the same preview in a sheet / modal. Hover previews never run for reduced motion.
 */
export default function HoverPreview({ preview, onTap, className, children, label = "Open preview" }) {
  const reduced = usePrefersReducedMotion();
  const [pos, setPos] = useState(null);
  const [fine, setFine] = useState(false);
  const hideTimer = useRef(null);

  useEffect(() => {
    setFine(Boolean(window.matchMedia?.("(pointer: fine)").matches));
    return () => clearTimeout(hideTimer.current);
  }, []);

  const show = (e) => {
    if (reduced || !fine || e.pointerType !== "mouse") return;
    clearTimeout(hideTimer.current);
    setPos({ x: e.clientX, y: e.clientY });
  };

  const move = (e) => {
    if (!pos || e.pointerType !== "mouse") return;
    setPos({ x: e.clientX, y: e.clientY });
  };

  const hide = () => {
    hideTimer.current = setTimeout(() => setPos(null), 80);
  };

  const visible = pos && preview;
  const left = visible ? Math.min(pos.x + 18, (typeof window !== "undefined" ? window.innerWidth : 1200) - 236) : 0;
  const top = visible ? Math.min(pos.y + 18, (typeof window !== "undefined" ? window.innerHeight : 800) - 260) : 0;

  return (
    <div
      className={cn("relative", className)}
      onPointerEnter={show}
      onPointerMove={move}
      onPointerLeave={hide}
      onClick={(e) => {
        if (fine) return;
        if (e.target.closest?.("a,button,input,select,textarea,label")) return;
        onTap?.(e);
      }}
    >
      {children}
      {!fine && onTap && (
        <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTap(e); }}
          className="absolute bottom-2 right-2 z-10 grid h-9 w-9 place-items-center rounded-full border border-line bg-card/95 text-ink shadow-e1 backdrop-blur"
          aria-label={label} title={label}>
          <span aria-hidden="true" className="text-base leading-none">⤢</span>
        </button>
      )}
      {visible && createPortal(
        <div aria-hidden="true" className="pointer-events-none fixed z-dropdown hidden w-56 overflow-hidden rounded-card border border-line bg-card p-2 shadow-depth3 lg:block"
          style={{ left, top }}>
          {preview}
        </div>,
        document.body,
      )}
    </div>
  );
}
