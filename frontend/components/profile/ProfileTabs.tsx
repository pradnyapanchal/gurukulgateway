"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useActiveSection } from "@/hooks/useActiveSection";
import { WRAP } from "./ui";

interface ProfileTabsProps {
  hasAlumni?: boolean;
  hasResults?: boolean;
}

/** Real height of everything that sticks to the top: site header + this tab bar. */
function stickyOffset(bar: HTMLElement | null): number {
  const header =
    Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--header-h"),
    ) || 68;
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

/** Sticks under the site header. Clean tabs with no # in URL and dynamic alumni/results. */
export default function ProfileTabs({
  hasAlumni = false,
  hasResults = false,
}: Readonly<ProfileTabsProps>) {
  // Build active tab list based on available data
  const tabs: [string, string][] = [
    ["overview", "Overview"],
    ["admissions", "Admissions"],
    ["fee-structure", "Fee Structure"],
    ["facilities", "Facilities"],
    ["photos", "Photos"],
    ["reviews", "Reviews"],
  ];

  if (hasAlumni && hasResults) {
    tabs.push(["alumni", "Alumni & Results"]);
  } else if (hasAlumni) {
    tabs.push(["alumni", "Alumni"]);
  } else if (hasResults) {
    tabs.push(["results", "Results"]);
  }

  tabs.push(["faqs", "FAQs"]);

  const spyIds: string[] = [
    "overview",
    "admissions",
    "fee-structure",
    "facilities",
    "photos",
    "reviews",
    ...(hasAlumni ? ["alumni"] : []),
    ...(hasResults ? ["results"] : []),
    "faqs",
  ];

  const seen = useActiveSection(spyIds) ?? "overview";
  const [clicked, setClicked] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const settle = useRef<number | undefined>(undefined);

  // If both exist, seeing "results" highlights "alumni" (Alumni & Results tab)
  const spy = seen === "results" && hasAlumni ? "alumni" : seen;
  const active = clicked ?? spy;

  const scrollToSection = useCallback((id: string, smooth: boolean) => {
    const top = targetTop(id, bar.current);
    if (top === null) return false;
    window.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      setClicked(null);
    }, smooth ? 700 : 100);
    return true;
  }, []);

  const onTabClick = (id: string) => {
    if (!document.getElementById(id)) return;
    setClicked(id);
    scrollToSection(
      id,
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    // Never append '#' to the URL - keep the address bar clean without any # hashes
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  // If a user arrives with a hash like #photos or #alumni, scroll once and strip the '#' cleanly
  useEffect(() => {
    let timer: number | undefined;
    const rawHash = window.location.hash.slice(1);
    if (rawHash && rawHash !== 'top') {
      const run = () => {
        const scrolled = scrollToSection(rawHash, false);
        if (!scrolled) {
          requestAnimationFrame(() => scrollToSection(rawHash, false));
        }
      };
      run();
      timer = window.setTimeout(run, 150);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [scrollToSection]);

  useEffect(() => () => window.clearTimeout(settle.current), []);

  // Keep the active tab visible inside the horizontally scrollable bar on phones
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
      className="sticky top-[var(--header-h,4.25rem)] z-30 border-b border-slate-200 bg-white/95 backdrop-blur transition-all duration-200"
    >
      <div className={WRAP}>
        <nav
          ref={nav}
          aria-label="Profile sections"
          className="relative -mx-1 flex items-center gap-[clamp(1.25rem,2.4vw,2.5rem)] overflow-x-auto [scrollbar-width:none]"
        >
          {tabs.map(([id, label]) => {
            const on = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabClick(id)}
                aria-current={on ? "location" : undefined}
                className={`relative shrink-0 cursor-pointer px-1 py-[1.05rem] text-[0.949rem] transition-colors after:absolute after:inset-x-0 after:-bottom-[1px] after:h-[3px] after:rounded-full after:bg-[#3441d6] after:transition-transform after:duration-300 ${
                  on ?
                    "font-semibold text-[#3441d6] after:scale-x-100"
                  : "font-medium text-slate-500 after:scale-x-0 hover:text-[#3441d6] hover:after:scale-x-100"
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
