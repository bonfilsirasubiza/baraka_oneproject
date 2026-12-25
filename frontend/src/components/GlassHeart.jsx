import { Heart } from "lucide-react";
import { cn } from "../lib/cn";

/**
 * Heart that fills from the bottom like a glass when active.
 * The fill level transitions with CSS, so it works with reduced motion too
 * (the heart simply appears filled). Pass `size` in pixels.
 */
export default function GlassHeart({ active = false, size = 16, className }) {
  return (
    <span aria-hidden="true" className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      <Heart className="absolute inset-0 h-full w-full text-current" strokeWidth={2} />
      <span
        className={cn("absolute inset-0 overflow-hidden transition-[height] duration-500 ease-out", active ? "h-full" : "h-0")}
        style={{ transitionTimingFunction: "var(--ease-snug)" }}
      >
        <Heart className="absolute left-0 h-full w-full fill-current text-current" strokeWidth={2} style={{ width: size, height: size, top: "auto", bottom: 0 }} />
        <span className={cn("absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/45 to-transparent", active ? "opacity-100" : "opacity-0", "transition-opacity duration-500")} />
      </span>
    </span>
  );
}
