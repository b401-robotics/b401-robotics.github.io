import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useReducedMotion } from "../hooks/useReducedMotion";

type RevealProps = {
  children: ReactNode;
  /** Stagger delay in milliseconds. */
  delay?: number;
  /** Animation flavor. `up` (default) or `scale`. */
  variant?: "up" | "scale";
  /** IntersectionObserver threshold (0–1). */
  threshold?: number;
  /** Extra classes on the wrapper element. */
  className?: string;
  /** Extra inline styles merged after the reveal defaults. */
  style?: CSSProperties;
};

/**
 * Scroll-triggered reveal. Adds `.animate-reveal` once the wrapper enters
 * the viewport. Honors `prefers-reduced-motion` by skipping the animation
 * entirely (content renders immediately, no transform).
 */
export function Reveal({
  children,
  delay = 0,
  variant = "up",
  threshold = 0.15,
  className = "",
  style,
}: RevealProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            return;
          }
        }
      },
      { threshold, rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, threshold]);

  const animationClass =
    visible && !reduced
      ? variant === "scale"
        ? "animate-reveal-scale"
        : "animate-reveal"
      : "";

  return (
    <div
      ref={ref}
      className={`${className} ${animationClass}`.trim()}
      style={{
        ...(visible || reduced ? undefined : { opacity: 0 }),
        animationDelay: visible && !reduced ? `${delay}ms` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}