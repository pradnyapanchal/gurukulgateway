"use client";

import { useState } from "react";
import Link from "next/link";
import { fixMediaUrl } from "@/lib/api";
import { boardLabel, feeHeadline } from "@/components/profile/extras";
import { profileHref } from "./profile";
import type { ListedSchool } from "./types";
import SaveShareButtons from "@/components/common/SaveShareButtons";

interface ListingCardProps {
  school: ListedSchool;
  saved?: boolean;
  compared: boolean;
  onSave?: () => void;
  onCompare: () => void;
}

/** One row in the results list: photo panel, details, and the fee / action column. */
export default function ListingCard({
  school,
  saved,
  compared,
  onSave,
  onCompare,
}: Readonly<ListingCardProps>) {
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const safeImage = fixMediaUrl(school.image);
  const safeLogo = fixMediaUrl(school.logo);
  const showPhoto = Boolean(safeImage) && !imgFailed;
  const showLogo = Boolean(safeLogo) && !logoFailed;

  const fullDesc = school.description || school.about || "";
  const isLongDesc = fullDesc.length > 180;
  const tint = "linear-gradient(to top, rgba(0,0,0,.45), rgba(0,0,0,0) 55%)";
  const fee = feeHeadline(school);

  // Exact card facts: Gender & Student:Teacher ratio removed from card (shown in profile sections)
  const facts: readonly [label: string, value: string][] = [
    ["Board", boardLabel(school)],
    ["Classes", school.classes],
    ...(school.boardingType
      ? ([["Boarding", school.boardingType]] as [string, string][])
      : []),
    ["Session", school.session],
  ];

  return (
    <article className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_18px_rgba(14,34,80,.05)] transition-shadow duration-300 hover:shadow-[0_14px_36px_rgba(14,34,80,.12)] md:grid-cols-[220px_1fr] lg:grid-cols-[250px_1fr_235px]">
      {/* Photo panel */}
      <div
        className="relative grid min-h-[200px] place-items-center overflow-hidden bg-gradient-to-br from-[#1b2e64] to-[#0e1f4d] md:row-span-2 md:min-h-[260px] lg:row-span-1"
      >
        {showPhoto && safeImage && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safeImage}
              alt={school.name}
              width={250}
              height={260}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0" style={{ background: tint }} />
          </>
        )}
        {!showPhoto && (
          showLogo && safeLogo ? (
            <span className="relative z-10 grid h-20 w-20 place-items-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_10px_24px_rgba(0,0,0,.25)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safeLogo}
                alt={`${school.name} logo`}
                width={80}
                height={80}
                onError={() => setLogoFailed(true)}
                className="h-full w-full object-contain"
              />
            </span>
          ) : (
            <span className="relative z-10 grid h-16 w-16 place-items-center rounded-xl bg-white text-[1.634rem] font-bold text-[#2a35c9] shadow-[0_10px_24px_rgba(0,0,0,.25)]">
              {school.initials}
            </span>
          )
        )}
        {/* Top-Right Corner Save & Share on Mobile photo view */}
        <div className="absolute top-3 right-3 z-10 md:hidden">
          <SaveShareButtons
            schoolId={school.id}
            schoolName={school.name}
            schoolCity={school.city}
            variant="card"
            size="sm"
          />
        </div>
        {showPhoto && showLogo && safeLogo && (
          <span className="absolute top-3 left-3 z-10 grid h-11 w-11 place-items-center overflow-hidden rounded-xl border border-white/60 bg-white p-1 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safeLogo}
              alt={`${school.name} logo`}
              width={44}
              height={44}
              onError={() => setLogoFailed(true)}
              className="h-full w-full object-contain"
            />
          </span>
        )}
        {school.admissionsOpen && (
          <span className="absolute bottom-4 left-4 rounded-lg bg-[#f59e0b] px-3 py-1.5 text-[0.78rem] font-bold text-[#2b1a00]">
            Admissions Open
          </span>
        )}
      </div>

      {/* Details */}
      <div className="flex min-w-0 flex-col p-5 md:p-6">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <h3 className="text-[1.08rem] sm:text-[1.118rem] font-bold leading-snug tracking-tight text-[#0e1f4d] flex items-center gap-1.5">
            <span>{school.name}</span>
            {Boolean(school.verified || school.ownerId) && (
              <span
                className="inline-flex items-center justify-center size-4 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black"
                title="Verified School"
              >
                ✓
              </span>
            )}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[0.72rem] font-bold text-emerald-700 uppercase tracking-wide">
              New
            </span>
            {/* Top Right Corner Save & Share on Desktop Card */}
            <div className="hidden md:flex items-center">
              <SaveShareButtons
                schoolId={school.id}
                schoolName={school.name}
                schoolCity={school.city}
                variant="glass"
                size="sm"
              />
            </div>
          </div>
        </div>
        <p className="mt-2 flex items-center gap-2 text-[0.828rem] text-slate-600">
          <svg
            className="h-4 w-4 shrink-0 text-[#f59e0b]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11Z" />
            <circle cx="12" cy="10" r="2.500" />
          </svg>
          {[school.locality, school.city].filter(Boolean).join(", ")}
          {school.pincode ? ` ${school.pincode}` : ""} · {school.type}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-slate-200 py-4 sm:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[0.78rem] text-slate-600">{label}</dt>
              <dd className="mt-0.5 text-[0.874rem] font-bold leading-snug text-[#0e1f4d]">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        {fullDesc && (
          <div className="mt-3.5">
            <p className={`text-[0.874rem] leading-relaxed text-slate-600 ${expandedDesc ? "" : "line-clamp-3"}`}>
              {fullDesc}
            </p>
            {isLongDesc && (
              <button
                type="button"
                onClick={() => setExpandedDesc((prev) => !prev)}
                className="mt-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{expandedDesc ? "Show less ↑" : "Read more →"}</span>
              </button>
            )}
          </div>
        )}
        {school.hostel && (
          <div className="mt-2.5">
            <span className="inline-block rounded-lg bg-[#e8ecff] px-3 py-1 text-[0.78rem] font-semibold text-[#2f3fc4]">
              Hostel
            </span>
          </div>
        )}
      </div>

      {/* Fee and actions */}
      <div className="flex flex-col justify-center gap-3 border-t border-slate-200 bg-[#fafbff] p-5 md:col-span-1 lg:border-l lg:border-t-0">
        <div>
          <p className="text-[0.78rem] text-slate-600">{fee.label}</p>
          <p className="mt-0.5 text-[1.161rem] font-bold leading-tight text-[#0e1f4d]">
            {fee.value}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <Link
            href={`${profileHref(school)}?counselling=1#admissions`}
            aria-label={`Enquire about ${school.name}`}
            className="rounded-lg bg-[#3441d6] py-3 text-[0.874rem] font-semibold text-white transition duration-200 hover:bg-[#2a35b8] hover:shadow-lg hover:shadow-indigo-600/25 active:scale-[0.98] text-center cursor-pointer"
          >
            Enquire
          </Link>
          <Link
            href={profileHref(school)}
            aria-label={`View profile of ${school.name}`}
            className="rounded-lg border border-slate-200 bg-white py-3 text-[0.874rem] font-semibold text-[#0e1f4d] transition duration-200 hover:border-[#3441d6] hover:text-[#3441d6] active:scale-[0.98] text-center"
          >
            View profile
          </Link>
        </div>
        <div className="flex items-center justify-between text-[0.828rem]">
          <label className="flex cursor-pointer items-center gap-2 text-slate-600">
            <input
              type="checkbox"
              checked={compared}
              onChange={onCompare}
              className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#3441d6]"
            />
            Compare
          </label>
          <SaveShareButtons
            schoolId={school.id}
            schoolName={school.name}
            schoolCity={school.city}
            initialSaved={saved}
            onSavedChange={onSave}
            variant="glass"
            size="sm"
          />
        </div>
      </div>
    </article>
  );
}
