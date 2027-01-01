import { usePrefersReducedMotion } from "../lib/motion";
import { cn } from "../lib/cn";

/** Floating product image: a gentle up and down motion with a soft shadow under it.
 * Uses a CSS transform animation (compositor only) and stays still for reduced-motion users. */
export default function FloatImage({ children, className, distance = 6, duration = 4.5, delay = 0 }) {
  const reduced = usePrefersReducedMotion();
  return (
    <div className={cn("relative h-full", className)}>
      <div
        className={cn("h-full w-full will-change-transform", !reduced && "float-soft")}
        style={reduced ? undefined : { animationDuration: `${duration}s`, animationDelay: `${delay}s`, "--float-distance": `-${Math.min(Math.abs(distance), 10)}px` }}
      >
        {children}
      </div>
      {!reduced && <div aria-hidden="true" className="pointer-events-none absolute inset-x-[22%] bottom-1 h-2 rounded-full bg-ink/10 blur-md" />}
    </div>
  );
}
