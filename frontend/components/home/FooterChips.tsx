"use client";

import { useId, useState } from "react";
import { buildScopedUrl, scopeFromSearchLabel } from "@/lib/scope";
import { ThinArrow } from "./FooterIcons";
import FooterLink from "./FooterLink";

const CHIP =
  "group flex max-w-full items-center justify-between sm:justify-start gap-2 sm:gap-3 rounded-full border border-white/20 px-3.5 sm:px-[1.125rem] py-2 sm:py-2.5 text-[0.8rem] sm:text-[0.9rem] font-semibold transition duration-200 hover:-translate-y-0.5 hover:border-gold hover:text-gold active:scale-95";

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
  const shown = open ? items.length + more.length : items.length;

  return (
    <>
      <ul className="mt-4 sm:mt-6 flex flex-wrap gap-2 sm:gap-3">
        {items.map((label) => (
          <li key={label} className="max-w-full">
            <FooterLink href={chipHref(noun, label, type)} className={CHIP}>
              <span className="truncate">{label}</span>
              <ThinArrow className="shrink-0" />
            </FooterLink>
          </li>
        ))}
      </ul>

      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <ul
          className="flex min-h-0 flex-wrap gap-2 sm:gap-3 overflow-hidden pt-2.5 sm:pt-3"
          inert={!open}
        >
          {more.map((label) => (
            <li key={label} className="max-w-full">
              <FooterLink href={chipHref(noun, label, type)} className={CHIP}>
                <span className="truncate">{label}</span>
                <ThinArrow className="shrink-0" />
              </FooterLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <p className="text-[0.78rem] sm:text-[0.8rem] text-white/60" aria-live="polite">
          Showing <b className="text-white/90">{shown}</b> of{" "}
          <b className="text-white/90">{items.length + more.length}</b> {noun}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center justify-center gap-2.5 rounded-full border border-gold/70 px-4 sm:px-5 py-2 sm:py-2.5 text-[0.82rem] sm:text-[0.9rem] font-semibold text-gold transition duration-200 hover:-translate-y-0.5 hover:bg-gold hover:text-[#0e1a3d] active:scale-95 w-full sm:w-auto min-h-[40px] sm:min-h-[42px]"
        >
          {open ? `Show fewer ${noun}` : `View all ${noun}`}
          <ThinArrow
            className={`h-[14px] w-[14px] sm:h-[15px] sm:w-[15px] shrink-0 transition-transform duration-300 ${open ? "-rotate-90" : ""}`}
          />
        </button>
      </div>
    </>
  );
}
