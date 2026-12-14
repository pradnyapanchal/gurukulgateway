"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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

        const scopedRes = await browseSchools(scopedParams.toString(), ctrl.signal);
        if (!active) return;

        if (scopedRes.schools.length > 0) {
          setSchools(scopedRes.schools);
          const parts = [type, city || state, board].filter(Boolean);
          setScopeLabel(parts.length > 0 ? `in ${parts.join(" · ")}` : "across India");
          setLoaded(true);
          return;
        }

        // Fallback 1: featured schools of the same type nationwide
        if (type && (state || city || board)) {
          const typeParams = new URLSearchParams({
            partner: "1",
            limit: "12",
            sort: "popularity",
            type,
          });
          const typeRes = await browseSchools(typeParams.toString(), ctrl.signal);
          if (!active) return;
          if (typeRes.schools.length > 0) {
            setSchools(typeRes.schools);
            setScopeLabel(`featured ${type.toLowerCase()}s across India`);
            setLoaded(true);
            return;
          }
        }

        // Fallback 2: all featured schools across India
        const fallbackParams = new URLSearchParams({
          partner: "1",
          limit: "12",
          sort: "popularity",
        });
        const allRes = await browseSchools(fallbackParams.toString(), ctrl.signal);
        if (!active) return;
        setSchools(allRes.schools);
        setScopeLabel("across India");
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

  if (hide || !loaded || schools.length === 0) return null;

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
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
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
          const locationText =
            school.area && school.area.toLowerCase() !== school.city.toLowerCase()
              ? `${school.area}, ${school.city}`
              : `${school.city}, ${school.state}`;

          return (
            <article
              key={school.id}
              className="snap-start shrink-0 w-[275px] sm:w-[300px] rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-amber-300 transition flex flex-col"
            >
              <Link href={href} className="relative block h-36 bg-slate-100 overflow-hidden">
                {school.image ? (
                  <img
                    src={school.image}
                    alt={school.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#0e1f4d] to-[#3441d6] text-white text-2xl font-extrabold tracking-wide">
                    {school.initials || school.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 rounded-md bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-xs">
                  ★ Featured
                </span>
                {school.rating > 0 && (
                  <span className="absolute top-2.5 right-2.5 rounded-md bg-slate-900/80 px-2 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-xs">
                    ★ {school.rating.toFixed(1)}
                  </span>
                )}
              </Link>

              <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                <div>
                  <Link
                    href={href}
                    className="block text-sm font-bold text-[#0e1f4d] hover:text-[#3441d6] line-clamp-1"
                  >
                    {school.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{locationText}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700">{boardLabel(school)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{school.type}</span>
                    {school.classes ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{school.classes}</span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      {fee.label}
                    </div>
                    <div className="text-xs font-bold text-[#0e1f4d] truncate">{fee.value}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {profileViews(school)}
                    </span>
                    <Link
                      href={href}
                      className="rounded-lg bg-[#0e1f4d] hover:bg-[#3441d6] px-2.5 py-1.5 text-[11px] font-bold text-white transition whitespace-nowrap"
                    >
                      View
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
