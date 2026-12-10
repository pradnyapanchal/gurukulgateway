"use client";
import { keyOf } from "./keys";
import Link from "next/link";
import { useState } from "react";
import SchoolCard from "./SchoolCard";
import SectionHeading, { useHomeSection } from "./SectionHeading";
import TypeFilterBar from "./TypeFilterBar";
import type { School, SchoolTypeFilter } from "./types";

interface SchoolShowcaseProps {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  actionHref: string;
  schools: readonly School[];
  /** Section background utility class. */
  surface: string;
  /** Max cards shown at once. */
  limit?: number;
  /** Show the "Showing x of y" line and the "View all profiles" button. */
  showFooter?: boolean;
}

export default function SchoolShowcase({
  id,
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionHref,
  schools,
  surface,
  limit = 3,
  showFooter = true,
}: Readonly<SchoolShowcaseProps>) {
  const [type, setType] = useState<SchoolTypeFilter>("Boarding School");
  const secKey = id === "featured" ? "featured" : id === "recommended" ? "recommended" : undefined;
  const sec = useHomeSection(secKey || "");
  const finalSubtitle = sec?.subtitle?.trim() || subtitle;

  const matches = schools.filter(
    (s) => s.type === type,
  );
  const visible = matches.slice(0, limit);
  const seeAll = `${actionHref}?type=${encodeURIComponent(type)}`;

  return (
    <section id={id} className={`${surface} py-14 md:py-20 w-full`}>
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        <SectionHeading {...(secKey ? { sectionKey: secKey } : {})} eyebrow={eyebrow} title={title} />

        <div className="mt-5 flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
          <p className="min-w-0 max-w-[760px] text-lead text-slate-500 md:flex-1">
            {finalSubtitle}
          </p>
          <Link
            href={seeAll}
            className="btn-shine shrink-0 rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-3 text-[0.84rem] font-semibold text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e1f4d] hover:text-white"
          >
            {actionLabel}
          </Link>
        </div>

        <TypeFilterBar
          className="mt-8"
          label={`${eyebrow} school type`}
          value={type}
          onChange={setType}
        />

        {visible.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {visible.map((s, i) => (
              <SchoolCard key={keyOf(s, i)} school={s} />
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl bg-white p-8 text-[0.84rem] text-slate-500">
            No schools match this filter yet. Try another school type.
          </p>
        )}

        {showFooter && (
          <div className="mt-8 flex flex-col items-center gap-4">
            <p className="text-[0.78rem] text-slate-500" aria-live="polite">
              Showing <b className="text-[#0e1f4d]">{visible.length}</b> of{" "}
              <b className="text-[#0e1f4d]">{matches.length}</b> schools
            </p>
            {matches.length > visible.length && (
              <Link
                href={seeAll}
                className="btn-shine rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-3 text-[0.84rem] font-semibold text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e1f4d] hover:text-white"
              >
                See more schools ({matches.length - visible.length} more) →
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
