"use client";

import { keyOf } from "./keys";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { boardCounts, categoryCounts, feeBandCounts, genderCounts } from "./live";
import { useHomeSchools } from "./useHomeSchools";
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

interface FilterDropdownProps<T extends string> {
  title: string;
  icon?: string;
  placeholder: string;
  options: readonly CountOption<T>[];
  value: T | null;
  onChange: (next: T | null) => void;
}

function FilterDropdown<T extends string>({
  title,
  icon,
  placeholder,
  options,
  value,
  onChange,
}: Readonly<FilterDropdownProps<T>>) {
  if (options.length === 0) return null;

  // Determine icon tone based on filter title
  const iconTone = title.toLowerCase().includes("fee")
    ? "bg-amber-50 text-amber-700 border-amber-200/70"
    : title.toLowerCase().includes("board")
      ? "bg-blue-50 text-blue-700 border-blue-200/70"
      : title.toLowerCase().includes("gender")
        ? "bg-purple-50 text-purple-700 border-purple-200/70"
        : "bg-emerald-50 text-emerald-700 border-emerald-200/70";

  return (
    <div
      className={`group flex flex-col justify-between rounded-xl sm:rounded-2xl border p-2.5 sm:p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:shadow-md ${
        value
          ? "border-blue-400/80 bg-gradient-to-b from-blue-50/30 to-white ring-2 ring-blue-500/10"
          : "border-slate-200/90 bg-white hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between pb-2 sm:pb-3 gap-1">
        <label className="flex items-center gap-1.5 sm:gap-2.5 text-[0.74rem] sm:text-[0.84rem] font-bold tracking-tight text-[#0e1f4d] truncate">
          {icon && (
            <span
              className={`flex h-5 w-5 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md sm:rounded-lg border text-[10px] sm:text-xs shadow-2xs ${iconTone}`}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <span className="truncate">{title}</span>
        </label>
        {value ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[0.65rem] sm:text-[0.7rem] font-bold text-rose-600 transition hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
            title="Clear this filter"
          >
            ✕ Reset
          </button>
        ) : (
          <span className="hidden sm:inline-block rounded-full bg-slate-100/90 px-2 py-0.5 text-[0.65rem] font-semibold text-slate-500">
            {options.length}
          </span>
        )}
      </div>

      <div className="relative mt-0.5">
        <select
          aria-label={title}
          value={value ?? ""}
          onChange={(e) => onChange((e.target.value || null) as T | null)}
          className={`w-full appearance-none rounded-lg sm:rounded-xl border px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 pr-7 sm:pr-10 text-[0.74rem] sm:text-[0.84rem] font-semibold outline-none transition-all cursor-pointer ${
            value
              ? "border-blue-500 bg-blue-50/80 text-blue-900 shadow-2xs ring-2 ring-blue-500/20"
              : "border-slate-200/90 bg-slate-50/60 text-[#0e1f4d] hover:border-slate-300 hover:bg-white focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          }`}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.label} value={o.label}>
              {o.label} ({o.count})
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          className={`pointer-events-none absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors ${
            value ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"
          }`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </div>
  );
}

export default function BudgetSearch() {
  const listed = useSchools();
  const SCHOOLS = useHomeSchools();
  const [type, setType] = useState<SchoolTypeFilter>("Boarding School");

  const scopedListed = useMemo(
    () => listed.filter((s) => s.type === type),
    [listed, type],
  );

  const FEE_BANDS = useMemo(
    () => feeBandCounts(scopedListed).filter((o) => o.count > 0),
    [scopedListed],
  );
  const BOARDS: readonly CountOption<string>[] = useMemo(() => {
    return boardCounts(scopedListed)
      .filter((b) => b.count > 0)
      .map((b) => ({ label: b.name, count: b.count }));
  }, [scopedListed]);
  const GENDERS = useMemo(
    () => genderCounts(scopedListed).filter((o) => o.count > 0),
    [scopedListed],
  );
  const CATEGORIES = useMemo(() => {
    return categoryCounts(scopedListed).filter(
      (c) => c.count > 0 && !c.label.toLowerCase().includes("application partner"),
    );
  }, [scopedListed]);

  const [fee, setFee] = useState<FeeBand | null>(null);
  const [board, setBoard] = useState<string | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [category, setCategory] = useState<Category | null>(null);

  const effectiveFee = fee && FEE_BANDS.some((f) => f.label === fee) ? fee : null;
  const effectiveBoard = board && BOARDS.some((b) => b.label === board) ? board : null;
  const effectiveGender = gender && GENDERS.some((g) => g.label === gender) ? gender : null;
  const effectiveCategory = category && CATEGORIES.some((c) => c.label === category) ? category : null;

  const matches = SCHOOLS.filter(
    (s) =>
      s.type === type &&
      (effectiveFee === null || s.fee === effectiveFee) &&
      (effectiveGender === null || s.gender === effectiveGender) &&
      (effectiveBoard === null || s.board.toLowerCase().includes(effectiveBoard.toLowerCase())) &&
      (effectiveCategory === null || (s.categories?.includes(effectiveCategory) ?? false)),
  );
  const shown = matches.slice(0, 3);

  if (listed.length === 0) return null;

  return (
    <section id="budget" className="bg-[#fafbff] py-10 md:py-14 border-t border-slate-100 w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <SectionHeading
            eyebrow="Refine by Attributes"
            title="Search by Budget, Gender and Category"
          />
          <Link
            href="/top-schools"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200/80 px-3.5 py-1.5 text-[0.8rem] font-semibold text-amber-900 hover:bg-amber-100/70 transition w-fit"
          >
            <span>Transparent Rankings</span>
            <span aria-hidden="true">★</span>
          </Link>
        </div>

        {/* School Type Selector */}
        <TypeFilterBar
          className="mt-4"
          label="Budget search school type"
          value={type}
          onChange={(next) => {
            setType(next);
            setFee(null);
            setBoard(null);
            setGender(null);
            setCategory(null);
          }}
        />

        {/* Dropdown Filters Grid */}
        <div className="mt-3 sm:mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5">
          <FilterDropdown
            title="By yearly fees"
            icon="₹"
            placeholder="All yearly budgets"
            options={FEE_BANDS}
            value={effectiveFee}
            onChange={setFee}
          />
          <FilterDropdown
            title="By board & curriculum"
            icon="📚"
            placeholder="All boards"
            options={BOARDS}
            value={effectiveBoard}
            onChange={setBoard}
          />
          <FilterDropdown
            title="By gender"
            icon="👥"
            placeholder="All genders"
            options={GENDERS}
            value={effectiveGender}
            onChange={setGender}
          />
          <FilterDropdown
            title="By category"
            icon="🏷️"
            placeholder="All categories"
            options={CATEGORIES}
            value={effectiveCategory}
            onChange={setCategory}
          />
        </div>

        <p className="mt-2.5 text-[0.72rem] text-slate-400">
          * Day and play school fees are converted to yearly (monthly × 12).
        </p>

        {/* Matching Schools Header & Live Preview */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-slate-200/60 pt-4">
          <h3 className="text-[0.98rem] font-bold text-[#0e1f4d]">
            Matching schools{" "}
            <span className="text-[0.82rem] font-semibold text-slate-500">
              ({matches.length})
            </span>
          </h3>
          <span className="text-[0.76rem] font-medium text-slate-500">
            Showing top {shown.length} matching schools for your selected filters
          </span>
        </div>

        {shown.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {shown.map((s, i) => (
              <SchoolCard key={keyOf(s, i)} school={s} />
            ))}
          </div>
        ) : (
          <p
            className="mt-4 rounded-xl bg-white p-6 text-[0.84rem] text-slate-500 border border-slate-200/80"
            aria-live="polite"
          >
            No schools match these filters yet. Try choosing a different option above.
          </p>
        )}

        {matches.length > shown.length && (
          <div className="mt-6 flex justify-center">
            <Link
              href={`/explore-schools?type=${encodeURIComponent(type)}${effectiveBoard ? `&board=${encodeURIComponent(effectiveBoard)}` : ''}`}
              className="btn-shine rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-2.5 text-[0.84rem] font-bold text-[#0e1f4d] transition duration-200 hover:bg-[#0e1f4d] hover:text-white"
            >
              Explore all {matches.length} matching {type}s →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
