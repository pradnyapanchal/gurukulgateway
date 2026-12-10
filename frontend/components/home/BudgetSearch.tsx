"use client";

import { keyOf } from "./keys";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { boardCounts, categoryCounts, feeBandCounts, genderCounts } from "./live";
import { useHomeSchools } from "./useHomeSchools";
import SchoolCard from "./SchoolCard";
import SectionHeading, { useHomeSection } from "./SectionHeading";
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

/**
 * Animated filter dropdown matching Image 10:
 * Clean minimal underline style with icon, label, chevron and animated dropdown system.
 */
function AnimatedFilterDropdown<T extends string>({
  title,
  icon,
  placeholder,
  options,
  value,
  onChange,
}: Readonly<FilterDropdownProps<T>>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
    return undefined;
  }, [isOpen]);

  if (options.length === 0) return null;

  return (
    <div ref={containerRef} className="relative group">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left py-2 pb-3 border-b-2 transition-all duration-200 cursor-pointer flex flex-col justify-between"
        style={{
          borderColor: isOpen || value ? '#0e1f4d' : '#e2e8f0',
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {/* Top Label with Red/Orange Icon as in Image 10 */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <span className="text-[#ea580c] font-bold text-xs" aria-hidden="true">
              {icon}
            </span>
            <span className="text-[11px] sm:text-xs text-slate-500 font-semibold">{title}</span>
          </div>
          {value && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
                setIsOpen(false);
              }}
              className="text-[10px] font-bold text-rose-500 hover:text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-md cursor-pointer"
              title="Clear"
            >
              ✕
            </span>
          )}
        </div>

        {/* Selected Value with Animated Chevron */}
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className={`text-xs sm:text-sm font-bold truncate ${value ? 'text-[#0e1f4d]' : 'text-[#0e1f4d]/90'}`}>
            {value ? value : placeholder}
          </span>
          <svg
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#0e1f4d]' : ''}`}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </div>
      </button>

      {/* Animated Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 z-40 w-full min-w-[200px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_12px_32px_rgba(14,31,77,0.12)] animate-dropdown">
          <div className="max-h-56 overflow-y-auto [scrollbar-width:thin]">
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-between cursor-pointer ${
                value === null
                  ? 'bg-slate-100 text-[#0e1f4d]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0e1f4d]'
              }`}
            >
              <span>{placeholder}</span>
              {value === null && <span className="text-[#0e1f4d]">✓</span>}
            </button>
            {options.map((o) => (
              <button
                key={o.label}
                type="button"
                onClick={() => {
                  onChange(o.label);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-between cursor-pointer ${
                  value === o.label
                    ? 'bg-blue-50 text-[#0e1f4d] font-bold'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-[#0e1f4d]'
                }`}
              >
                <span className="truncate">{o.label}</span>
                <span className="text-[11px] font-normal text-slate-400 tabular-nums ml-2">
                  {o.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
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

  const budgetSec = useHomeSection("budget");

  return (
    <section id="budget" className="bg-[#fafbff] py-10 md:py-14 border-t border-slate-100 w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <SectionHeading
              sectionKey="budget"
              eyebrow="Refine by Attributes"
              title="Search by Budget, Gender and Category"
            />
            {budgetSec?.subtitle?.trim() && (
              <p className="mt-3 text-[0.9375rem] text-slate-500">{budgetSec.subtitle}</p>
            )}
          </div>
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

        {/* Dropdown Filters Grid - Image 10 Underline Design */}
        <div className="mt-4 sm:mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <AnimatedFilterDropdown
            title="Yearly fees"
            icon="₹"
            placeholder="All yearly budgets"
            options={FEE_BANDS}
            value={effectiveFee}
            onChange={setFee}
          />
          <AnimatedFilterDropdown
            title="Board"
            icon="📖"
            placeholder="All boards"
            options={BOARDS}
            value={effectiveBoard}
            onChange={setBoard}
          />
          <AnimatedFilterDropdown
            title="Gender"
            icon="👥"
            placeholder="All genders"
            options={GENDERS}
            value={effectiveGender}
            onChange={setGender}
          />
          <AnimatedFilterDropdown
            title="Category"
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
