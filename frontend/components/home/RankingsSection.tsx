"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { rankSchools } from "@/lib/ranking";
import { useHomeSchools } from "./useHomeSchools";
import { useCity } from "./CityContext";
import Reveal from "./Reveal";
import SchoolCard from "./SchoolCard";
import SectionHeading from "./SectionHeading";
import TypeFilterBar from "./TypeFilterBar";
import type { SchoolTypeFilter } from "./types";

const PAGE_SIZE = 3;

export default function RankingsSection() {
  const pool = useHomeSchools();
  const total = pool.length;
  const { city } = useCity();
  const [type, setType] = useState<SchoolTypeFilter>("Boarding School");
  const [start, setStart] = useState(0);

  const { ranked, title, viewAllHref } = useMemo(() => {
    if (city) {
      const cityFiltered = pool.filter(
        (s) => s.place.toLowerCase().includes(city.toLowerCase()) && s.type === type
      );
      if (cityFiltered.length >= 2) {
        return {
          ranked: rankSchools(cityFiltered),
          title: `Transparent School Rankings · ${city}`,
          viewAllHref: `/browse/rankings?city=${encodeURIComponent(city)}&type=${encodeURIComponent(type)}`,
        };
      }
      return {
        ranked: rankSchools(pool.filter((s) => s.type === type)),
        title: `Transparent School Rankings (All India)`,
        viewAllHref: `/browse/rankings?type=${encodeURIComponent(type)}`,
      };
    }
    return {
      ranked: rankSchools(pool.filter((s) => s.type === type)),
      title: "Transparent School Rankings",
      viewAllHref: `/browse/rankings?type=${encodeURIComponent(type)}`,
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
    <section id="rankings" className="bg-[#10275c] py-14 text-white md:py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow={city ? `Rankings in ${city}` : "Rankings"}
          title={title}
          eyebrowClass="text-[#4d84ff]"
          titleClass="text-white"
        />

        <div className="mt-6 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <p className="max-w-[760px] text-lead text-white/85">
            Compare schools using useful information about academics,
            affordability, facilities, admissions, and location.
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href={viewAllHref}
              className="btn-shine btn-shine-light rounded-xl border-2 border-white px-5 py-2.5 text-[0.8rem] font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[#0e1f4d]"
            >
              View All Rankings →
            </Link>
            {([-1, 1] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                aria-label={dir === -1 ? "Previous ranks" : "Next ranks"}
                onClick={() =>
                  setStart(Math.min(maxStart, Math.max(0, first + dir)))
                }
                className="grid h-11 w-11 place-items-center rounded-full border-2 border-white text-h4 text-white transition duration-200 hover:bg-white hover:text-[#0e1f4d] active:scale-90"
              >
                {dir === -1 ? "←" : "→"}
              </button>
            ))}
          </div>
        </div>

        <TypeFilterBar
          className="mt-6"
          tone="dark"
          label="Rankings school type"
          value={type}
          onChange={changeType}
        />

        {visible.length > 0 ?
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {visible.map((s, i) => (
              <Reveal key={s.id} delay={i * 110}>
                <SchoolCard school={{ ...s, badge: `#${first + i + 1}` }} />
              </Reveal>
            ))}
          </div>
        : <p className="mt-6 rounded-2xl bg-white/10 p-8 text-[0.84rem] text-white/80">
            No ranked schools for this school type yet.
          </p>
        }

        <div className="mt-10 flex flex-col items-center gap-4">
          <p className="text-[0.78rem] text-white/80" aria-live="polite">
            Showing <b className="text-white">{visible.length}</b> of{" "}
            <b className="text-white">{ranked.length}</b> verified school
            profiles
          </p>
          <Link
            href={viewAllHref}
            className="btn-shine btn-shine-light rounded-xl border-2 border-white px-6 py-3 text-[0.84rem] font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[#0e1f4d]"
          >
            View all {total} profiles in listing & filters →
          </Link>
        </div>

        <p className="mt-6 text-[0.78rem] text-white/80">
          Ranked by profile completeness score, then rating and popularity,
          within the selection.
        </p>
      </div>
    </section>
  );
}
