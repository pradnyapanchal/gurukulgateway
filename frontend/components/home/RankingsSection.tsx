"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { rankSchools } from "@/lib/ranking";
import { useHomeSchools } from "./useHomeSchools";
import { useCity } from "./CityContext";
import SchoolCard from "./SchoolCard";
import SectionHeading from "./SectionHeading";
import TypeFilterBar from "./TypeFilterBar";
import type { SchoolTypeFilter } from "./types";

const PAGE_SIZE = 3;

export default function RankingsSection() {
  const pool = useHomeSchools();
  const { city } = useCity();
  const [type, setType] = useState<SchoolTypeFilter>("Boarding School");
  const [start, setStart] = useState(0);

  const { ranked, title } = useMemo(() => {
    if (city) {
      const cityFiltered = pool.filter(
        (s) => s.place.toLowerCase().includes(city.toLowerCase()) && s.type === type
      );
      if (cityFiltered.length >= 2) {
        return {
          ranked: rankSchools(cityFiltered),
          title: `Transparent School Rankings · ${city}`,
        };
      }
      return {
        ranked: rankSchools(pool.filter((s) => s.type === type)),
        title: `Transparent School Rankings (All India)`,
      };
    }
    return {
      ranked: rankSchools(pool.filter((s) => s.type === type)),
      title: "Transparent School Rankings",
    };
  }, [pool, city, type]);

  const maxStart = Math.max(0, ranked.length - PAGE_SIZE);
  const first = Math.min(start, maxStart);
  const visible = ranked.slice(first, first + PAGE_SIZE);

  const changeType = (next: SchoolTypeFilter) => {
    setType(next);
    setStart(0);
  };

  return (
    <section id="rankings" className="bg-[#10275c] py-14 text-white md:py-20 w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        <SectionHeading
          eyebrow={city ? `Rankings in ${city}` : "Rankings"}
          title={title}
          eyebrowClass="text-[#4d84ff]"
          titleClass="text-white"
        />

        <div className="mt-3 sm:mt-6 flex flex-col items-start justify-between gap-3 sm:gap-6 md:flex-row md:items-center">
          <p className="max-w-[760px] text-body text-white/85 text-[0.8rem] sm:text-[0.95rem]">
            Compare schools using verified data on academics, pastoral care,
            affordability, facilities, admissions, and verified parent feedback.
          </p>
          <div className="flex items-center gap-2">
            <Link
              href="/top-schools"
              className="btn-shine inline-flex items-center rounded-xl bg-amber-400 px-3.5 py-1.5 sm:px-5 sm:py-2.5 text-[0.74rem] sm:text-[0.8rem] font-bold text-[#0e1f4d] shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-amber-300"
            >
              ★ Top 20 Curated Lists →
            </Link>
            <div className="flex items-center gap-1.5 ml-1">
              {([-1, 1] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  aria-label={dir === -1 ? "Previous ranks" : "Next ranks"}
                  onClick={() =>
                    setStart(Math.min(maxStart, Math.max(0, first + dir)))
                  }
                  className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-white/80 text-xs sm:text-sm font-bold text-white transition duration-200 hover:bg-white hover:text-[#0e1f4d] active:scale-90 cursor-pointer"
                >
                  {dir === -1 ? "←" : "→"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <TypeFilterBar
          className="mt-3 sm:mt-5"
          tone="dark"
          label="Rankings school type"
          value={type}
          onChange={changeType}
        />

        {visible.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {visible.map((s, i) => (
              <SchoolCard key={s.id} school={{ ...s, badge: `#${first + i + 1}` }} />
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl bg-white/10 p-8 text-[0.84rem] text-white/80">
            No ranked schools for this school type yet.
          </p>
        )}

        <div className="mt-10 flex flex-col items-center gap-4">
          <p className="text-[0.78rem] text-white/80" aria-live="polite">
            Showing <b className="text-white">{visible.length}</b> of{" "}
            <b className="text-white">{ranked.length}</b> verified school
            profiles
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/top-schools"
              className="btn-shine rounded-xl bg-amber-400 px-6 py-3 text-[0.84rem] font-bold text-[#0e1f4d] shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-amber-300"
            >
              Explore Top 10 &amp; Top 20 Rankings →
            </Link>
          </div>
        </div>

        <p className="mt-6 text-[0.78rem] text-white/80 text-center">
          Ranked transparently by profile completeness score, verified rating, pass percentage, and popularity.
        </p>
      </div>
    </section>
  );
}
