// 'use client'

// import { useActiveSection } from '@/hooks/useActiveSection'
// import { WRAP } from './ui'

// export const TABS = [
//   ['overview', 'Overview'], ['admissions', 'Admissions'], ['fee-structure', 'Fee Structure'], ['facilities', 'Facilities'],
//   ['photos', 'Photos'], ['reviews', 'Reviews'], ['alumni', 'Alumni & Results'], ['faqs', 'FAQs'],
// ] as const

// /** Sections in the order they appear on the page (the tab order differs: Alumni sits before Photos). */
// const IDS: readonly string[] = ['overview', 'admissions', 'fee-structure', 'facilities', 'alumni', 'photos', 'reviews', 'results', 'faqs']

// /** Sticks under the site header. The tab for the section on screen is highlighted. */
// export default function ProfileTabs() {
//   const seen = useActiveSection(IDS) ?? 'overview'
//   // The results block (results, address, related schools) belongs to the Alumni & Results tab.
//   const active = seen === 'results' ? 'alumni' : seen
//   return (
//     <div className="animate-rise sticky top-[var(--header-h,5.5rem)] z-30 border-b border-slate-200 bg-white/95 backdrop-blur [animation-delay:350ms]">
//       <nav aria-label="Profile sections" className={`${WRAP} flex gap-[clamp(1.25rem,2.4vw,2.5rem)] overflow-x-auto [scrollbar-width:none]`}>
//         {TABS.map(([id, label]) => {
//           const on = active === id
//           return (
//             <a
//               key={id}
//               href={`#${id}`}
//               aria-current={on ? 'location' : undefined}
//               className={`relative shrink-0 px-1 py-[1.05rem] text-[0.949rem] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-[#3441d6] after:transition-transform after:duration-300 ${
//                 on ? 'font-semibold text-[#3441d6] after:scale-x-100' : 'font-medium text-slate-500 after:scale-x-0 hover:text-[#3441d6] hover:after:scale-x-100'
//               }`}
//             >
//               {label}
//             </a>
//           )
//         })}
//       </nav>
//     </div>
//   )
// }

"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { useActiveSection } from "@/hooks/useActiveSection";
import { WRAP } from "./ui";

export const TABS = [
  ["overview", "Overview"],
  ["admissions", "Admissions"],
  ["fee-structure", "Fee Structure"],
  ["facilities", "Facilities"],
  ["photos", "Photos"],
  ["reviews", "Reviews"],
  ["alumni", "Alumni & Results"],
  ["faqs", "FAQs"],
] as const;

/** Sections in the order they appear on the page (the tab order differs: Alumni sits before Photos). */
const IDS: readonly string[] = [
  "overview",
  "admissions",
  "fee-structure",
  "facilities",
  "photos",
  "reviews",
  "alumni",
  "results",
  "faqs",
];

/** Real height of everything that sticks to the top: site header + this tab bar (they differ on phones and while the header re-measures). */
function stickyOffset(bar: HTMLElement | null): number {
  const header =
    Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--header-h"),
    ) || 0;
  return header + (bar?.offsetHeight ?? 0) + 8;
}

function targetTop(id: string, bar: HTMLElement | null): number | null {
  const el = document.getElementById(id);
  return el ?
      Math.max(
        0,
        el.getBoundingClientRect().top + window.scrollY - stickyOffset(bar),
      )
    : null;
}

/** Sticks under the site header. The tab for the section on screen is highlighted. */
export default function ProfileTabs() {
  const seen = useActiveSection(IDS) ?? "overview";
  const [clicked, setClicked] = useState<string | null>(null); // highlight at once; scroll-spy takes over when scrolling ends
  const bar = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const settle = useRef<number | undefined>(undefined);
  // The results block (results, address, related schools) belongs to the Alumni & Results tab.
  const spy = seen === "results" ? "alumni" : seen;
  const active = clicked ?? spy;

  const scrollToSection = useCallback((id: string, smooth: boolean) => {
    const top = targetTop(id, bar.current);
    if (top === null) return false;
    window.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
    // Images and animated blocks above the target keep changing the layout; re-measure and correct once the scroll has settled.
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(
      () => {
        const fixed = targetTop(id, bar.current);
        if (fixed !== null && Math.abs(fixed - window.scrollY) > 4)
          window.scrollTo({ top: fixed, behavior: "auto" });
        setClicked(null);
      },
      smooth ? 750 : 150,
    );
    return true;
  }, []);

  const onClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
      return; // let "open in new tab" work
    if (!document.getElementById(id)) return; // no such section: fall back to the plain #hash behaviour
    event.preventDefault();
    setClicked(id);
    scrollToSection(
      id,
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    history.replaceState(null, "", `#${id}`);
  };

  // Deep link (/schools/<slug>#photos): scroll once the page has laid out.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return undefined;
    const t = window.setTimeout(() => scrollToSection(id, false), 250);
    return () => window.clearTimeout(t);
  }, [scrollToSection]);

  useEffect(() => () => window.clearTimeout(settle.current), []);

  // Keep the active tab visible inside the horizontally scrollable bar on phones (never moves the page vertically).
  useEffect(() => {
    const strip = nav.current;
    const tab = strip?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!strip || !tab) return;
    strip.scrollTo({
      left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [active]);

  return (
    <div
      ref={bar}
      className="animate-rise sticky top-[var(--header-h,5.5rem)] z-30 border-b border-slate-200 bg-white/95 backdrop-blur [animation-delay:350ms]"
    >
      <nav
        ref={nav}
        aria-label="Profile sections"
        className={`${WRAP} relative flex gap-[clamp(1.25rem,2.4vw,2.5rem)] overflow-x-auto [scrollbar-width:none]`}
      >
        {TABS.map(([id, label]) => {
          const on = active === id;
          return (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => onClick(e, id)}
              aria-current={on ? "location" : undefined}
              className={`relative shrink-0 px-1 py-[1.05rem] text-[0.949rem] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-[#3441d6] after:transition-transform after:duration-300 ${
                on ?
                  "font-semibold text-[#3441d6] after:scale-x-100"
                : "font-medium text-slate-500 after:scale-x-0 hover:text-[#3441d6] hover:after:scale-x-100"
              }`}
            >
              {label}
            </a>
          );
        })}
      </nav>
    </div>
  );
}





