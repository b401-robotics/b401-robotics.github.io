import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type LazyMountProps = {
  children: ReactNode;
  /** Height placeholder to prevent layout shift before mounting. */
  minHeight?: number | string;
  /** Trigger distance from the viewport (default: 400px below fold). */
  rootMargin?: string;
  /** Optional wrapper ID (for anchor links). */
  id?: string;
  /** Extra classes on the wrapper. */
  className?: string;
  /** Optional placeholder; if omitted, an empty min-height block is used. */
  placeholder?: ReactNode;
};

/**
 * Defers mounting its children until the wrapper is close to the viewport.
 * Use it to keep below-the-fold sections (and their media) off the initial
 * render path without a layout shift.
 */
export function LazyMount({
  children,
  minHeight = "50vh",
  rootMargin = "400px 0px",
  id,
  className = "",
  placeholder,
}: LazyMountProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setMounted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setMounted(true);
            observer.disconnect();
            return;
          }
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={ref}
      id={id}
      className={className}
      style={mounted ? undefined : { minHeight }}
    >
      {mounted ? children : placeholder ?? null}
    </div>
  );
}