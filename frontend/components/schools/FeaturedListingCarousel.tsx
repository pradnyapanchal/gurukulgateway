"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fixMediaUrl } from "@/lib/api";
import { browseSchools } from "@/lib/search";
import { boardLabel, feeHeadline, profileViews } from "@/components/profile/extras";
import { profileHref } from "./profile";
import type { ListedSchool } from "./types";

interface FeaturedListingCarouselProps {
  type?: string | undefined;
  state?: string | undefined;
  city?: string | undefined;
  board?: string | undefined;
  hide?: boolean | undefined;
}

export default function FeaturedListingCarousel({
  type,
  state,
  city,
  board,
  hide = false,
}: Readonly<FeaturedListingCarouselProps>) {
  const [schools, setSchools] = useState<ListedSchool[]>([]);
  const [scopeLabel, setScopeLabel] = useState<string>("");
  const [loaded, setLoaded] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (hide) {
      setSchools([]);
      setLoaded(true);
      return;
    }

    const ctrl = new AbortController();
    let active = true;

    async function loadFeatured() {
      try {
        const scopedParams = new URLSearchParams();
        scopedParams.set("partner", "1");
        scopedParams.set("limit", "12");
        scopedParams.set("sort", "popularity");
        if (type) scopedParams.append("type", type);
        if (state) scopedParams.append("state", state);
        if (city) scopedParams.append("city", city);
        if (board) scopedParams.append("board", board);

        const needTypeFallback = Boolean(type && (state || city || board));
        const needAnyFallback = Boolean(type || state || city || board);

        const typeParams = needTypeFallback
          ? new URLSearchParams({ partner: "1", limit: "12", sort: "popularity", type: type! })
          : null;
        const allParams = needAnyFallback
          ? new URLSearchParams({ partner: "1", limit: "12", sort: "popularity" })
          : null;

        const [scopedRes, typeRes, allRes] = await Promise.all([
          browseSchools(scopedParams.toString(), ctrl.signal),
          typeParams ? browseSchools(typeParams.toString(), ctrl.signal).catch(() => null) : Promise.resolve(null),
          allParams ? browseSchools(allParams.toString(), ctrl.signal).catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;

        if (scopedRes.schools.length > 0) {
          setSchools(scopedRes.schools);
          const parts = [type, city || state, board].filter(Boolean);
          setScopeLabel(parts.length > 0 ? `in ${parts.join(" · ")}` : "across India");
          setLoaded(true);
          return;
        }

        if (typeRes && typeRes.schools.length > 0) {
          setSchools(typeRes.schools);
          setScopeLabel(`featured ${type!.toLowerCase()}s across India`);
          setLoaded(true);
          return;
        }

        if (allRes) {
          setSchools(allRes.schools);
          setScopeLabel("across India");
        }
      } catch {
        // Ignore abort / transient fetch errors so main listing is unaffected
      } finally {
        if (active) setLoaded(true);
      }
    }

    loadFeatured();
    return () => {
      active = false;
      ctrl.abort();
    };
  }, [type, state, city, board, hide]);

  if (hide) return null;

  if (!loaded) {
    return (
      <section
        aria-label="Featured Schools"
        aria-busy="true"
        className="mt-6 h-[436px] sm:h-[448px] rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-indigo-50/40 p-4 sm:p-5 shadow-xs"
      >
        <div className="h-5 w-44 rounded bg-amber-100/80" />
        <div className="mt-4 flex gap-4 overflow-hidden">
          {[0, 1, 2].map((k) => (
            <div key={k} className="shrink-0 w-[285px] sm:w-[310px] h-[306px] rounded-2xl border border-slate-200/70 bg-white/80" />
          ))}
        </div>
      </section>
    );
  }

  if (schools.length === 0) return null;

  const scrollTrack = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 340, behavior: "smooth" });
  };

  return (
    <section
      aria-label="Featured Schools"
      className="mt-6 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-indigo-50/40 p-4 sm:p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f4c430] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0e1f4d]">
              ★ Featured
            </span>
            <h2 className="text-base sm:text-lg font-bold text-[#0e1f4d]">
              Featured Schools {scopeLabel ? <span className="font-semibold text-slate-600">{scopeLabel}</span> : null}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Verified partner schools with complete profiles, fees, photos, and admission support.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/browse/featured"
            className="text-xs font-bold text-[#3441d6] hover:underline mr-1 whitespace-nowrap"
          >
            View all featured →
          </Link>
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label="Scroll featured schools left"
            className="h-8 w-8 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#3441d6] hover:text-[#3441d6] flex items-center justify-center text-sm font-bold shadow-xs cursor-pointer transition"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label="Scroll featured schools right"
            className="h-8 w-8 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#3441d6] hover:text-[#3441d6] flex items-center justify-center text-sm font-bold shadow-xs cursor-pointer transition"
          >
            ›
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="mt-4 flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-width:thin]"
      >
        {schools.map((school) => {
          const fee = feeHeadline(school);
          const href = profileHref(school);
          const safeImage = fixMediaUrl(school.image);
          const showImg = Boolean(safeImage) && !failedImages[String(school.id)];
          const locationText =
            school.area && school.area.toLowerCase() !== school.city.toLowerCase()
              ? `${school.area}, ${school.city}`
              : `${school.city}, ${school.state}`;

          return (
            <article
              key={school.id}
              className="snap-start shrink-0 w-[285px] sm:w-[310px] rounded-2xl border border-[#e6d7a7] bg-white overflow-hidden shadow-[0_10px_28px_-14px_rgba(14,31,77,0.2)] hover:shadow-[0_18px_36px_-14px_rgba(29,78,216,0.28)] hover:border-amber-400 transition-all duration-300 flex flex-col"
            >
              <Link href={href} className="relative block h-40 bg-[#0e1f4d] overflow-hidden group">
                {showImg && safeImage ? (
                  <img
                    src={safeImage}
                    alt={school.name}
                    width={310}
                    height={160}
                    loading="lazy"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [String(school.id)]: true }))
                    }
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#0e1f4d] to-[#3441d6] text-white text-2xl font-extrabold tracking-wide">
                    {school.initials || school.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061233]/75 via-transparent to-black/20" />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#f4c430] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0b1c48] shadow-sm">
                  ★ Featured
                </span>
                {school.rating > 0 && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-[#0b1c48]/85 px-2.5 py-0.5 text-[11px] font-bold text-[#f4c430] backdrop-blur-xs">
                    ★ {school.rating.toFixed(1)}
                  </span>
                )}
                <span className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-semibold text-white/95">
                  <span className="truncate">{locationText}</span>
                  <span className="shrink-0 rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] backdrop-blur-xs">
                    {school.type}
                  </span>
                </span>
              </Link>

              <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                <div>
                  <Link
                    href={href}
                    className="block text-[0.95rem] font-bold text-[#0e1f4d] hover:text-[#1d4ed8] line-clamp-1"
                  >
                    {school.name}
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-md bg-[#eef4ff] px-2 py-0.5 font-semibold text-[#1d3f8a]">
                      {boardLabel(school)}
                    </span>
                    {school.classes ? (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                        {school.classes}
                      </span>
                    ) : null}
                    <span className="ml-auto text-[11px] text-slate-600 tabular-nums">
                      {profileViews(school)}
                    </span>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                      {fee.label}
                    </div>
                    <div className="text-[0.82rem] font-extrabold text-[#0e1f4d] truncate">{fee.value}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      href={`${href}?counselling=1#admissions`}
                      aria-label={`Enquire about ${school.name}`}
                      className="rounded-lg border border-[#0e1f4d]/20 bg-[#f8faff] hover:bg-[#eef3ff] px-2.5 py-1.5 text-[11px] font-bold text-[#0e1f4d] transition whitespace-nowrap cursor-pointer"
                    >
                      Enquire
                    </Link>
                    <Link
                      href={href}
                      aria-label={`Explore ${school.name}`}
                      className="rounded-lg bg-[#0e1f4d] hover:bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition whitespace-nowrap"
                    >
                      Explore →
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
