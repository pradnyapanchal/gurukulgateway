"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type Variant = "up" | "left" | "right" | "zoom" | "fade";

interface RevealProps {
  children: ReactNode;
  variant?: Variant;
  /** Stagger delay in ms. */
  delay?: number;
  className?: string;
  /** Element to render. Use 'li' inside lists so the HTML stays valid. */
  as?: "div" | "li" | "article" | "aside" | "section";
}

/** Fades content in once, the first time it scrolls into view. Content is visible in the server HTML; see `.reveal-pending` in globals.css. */
export default function Reveal({
  children,
  variant = "fade",
  delay = 0,
  className = "",
  as = "div",
}: Readonly<RevealProps>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return undefined;
    // Already on screen (or above it): leave it visible. Hiding it would blank the first screen until JavaScript has loaded.
    // Mark it shown so the bars and icons inside it (.grow-x, .pop-in) still animate in.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) {
      el.classList.add("is-shown");
      return undefined;
    }
    // Below the fold: hide it now (it is off screen, so nothing flashes) and fade it in when it scrolls into view.
    el.classList.add("reveal-pending");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add("is-shown");
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: "0px 0px -4% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;
  // All allowed tags behave like a div here; the cast keeps the ref typing simple.
  const Tag = as as "div";
  return (
    <Tag
      ref={ref}
      data-v={variant}
      style={style}
      className={`reveal ${className}`}
    >
      {children}
    </Tag>
  );
}
