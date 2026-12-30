"use client";

import { useId, useState } from "react";
import { buildScopedUrl, scopeFromSearchLabel } from "@/lib/scope";
import { ThinArrow } from "./FooterIcons";
import FooterLink from "./FooterLink";

const CHIP =
  "group inline-flex items-center gap-2 sm:gap-2.5 rounded-full border border-white/20 px-3 sm:px-4 py-1.5 sm:py-2 text-[0.74rem] sm:text-[0.84rem] font-semibold transition duration-200 hover:-translate-y-0.5 hover:border-gold hover:text-gold active:scale-95";

interface FooterChipsProps {
  items: readonly string[];
  /** Extra chips revealed by the "View all" button. */
  more: readonly string[];
  /** Plural noun used in the button and the count, e.g. "cities". */
  noun: string;
  /** School type of the active tab ("Day School", ...). Added to city chips so "Boarding" + Pune opens boarding schools in Pune. */
  type?: string;
}

const chipHref = (noun: string, label: string, type?: string): string => {
  if (noun === "cities")
    return buildScopedUrl({ city: label, ...(type ? { type } : {}) });
  const scope = noun === "searches" ? scopeFromSearchLabel(label) : null;
  return scope ? buildScopedUrl(scope) : "/explore-schools";
};

/** A row of rounded link chips with a "View all" button that expands to show more. */
export default function FooterChips({
  items,
  more,
  noun,
  type,
}: Readonly<FooterChipsProps>) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const mobileCutoff = 6;
  const totalCount = items.length + more.length;

  return (
    <>
      <ul className="mt-4 sm:mt-6 flex flex-wrap gap-2 sm:gap-2.5">
        {items.map((label, idx) => (
          <li
            key={label}
            className={!open && idx >= mobileCutoff ? "hidden sm:inline-flex" : "inline-flex"}
          >
            <FooterLink href={chipHref(noun, label, type)} className={CHIP}>
              <span>{label}</span>
              <ThinArrow className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </FooterLink>
          </li>
        ))}
      </ul>

      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <ul
          className="flex min-h-0 flex-wrap gap-2 sm:gap-2.5 overflow-hidden pt-2 sm:pt-3"
          inert={!open}
        >
          {more.map((label) => (
            <li key={label} className="inline-flex">
              <FooterLink href={chipHref(noun, label, type)} className={CHIP}>
                <span>{label}</span>
                <ThinArrow className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              </FooterLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <p className="text-[0.74rem] sm:text-[0.8rem] text-white/60" aria-live="polite">
          Showing{" "}
          <b className="text-white/90 sm:hidden">
            {open ? totalCount : Math.min(mobileCutoff, items.length)}
          </b>
          <b className="text-white/90 hidden sm:inline">
            {open ? totalCount : items.length}
          </b>{" "}
          of <b className="text-white/90">{totalCount}</b> {noun}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center justify-center gap-2 rounded-full border border-gold/70 px-4 py-2 sm:px-5 sm:py-2.5 text-[0.74rem] sm:text-[0.84rem] font-semibold text-gold transition duration-200 hover:-translate-y-0.5 hover:bg-gold hover:text-[#0e1a3d] active:scale-95 w-full sm:w-auto min-h-[38px] sm:min-h-[42px] cursor-pointer"
        >
          {open ? `Show fewer ${noun}` : `View all ${noun} (${totalCount} options)`}
          <ThinArrow
            className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform duration-300 ${open ? "-rotate-90" : "rotate-90"}`}
          />
        </button>
      </div>
    </>
  );
}
