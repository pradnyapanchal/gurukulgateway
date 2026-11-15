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

interface CompactChipGroupProps<T extends string> {
  title: string;
  icon?: string;
  options: readonly CountOption<T>[];
  value: T | null;
  onChange: (next: T | null) => void;
}

function CompactChipGroup<T extends string>({
  title,
  icon,
  options,
  value,
  onChange,
}: Readonly<CompactChipGroupProps<T>>) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-[0_2px_12px_rgba(14,34,80,.03)] transition-all duration-200 hover:border-slate-300 hover:shadow-[0_6px_20px_rgba(14,34,80,.06)]">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div className="flex items-center gap-1.5">
          {icon && <span className="text-sm" aria-hidden="true">{icon}</span>}
          <h3 className="text-[0.88rem] font-bold tracking-tight text-[#0e1f4d]">
            {title}
          </h3>
        </div>
        {value ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[0.72rem] font-semibold text-[#3441d6] hover:underline cursor-pointer"
          >
            Clear
          </button>
        ) : (
          <span className="text-[0.68rem] font-medium text-slate-400">
            {options.length} options
          </span>
        )}
      </div>

      <div
        className="mt-2.5 flex flex-wrap gap-1.5"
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.76rem] font-medium transition-all duration-150 cursor-pointer active:scale-95 ${
                selected ?
                  "border-[#3441d6] bg-[#eef0ff] font-semibold text-[#3441d6] shadow-xs"
                : "border-slate-200/90 bg-slate-50/50 text-[#0e1f4d] hover:border-slate-300 hover:bg-white"
              }`}
            >
              <span>{o.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[0.65rem] tabular-nums ${
                  selected ?
                    "bg-[#3441d6]/10 text-[#3441d6] font-semibold"
                  : "bg-slate-200/60 text-slate-500"
                }`}
              >
                {o.count}
              </span>
            </button>
          );
        })}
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
  const isFiltered = fee !== null || gender !== null || category !== null;

  return (
    <section id="budget" className="bg-[#fafbff] py-10 md:py-14 border-t border-slate-100">
      <div className="container-x">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <SectionHeading
            eyebrow="Refine by Attributes"
            title="Search by Budget, Gender and Category"
          />
          <Link
            href={`/browse/budget${qs ? `?${qs}` : ""}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200/70 px-3.5 py-1.5 text-[0.8rem] font-semibold text-[#3441d6] hover:bg-indigo-100/70 transition w-fit"
          >
            <span>Open in Scoped Listing & Filters</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* School Type Selector */}
        <TypeFilterBar
          className="mt-4"
          label="Budget search school type"
          value={type}
          onChange={setType}
        />

        {/* Compact, Space-Optimized Filter Cards */}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Reveal>
            <CompactChipGroup
              title="By yearly fees"
              icon="₹"
              options={FEE_BANDS}
              value={fee}
              onChange={setFee}
            />
          </Reveal>
          <Reveal delay={60}>
            <CompactChipGroup
              title="By gender"
              icon="👥"
              options={GENDERS}
              value={gender}
              onChange={setGender}
            />
          </Reveal>
          <Reveal delay={120}>
            <CompactChipGroup
              title="By category"
              icon="🏷️"
              options={CATEGORIES}
              value={category}
              onChange={setCategory}
            />
          </Reveal>
        </div>

        <p className="mt-2.5 text-[0.72rem] text-slate-400">
          * Day and play school fees are converted to yearly (monthly × 12).
        </p>

        {/* Matching Schools Header & Live Preview */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-slate-200/60 pt-4">
          <h3 className="text-[0.98rem] font-bold text-[#0e1f4d]">
            Matching schools{" "}
            <span className="text-[0.82rem] font-semibold text-slate-500">
              ({isFiltered ? matches.length : TOTAL_SCHOOLS})
            </span>
          </h3>
          {isFiltered && (
            <span className="inline-flex items-center gap-1 text-[0.74rem] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/80">
              🔒 Selected attributes will be locked in listing
            </span>
          )}
        </div>

        {shown.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {shown.map((s, i) => (
              <Reveal key={keyOf(s, i)} delay={(i % 3) * 60}>
                <SchoolCard school={s} />
              </Reveal>
            ))}
          </div>
        ) : (
          <p
            className="mt-4 rounded-xl bg-white p-6 text-[0.84rem] text-slate-500 border border-slate-200/80"
            aria-live="polite"
          >
            No schools match these filters yet. Try clearing a filter.
          </p>
        )}

        {matches.length > 0 && (
          <div className="mt-6 flex flex-col items-center gap-3">
            <Link
              href={`/browse/budget${qs ? `?${qs}` : ""}`}
              className="btn-shine rounded-xl bg-[#3441d6] px-5 py-2.5 text-[0.82rem] font-semibold text-white shadow-md shadow-indigo-600/20 transition duration-150 hover:bg-[#2a35b8] active:scale-95"
            >
              See all {matches.length} matching schools in locked listing →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
