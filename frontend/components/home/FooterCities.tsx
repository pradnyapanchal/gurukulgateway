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
        <div className="flex items-center gap-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/5">
            <TabBadge color={active.color} size={34} />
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
          className="flex w-full items-center overflow-x-auto rounded-full border border-white/15 bg-white/5 p-1 [scrollbar-width:none] sm:w-auto sm:p-[5px]"
        >
          {CITY_TABS.map((t, i) => {
            const selected = t.key === tab;
            return (
              <div key={t.key} className="flex items-center">
                {i > 0 && !selected && CITY_TABS[i - 1]?.key !== tab && (
                  <span className="h-6 w-px bg-white/15" />
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(t.key)}
                  className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-[0.82rem] font-semibold transition duration-200 active:scale-95 sm:gap-3 sm:px-3.5 sm:text-[0.9rem] min-h-[40px] ${selected ? "bg-[#2f63e8] shadow-lg shadow-blue-600/30" : "hover:bg-white/10"}`}
                >
                  <TabBadge color={t.color} />
                  {t.label}
                </button>
              </div>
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
