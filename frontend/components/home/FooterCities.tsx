"use client";

import { useState } from "react";
import {
  CITY_TABS,
  MORE_CITIES,
  POPULAR_CITIES,
  type CityTabKey,
} from "./data";
import { SchoolGlyph } from "./FooterIcons";
import FooterChips from "./FooterChips";

export function TabBadge({
  color,
  size = 35,
}: Readonly<{ color: string; size?: number }>) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full border-2 border-white/90"
      style={{ width: size, height: size, background: color }}
    >
      <SchoolGlyph className="h-[55%] w-[55%]" />
    </span>
  );
}

/** Tab key -> school type, so a chip under "Boarding Schools" opens boarding schools in that city. */
const TAB_TYPE: Record<CityTabKey, string> = {
  day: "Day School",
  play: "Play School",
  boarding: "Boarding School",
};

export default function FooterCities() {
  const [tab, setTab] = useState<CityTabKey>("day");
  const active = CITY_TABS.find((t) => t.key === tab) ?? CITY_TABS[0];

  return (
    <div className="border-t border-white/10 pt-7">
      <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4 sm:gap-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/5">
            <TabBadge color={active.color} size={32} />
          </span>
          <div>
            <h3 className="text-h4 font-bold leading-tight tracking-tight">
              {active.heading}
            </h3>
            <p className="mt-1 text-[0.84rem] text-white/80">{active.sub}</p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="School type"
          className="grid grid-cols-3 sm:flex w-full sm:w-auto items-center gap-1 sm:gap-2 rounded-2xl sm:rounded-full border border-white/15 bg-white/5 p-1 sm:p-[5px]"
        >
          {CITY_TABS.map((t) => {
            const selected = t.key === tab;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(t.key)}
                className={`flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-full px-2 sm:px-3.5 py-2 text-[0.7rem] sm:text-[0.88rem] font-semibold transition duration-200 active:scale-95 min-h-[40px] whitespace-nowrap ${
                  selected
                    ? "bg-[#2f63e8] text-white shadow-md shadow-blue-600/30"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="hidden xs:inline-flex sm:inline-flex shrink-0">
                  <TabBadge color={t.color} size={24} />
                </span>
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <FooterChips
        items={POPULAR_CITIES}
        more={MORE_CITIES}
        noun="cities"
        type={TAB_TYPE[tab]}
      />
    </div>
  );
}
