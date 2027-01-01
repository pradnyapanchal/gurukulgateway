"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useHomeStats, useSchools } from "@/components/schools/SchoolsContext";
import { slugify } from "@/lib/scope";
import { TYPE_FILTERS } from "./data";
import { boardCounts } from "./live";
import { useHomeSchools } from "./useHomeSchools";
import SectionHeading, { useHomeSection } from "./SectionHeading";
import SchoolCard from "./SchoolCard";
import type { TypeFilter } from "./types";

const HOME_LIMIT = 3;

// Always returns a defined, string key, even when id is missing.
const keyOf = (
  s: { id?: number | string | null; name: string },
  i: number,
): string =>
  s.id !== undefined && s.id !== null && s.id !== "" ?
    String(s.id)
  : `${s.name}-${i}`;

export default function BoardSchools() {
  const listed = useSchools();
  const homeStats = useHomeStats();
  const SCHOOLS = useHomeSchools();

  const availableTypes = useMemo(
    () => TYPE_FILTERS.filter((t) => listed.some((s) => s.type === t)),
    [listed],
  );

  const [type, setType] = useState<TypeFilter>("Boarding School");
  const activeType = availableTypes.includes(type)
    ? type
    : (availableTypes[0] ?? "Boarding School");

  const BOARDS = useMemo(() => {
    const dbMap = homeStats?.boardCountsByType?.[activeType];
    if (dbMap) {
      return Object.entries(dbMap)
        .filter(([, count]) => count > 0)
        .map(([name, count]) => ({ name, count }))
        .filter((b) =>
          SCHOOLS.some((s) => s.type === activeType && s.board.split(", ").includes(b.name)),
        );
    }
    return boardCounts(listed.filter((s) => s.type === activeType)).filter(
      (b) => b.count > 0,
    );
  }, [homeStats, listed, activeType, SCHOOLS]);

  const [board, setBoard] = useState<string | null>(null);
  const stateHydratedRef = useRef(false);
  const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

  useIsoLayoutEffect(() => {
    try {
      const raw = sessionStorage.getItem("gg_home_boards_state_v1");
      if (raw) {
        const s = JSON.parse(raw) as { type?: TypeFilter; board?: string | null };
        if (s.type && TYPE_FILTERS.includes(s.type)) setType(s.type);
        if (typeof s.board === "string" || s.board === null) setBoard(s.board ?? null);
      }
    } catch {}
    stateHydratedRef.current = true;
  }, []);

  useEffect(() => {
    if (!stateHydratedRef.current) return;
    try {
      sessionStorage.setItem("gg_home_boards_state_v1", JSON.stringify({ type, board }));
    } catch {}
  }, [type, board]);
  const [marqueeHovered, setMarqueeHovered] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const marqueeRef = useRef<HTMLDivElement | null>(null);
  const effectiveBoard =
    board && BOARDS.some((b) => b.name === board) ? board : (BOARDS[0]?.name ?? null);
  const effectiveBoardSlug = slugify(effectiveBoard || "cbse") || "cbse";

  useEffect(() => {
    if (!marqueePaused) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (marqueeRef.current && !marqueeRef.current.contains(e.target as Node)) {
        setMarqueePaused(false);
      }
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [marqueePaused]);

  const isTrackPaused = marqueeHovered || marqueePaused;
  const loopBoards = useMemo(() => {
    if (BOARDS.length === 0) return [];
    return BOARDS.length < 6 ? [...BOARDS, ...BOARDS, ...BOARDS] : [...BOARDS, ...BOARDS];
  }, [BOARDS]);

  const visible = SCHOOLS.filter(
    (s) =>
      s.type === activeType &&
      (effectiveBoard === null || s.board.split(", ").includes(effectiveBoard)),
  );
  const shown = visible.slice(0, HOME_LIMIT);

  const sec = useHomeSection("boards");

  return (
    <section id="boards" className="bg-[#f6f8fc] py-14 md:py-20">
      <div className="container-x">
        <SectionHeading sectionKey="boards" eyebrow="Curriculum" title="Find schools by board" />
        <p className="mt-6 text-[0.9375rem] text-slate-600">
          {sec?.subtitle?.trim() || "Filter schools by the curriculum that fits your child."}
        </p>

        {availableTypes.length > 1 && (
          <div
            className="mt-2 flex flex-wrap items-center gap-3"
            role="group"
            aria-label="School type"
          >
            <span className="mr-1 text-[0.8rem] font-semibold text-[#0e1f4d]">
              School type
            </span>
            {availableTypes.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={activeType === t}
                onClick={() => {
                  setType(t);
                  setBoard(null);
                }}
                className="pill px-5 py-2 text-[0.8rem] font-semibold"
              >
                {t}
              </button>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-col items-center text-center sm:flex-row sm:items-end sm:text-left justify-between gap-3 sm:gap-4 px-2 sm:px-0">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0e1f4d]/15 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0e1f4d]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f4c430]" />
              {activeType} Boards
            </span>
            <h3 className="mt-2 font-serif text-lg sm:text-2xl font-bold text-[#0e1f4d]">
              {`Explore ${activeType.trim()}s by Affiliation Board`}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              {`Select any curriculum board to explore State Wise & City Wise verified ${activeType.trim().toLowerCase()}s across India.`}
            </p>
          </div>
          <Link
            href={`/affiliated/${effectiveBoardSlug}/state`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0e1f4d] hover:bg-[#1d4ed8] px-4 py-2 text-[11px] sm:text-xs font-bold text-white shadow-sm transition shrink-0 self-center sm:self-end"
          >
            View All Boards →
          </Link>
        </div>

        <div
          ref={marqueeRef}
          onMouseEnter={() => setMarqueeHovered(true)}
          onMouseLeave={() => setMarqueeHovered(false)}
          onTouchStart={() => setMarqueePaused(true)}
          className={`gg-marquee mt-5 py-2 ${isTrackPaused ? "is-paused" : ""}`}
        >
          <div
            className="gg-marquee-track gg-marquee-boards gap-4 pr-4"
            style={{ animationPlayState: isTrackPaused ? "paused" : "running" }}
          >
            {loopBoards.map((b, i) => {
              const isClone = i >= BOARDS.length;
              const isSelected = effectiveBoard === b.name;
              const bSlug = slugify(b.name || "cbse") || "cbse";
              return (
                <div
                  key={`${b.name || "board"}-${i}`}
                  aria-hidden={isClone || undefined}
                  onClick={() => {
                    setBoard(b.name);
                    setMarqueePaused(true);
                  }}
                  className={`shrink-0 w-[228px] sm:w-[295px] rounded-2xl border-t-4 border bg-white p-4 sm:p-5 shadow-[0_10px_28px_-14px_rgba(14,31,77,0.16)] hover:shadow-[0_18px_38px_-14px_rgba(14,31,77,0.28)] transition-all duration-200 flex flex-col justify-between gap-3 sm:gap-4 cursor-pointer text-center sm:text-left ${
                    isSelected
                      ? "border-t-[#f4c430] border-[#1d4ed8] ring-2 ring-[#1d4ed8]/20"
                      : "border-t-[#0e1f4d] border-slate-200/90 hover:border-t-[#f4c430]"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-center sm:justify-between gap-1.5 sm:gap-2">
                      <span className="rounded-md bg-[#eef4ff] px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                        Affiliated Board
                      </span>
                      <span className="text-[11px] sm:text-xs font-extrabold text-[#0e1f4d] tabular-nums">
                        {b.count} Schools
                      </span>
                    </div>
                    <h4 className="mt-2.5 sm:mt-3 font-serif text-[15px] sm:text-lg font-bold leading-snug text-[#0e1f4d]">
                      <Link
                        href={`/affiliated/${bSlug}/state`}
                        aria-label={`${b.name} ${activeType.trim()}s Directory`}
                        tabIndex={isClone ? -1 : undefined}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMarqueePaused(true);
                        }}
                        className="hover:text-[#1d4ed8] transition-colors"
                      >
                        {`${b.name} ${activeType.trim()}s`}
                      </Link>
                    </h4>
                    <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs leading-relaxed text-slate-600">
                      State-wise &amp; city-wise {b.name} {activeType.trim().toLowerCase()} campuses across India.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <Link
                      href={`/affiliated/${bSlug}/state`}
                      aria-label={`Explore ${b.name} ${activeType.trim()}s State Wise`}
                      tabIndex={isClone ? -1 : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarqueePaused(true);
                      }}
                      className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-[#0e1f4d] hover:bg-[#1d4ed8] px-2.5 sm:px-3 py-2 text-[10.5px] sm:text-[11px] font-bold text-white transition"
                    >
                      State Wise &rarr;
                    </Link>
                    <Link
                      href={`/affiliated/${bSlug}/city`}
                      aria-label={`Explore ${b.name} ${activeType.trim()}s City Wise`}
                      tabIndex={isClone ? -1 : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarqueePaused(true);
                      }}
                      className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-[#0e1f4d]/20 bg-[#f8faff] hover:bg-[#f4c430] hover:border-[#f4c430] px-2.5 sm:px-3 py-2 text-[10.5px] sm:text-[11px] font-bold text-[#0e1f4d] transition"
                    >
                      City Wise &rarr;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <h3 className="mt-10 text-h4 font-bold text-[#0e1f4d]">
          {effectiveBoard ? `${effectiveBoard} ${activeType.trim()}s` : "Schools"}{" "}
          <span className="text-[0.84rem] font-medium text-slate-600">
            ({visible.length})
          </span>
        </h3>

        {shown.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {shown.map((s, i) => (
              <SchoolCard key={keyOf(s, i)} school={s} />
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-col items-center gap-3">
          <p className="text-[0.78rem] text-slate-600" aria-live="polite">
            Showing <b className="text-[#0e1f4d]">{shown.length}</b> of{" "}
            <b className="text-[#0e1f4d]">{visible.length}</b> matching schools
          </p>
          {visible.length > shown.length && (
            <Link
              href={`/explore-schools?type=${encodeURIComponent(activeType)}${effectiveBoard ? `&board=${encodeURIComponent(effectiveBoard)}` : ''}`}
              className="btn-shine rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-2.5 text-[0.84rem] font-bold text-[#0e1f4d] transition duration-200 hover:bg-[#0e1f4d] hover:text-white"
            >
              Explore all {visible.length} {effectiveBoard || activeType} schools →
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
