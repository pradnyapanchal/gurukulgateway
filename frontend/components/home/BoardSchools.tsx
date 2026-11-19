"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { TYPE_FILTERS } from "./data";
import { boardCounts } from "./live";
import { useHomeSchools } from "./useHomeSchools";
import SectionHeading from "./SectionHeading";
import SchoolCard from "./SchoolCard";
import type { TypeFilter } from "./types";

const HOME_LIMIT = 3;

// Always returns a defined, string key, even when id is missing.
const keyOf = (
  s: { id?: number | string | null; name: string },
  i: number,
): string =>
  s.id !== undefined && s.id !== null && s.id !== "" ?
    String(s.id)
  : `${s.name}-${i}`;

export default function BoardSchools() {
  const listed = useSchools();
  const SCHOOLS = useHomeSchools();
  const TOTAL_SCHOOLS = listed.length;

  const availableTypes = useMemo(
    () => TYPE_FILTERS.filter((t) => listed.some((s) => s.type === t)),
    [listed],
  );

  const [type, setType] = useState<TypeFilter>("Boarding School");
  const activeType = availableTypes.includes(type)
    ? type
    : (availableTypes[0] ?? "Boarding School");

  const BOARDS = useMemo(
    () =>
      boardCounts(listed.filter((s) => s.type === activeType)).filter(
        (b) => b.count > 0,
      ),
    [listed, activeType],
  );

  const [board, setBoard] = useState<string | null>(null);
  const effectiveBoard =
    board && BOARDS.some((b) => b.name === board) ? board : (BOARDS[0]?.name ?? null);

  const visible = SCHOOLS.filter(
    (s) =>
      s.type === activeType &&
      (effectiveBoard === null || s.board.split(", ").includes(effectiveBoard)),
  );
  const shown = visible.slice(0, HOME_LIMIT);

  if (TOTAL_SCHOOLS === 0 || BOARDS.length === 0) {
    return null;
  }

  return (
    <section id="boards" className="bg-[#f6f8fc] py-14 md:py-20">
      <div className="container-x">
        <SectionHeading eyebrow="Curriculum" title="Find schools by board" />
        <p className="mt-6 text-[0.9375rem] text-slate-500">
          Filter schools by the curriculum that fits your child.
        </p>

        {availableTypes.length > 1 && (
          <div
            className="mt-2 flex flex-wrap items-center gap-3"
            role="group"
            aria-label="School type"
          >
            <span className="mr-1 text-[0.8rem] font-semibold text-[#0e1f4d]">
              School type
            </span>
            {availableTypes.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={activeType === t}
                onClick={() => {
                  setType(t);
                  setBoard(null);
                }}
                className="pill px-5 py-2 text-[0.8rem] font-semibold"
              >
                {t}
              </button>
            ))}
          </div>
        )}

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-6">
          {BOARDS.map((b, i) => {
            const isSelected = effectiveBoard === b.name;
            return (
              <button
                key={b.name || `board-${i}`}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setBoard(b.name)}
                className={`w-full rounded-[18px] bg-white px-4 py-4 text-left shadow-[0_6px_24px_rgba(14,34,80,.08)] ring-2 transition duration-200 hover:shadow-[0_12px_28px_rgba(14,34,80,.12)] ${
                  isSelected ? "ring-brand" : "ring-transparent"
                }`}
              >
                <p className="text-h4 font-bold tracking-tight text-[#0e1f4d]">
                  {b.name}
                </p>
                <p className="mt-2 text-[0.8rem] text-slate-500">
                  {b.count} schools
                </p>
              </button>
            );
          })}
        </div>

        <h3 className="mt-10 text-h4 font-bold text-[#0e1f4d]">
          {effectiveBoard ? `${effectiveBoard} ${activeType}s` : "Schools"}{" "}
          <span className="text-[0.84rem] font-medium text-slate-500">
            ({visible.length})
          </span>
        </h3>

        {shown.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {shown.map((s, i) => (
              <SchoolCard key={keyOf(s, i)} school={s} />
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-col items-center gap-3">
          <p className="text-[0.78rem] text-slate-500" aria-live="polite">
            Showing <b className="text-[#0e1f4d]">{shown.length}</b> of{" "}
            <b className="text-[#0e1f4d]">{visible.length}</b> matching schools
          </p>
          {visible.length > shown.length && (
            <Link
              href={`/explore-schools?type=${encodeURIComponent(activeType)}${effectiveBoard ? `&board=${encodeURIComponent(effectiveBoard)}` : ''}`}
              className="btn-shine rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-2.5 text-[0.84rem] font-bold text-[#0e1f4d] transition duration-200 hover:bg-[#0e1f4d] hover:text-white"
            >
              Explore all {visible.length} {effectiveBoard || activeType} schools →
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
