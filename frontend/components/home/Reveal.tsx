"use client";

import type { ReactNode } from "react";

type Variant = "up" | "left" | "right" | "zoom" | "fade";

interface RevealProps {
  children: ReactNode;
  variant?: Variant;
  /** Deprecated: kept for prop compatibility. */
  delay?: number;
  className?: string;
  /** Element to render. Use 'li' inside lists so the HTML stays valid. */
  as?: "div" | "li" | "article" | "aside" | "section";
}

/** Renders section content immediately without scroll-blocking or bottom-to-top animations. */
export default function Reveal({
  children,
  className = "",
  as = "div",
}: Readonly<RevealProps>) {
  const Tag = as as "div";
  return (
    <Tag className={className ? `reveal is-shown ${className}` : "reveal is-shown"}>
      {children}
    </Tag>
  );
}
