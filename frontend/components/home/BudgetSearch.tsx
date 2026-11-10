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
  note?: string;
}

function ChipGroup<T extends string>({
  title,
  options,
  value,
  onChange,
  note,
}: Readonly<ChipGroupProps<T>>) {
  return (
    <div className="h-full rounded-2xl sm:rounded-[22px] border border-slate-200/70 bg-white p-3.5 sm:p-5 md:p-6 shadow-[0_6px_24px_rgba(14,34,80,.05)] transition duration-300 hover:shadow-[0_16px_36px_rgba(14,34,80,.1)] flex flex-col justify-between">
      <div>
        <h3 className="text-[0.92rem] sm:text-lead font-bold tracking-tight text-[#0e1f4d]">
          {title}
        </h3>
        <div
          className="mt-2.5 sm:mt-3.5 flex flex-wrap gap-1.5 sm:gap-2"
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
                className={`rounded-lg sm:rounded-xl border px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[0.74rem] sm:text-[0.78rem] transition duration-200 active:scale-95 ${
                  selected ?
                    "border-brand bg-blue-50 font-semibold text-brand shadow-xs"
                  : "border-slate-200 bg-white text-[#0e1f4d] hover:-translate-y-0.5 hover:border-brand hover:text-brand"
                }`}
              >
                {o.label}{" "}
                <span className="ml-1 text-[0.68rem] text-slate-400">
                  {o.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {note && (
        <p className="mt-3 text-[0.74rem] sm:text-[0.78rem] leading-[1.5] text-slate-500">
          {note}
        </p>
      )}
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
    fee !== null ||
    gender !== null ||
    category !== null;

  return (
    <section id="budget" className="bg-white py-14 md:py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="Refine"
          title="Search by budget, gender and category"
        />

        <TypeFilterBar
          className="mt-6"
          label="Budget search school type"
          value={type}
          onChange={setType}
        />

        <div className="mt-4 sm:mt-6 grid gap-3 sm:gap-4 md:grid-cols-3 lg:gap-6">
          <Reveal>
            <ChipGroup
              title="By yearly fees"
              options={FEE_BANDS}
              value={fee}
              onChange={setFee}
              note="Day and play school fees are converted to yearly (monthly × 12)."
            />
          </Reveal>
          <Reveal delay={100}>
            <ChipGroup
              title="By gender"
              options={GENDERS}
              value={gender}
              onChange={setGender}
            />
          </Reveal>
          <Reveal delay={200}>
            <ChipGroup
              title="By category"
              options={CATEGORIES}
              value={category}
              onChange={setCategory}
            />
          </Reveal>
        </div>

        <h3 className="mt-10 text-h4 font-bold text-[#0e1f4d]">
          Matching schools{" "}
          <span className="text-[0.84rem] font-medium text-slate-500">
            ({isFiltered ? matches.length : TOTAL_SCHOOLS})
          </span>
        </h3>

        {shown.length > 0 ?
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {/* {shown.map((s, i) => <Reveal key={s.id} delay={(i % 3) * 100}><SchoolCard school={s} /></Reveal>)} */}
            {shown.map((s, i) => (
              <Reveal key={keyOf(s, i)} delay={(i % 3) * 100}>
                <SchoolCard school={s} />
              </Reveal>
            ))}
          </div>
        : <p
            className="mt-6 rounded-2xl bg-[#f6f8fc] p-8 text-[0.84rem] text-slate-500"
            aria-live="polite"
          >
            No schools match these filters yet. Try removing one.
          </p>
        }

        {matches.length > 0 && (
          <div className="mt-8 flex flex-col items-center gap-4">
            <p className="text-[0.78rem] text-slate-500" aria-live="polite">
              Showing <b className="text-[#0e1f4d]">{shown.length}</b> of{" "}
              <b className="text-[#0e1f4d]">{matches.length}</b> schools
            </p>
            {matches.length > shown.length && (
              <Link
                href={`/browse/budget${qs ? `?${qs}` : ""}`}
                className="btn-shine rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-3 text-[0.84rem] font-semibold text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e1f4d] hover:text-white"
              >
                See all {matches.length} schools →
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
