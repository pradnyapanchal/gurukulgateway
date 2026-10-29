"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

type Props = ComponentProps<typeof Link> & { animate?: boolean };

/**
 * animate = true  (Next, 1, 2, 3…): normal navigation, scrolls to top, cards fade in.
 * animate = false (Prev): stays where it is, no fade.
 */
export default function PaginationLink({
  animate = true,
  onClick,
  ...props
}: Props) {
  return (
    <Link
      {...props}
      scroll={animate}
      onClick={(e) => {
        onClick?.(e);
        const root = document.documentElement;
        if (animate) {
          delete root.dataset.noAnim;
        } else {
          root.dataset.noAnim = "1";
          window.setTimeout(() => delete root.dataset.noAnim, 1000);
        }
      }}
    />
  );
}
