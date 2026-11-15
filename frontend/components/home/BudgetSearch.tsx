"use client";

import { keyOf } from "./keys";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { categoryCounts, feeBandCounts, genderCounts } from "./live";
import { useHomeSchools } from "./useHomeSchools";
import Reveal from "./Reveal";
import SchoolCard from "./SchoolCard";
import SectionHeading from "./SectionHeading";
import TypeFilterBar from "./TypeFilterBar";
import type {
  Category,
  CountOption,
  FeeBand,
  Gender,
  SchoolTypeFilter,
} from "./types";

interface ChipGroupProps<T extends string> {
  title: string;
  options: readonly CountOption<T>[];
  value: T | null;
  onChange: (next: T | null) => void;
}

function ChipGroup<T extends string>({
  title,
  options,
  value,
  onChange,
}: Readonly<ChipGroupProps<T>>) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4.5 sm:p-5 shadow-[0_4px_16px_rgba(14,34,80,.04)] transition-all duration-300 hover:shadow-[0_12px_28px_rgba(14,34,80,.08)]">
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h3 className="text-[0.92rem] font-bold tracking-tight text-[#0e1f4d]">
            {title}
          </h3>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="text-[0.72rem] font-semibold text-[#3441d6] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div
          className="mt-3 flex flex-wrap gap-2"
          role="group"
          aria-label={title}
        >
          {options.map((o) => {
            const selected = value === o.label;
            return (
              <button
                key={o.label}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(selected ? null : o.label)}
                className={`rounded-lg border px-3 py-1.5 text-[0.78rem] transition-all duration-200 active:scale-95 cursor-pointer ${
                  selected ?
                    "border-[#3441d6] bg-[#eef0ff] font-semibold text-[#3441d6] shadow-xs"
                  : "border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6] hover:text-[#3441d6]"
                }`}
              >
                {o.label}{" "}
                <span
                  className={`ml-1 text-[0.68rem] tabular-nums ${
                    selected ? "text-[#3441d6]/70" : "text-slate-400"
                  }`}
                >
                  {o.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function BudgetSearch() {
  const listed = useSchools();
  const SCHOOLS = useHomeSchools();
  const TOTAL_SCHOOLS = listed.length;
  const FEE_BANDS = useMemo(() => feeBandCounts(listed), [listed]);
  const GENDERS = useMemo(() => genderCounts(listed), [listed]);
  const CATEGORIES = useMemo(() => categoryCounts(listed), [listed]);
  const [type, setType] = useState<SchoolTypeFilter>("Boarding School");
  const [fee, setFee] = useState<FeeBand | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [category, setCategory] = useState<Category | null>(null);

  const matches = SCHOOLS.filter(
    (s) =>
      s.type === type &&
      (fee === null || s.fee === fee) &&
      (gender === null || s.gender === gender) &&
      (category === null || (s.categories?.includes(category) ?? false)),
  );
  const shown = matches.slice(0, 3);
  const params = new URLSearchParams();
  params.set("type", type);
  if (fee) params.set("fee", fee);
  if (gender) params.set("gender", gender);
  if (category) params.set("category", category);
  const qs = params.toString();
  const isFiltered =
    fee !== null || gender !== null || category !== null;

  return (
    <section id="budget" className="bg-white py-12 md:py-16">
      <div className="container-x">
        <SectionHeading
          eyebrow="Refine"
          title="Search by budget, gender and category"
        />

        <TypeFilterBar
          className="mt-5"
          label="Budget search school type"
          value={type}
          onChange={setType}
        />

        <div className="mt-5 grid gap-4 md:grid-cols-3 lg:gap-5 items-stretch">
          <Reveal>
            <ChipGroup
              title="By yearly fees"
              options={FEE_BANDS}
              value={fee}
              onChange={setFee}
            />
          </Reveal>
          <Reveal delay={80}>
            <ChipGroup
              title="By gender"
              options={GENDERS}
              value={gender}
              onChange={setGender}
            />
          </Reveal>
          <Reveal delay={160}>
            <ChipGroup
              title="By category"
              options={CATEGORIES}
              value={category}
              onChange={setCategory}
            />
          </Reveal>
        </div>

        <p className="mt-3 text-[0.74rem] text-slate-400">
          * Note: Day and play school fees are converted to yearly (monthly × 12).
        </p>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-h4 font-bold text-[#0e1f4d]">
            Matching schools{" "}
            <span className="text-[0.84rem] font-medium text-slate-500">
              ({isFiltered ? matches.length : TOTAL_SCHOOLS})
            </span>
          </h3>
          <Link
            href={`/browse/budget${qs ? `?${qs}` : ""}`}
            className="inline-flex items-center gap-1.5 text-[0.84rem] font-semibold text-[#3441d6] hover:underline"
          >
            <span>Open in School Listing & Filters</span>
            <span>→</span>
          </Link>
        </div>

        {shown.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {shown.map((s, i) => (
              <Reveal key={keyOf(s, i)} delay={(i % 3) * 80}>
                <SchoolCard school={s} />
              </Reveal>
            ))}
          </div>
        ) : (
          <p
            className="mt-5 rounded-2xl bg-[#f6f8fc] p-8 text-[0.84rem] text-slate-500"
            aria-live="polite"
          >
            No schools match these filters yet. Try removing one.
          </p>
        )}

        {matches.length > 0 && (
          <div className="mt-8 flex flex-col items-center gap-4">
            <p className="text-[0.78rem] text-slate-500" aria-live="polite">
              Showing <b className="text-[#0e1f4d]">{shown.length}</b> of{" "}
              <b className="text-[#0e1f4d]">{matches.length}</b> schools
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/browse/budget${qs ? `?${qs}` : ""}`}
                className="btn-shine rounded-xl bg-[#3441d6] px-6 py-2.5 text-[0.84rem] font-semibold text-white shadow-md shadow-indigo-600/20 transition duration-200 hover:bg-[#2a35b8] active:scale-95"
              >
                See all {matches.length} matching schools in listing →
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
