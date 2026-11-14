"use client";

import { useState } from "react";
import Link from "next/link";
import { boardLabel, feeHeadline } from "@/components/profile/extras";
import { profileHref } from "./profile";
import Stars from "./Stars";
import type { ListedSchool } from "./types";
import EnquiryModal from "@/components/common/EnquiryModal";

interface ListingCardProps {
  school: ListedSchool;
  saved: boolean;
  compared: boolean;
  onSave: () => void;
  onCompare: () => void;
}

/**
 * Responsive, compact school listing card.
 * Gender and Student:Teacher ratio are excluded from the card (visible in full school profile sections).
 */
export default function ListingCard({
  school,
  saved,
  compared,
  onSave,
  onCompare,
}: Readonly<ListingCardProps>) {
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const tint = "linear-gradient(to top, rgba(0,0,0,.45), rgba(0,0,0,0) 55%)";
  const background =
    school.image
      ? `${tint}, url(${school.image}) center / cover`
      : "linear-gradient(135deg, #475569 0%, #334155 100%)";
  const fee = feeHeadline(school);

  // Compact facts: Board, Classes, Boarding, Session (Gender & Student:Teacher ratio shown on profile section)
  const facts: readonly [label: string, value: string][] = [
    ["Board", boardLabel(school)],
    ["Classes", school.classes],
    ...(school.boardingType
      ? ([["Boarding", school.boardingType]] as [string, string][])
      : []),
    ["Session", school.session],
  ];

  return (
    <article className="grid overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:border-slate-300 hover:shadow-md md:grid-cols-[200px_1fr] lg:grid-cols-[210px_1fr_210px]">
      {/* Photo panel */}
      <div
        className="relative grid h-44 sm:h-auto min-h-[160px] md:min-h-[180px] w-full place-items-center md:row-span-2 lg:row-span-1"
        style={{ background }}
      >
        {!school.image && (
          <span className="grid h-14 w-14 place-items-center rounded-xl bg-white text-[1.4rem] font-bold text-[#2a35c9] shadow-md">
            {school.initials}
          </span>
        )}
        {school.admissionsOpen && (
          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-[#f59e0b] px-2.5 py-1 text-[0.7rem] font-bold text-[#2b1a00] shadow-xs">
            Admissions Open
          </span>
        )}
      </div>

      {/* Details */}
      <div className="flex min-w-0 flex-col justify-between p-3.5 sm:p-4 md:p-4.5">
        <div>
          {/* Header: Title + Rating */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <h3 className="text-[1rem] sm:text-[1.06rem] font-bold leading-snug tracking-tight text-[#0e1f4d] flex items-center gap-1.5">
              <Link href={profileHref(school)} className="hover:text-brand transition-colors line-clamp-1">
                {school.name}
              </Link>
              {Boolean(school.verified || school.ownerId) && (
                <span
                  className="inline-flex items-center justify-center size-3.5 shrink-0 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black"
                  title="Verified School"
                >
                  ✓
                </span>
              )}
            </h3>
            <span className="flex shrink-0 items-center gap-1.5">
              {school.rating > 0 ? (
                <>
                  <Stars rating={school.rating} />
                  <b className="text-[0.8rem] text-[#0e1f4d]">
                    {school.rating.toFixed(1)}
                  </b>
                </>
              ) : (
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[0.68rem] font-bold text-emerald-700 uppercase tracking-wide">
                  New
                </span>
              )}
            </span>
          </div>

          {/* Location */}
          <p className="mt-1 flex items-center gap-1.5 text-[0.78rem] text-slate-500">
            <svg
              className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11Z" />
              <circle cx="12" cy="10" r="2.500" />
            </svg>
            <span className="truncate">
              {[school.locality, school.city].filter(Boolean).join(", ")}
              {school.pincode ? ` ${school.pincode}` : ""} · {school.type}
            </span>
          </p>

          {/* Key Facts: Board, Classes, Boarding, Session */}
          <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-y border-slate-100 py-2 sm:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[0.68rem] font-medium text-slate-400 uppercase tracking-wider">{label}</dt>
                <dd className="mt-0.5 truncate text-[0.82rem] font-bold leading-tight text-[#0e1f4d]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Short description */}
          {school.description && (
            <p className="mt-2 line-clamp-2 text-[0.79rem] leading-relaxed text-slate-600">
              {school.description}
            </p>
          )}
        </div>

        {/* Facilities badges */}
        {school.hostel && (
          <div className="mt-2">
            <span className="inline-block rounded-md bg-[#e8ecff] px-2 py-0.5 text-[0.72rem] font-semibold text-[#2f3fc4]">
              Hostel Available
            </span>
          </div>
        )}
      </div>

      {/* Fee and actions */}
      <div className="flex flex-col justify-center gap-2.5 border-t border-slate-100 bg-[#fafbff] p-3.5 sm:p-4 md:col-span-1 lg:border-l lg:border-t-0">
        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-slate-400">{fee.label}</p>
          <p className="mt-0.5 text-[1.05rem] font-bold leading-tight text-[#0e1f4d]">
            {fee.value}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <button
            type="button"
            onClick={() => setEnquiryOpen(true)}
            className="rounded-lg bg-[#3441d6] py-2 text-[0.82rem] font-semibold text-white transition duration-200 hover:bg-[#2a35b8] hover:shadow-md hover:shadow-indigo-600/20 active:scale-[0.98] text-center cursor-pointer"
          >
            Enquire
          </button>
          <Link
            href={profileHref(school)}
            className="rounded-lg border border-slate-200 bg-white py-2 text-[0.82rem] font-semibold text-[#0e1f4d] transition duration-200 hover:border-[#3441d6] hover:text-[#3441d6] active:scale-[0.98] text-center"
          >
            View profile
          </Link>
        </div>
        <div className="flex items-center justify-between pt-0.5 text-[0.78rem]">
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-500 hover:text-slate-700">
            <input
              type="checkbox"
              checked={compared}
              onChange={onCompare}
              className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-[#3441d6]"
            />
            Compare
          </label>
          <button
            type="button"
            onClick={onSave}
            aria-pressed={saved}
            className={`flex items-center gap-1 font-semibold transition ${
              saved ? "text-rose-600" : "text-[#3441d6] hover:text-[#2a35b8]"
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill={saved ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                d="M12 21s-7.500-4.700-9-10A5 5 0 0 1 12 7a5 5 0 0 1 9 4c-1.500 5.300-9 10-9 10Z"
                strokeLinejoin="round"
              />
            </svg>
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>

      <EnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        schoolId={school.id}
        schoolName={school.name}
        schoolCity={school.city}
      />
    </article>
  );
}
