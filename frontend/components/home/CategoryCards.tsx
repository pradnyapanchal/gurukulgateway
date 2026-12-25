"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fixMediaUrl } from "@/lib/api";
import { useSchools } from "@/components/schools/SchoolsContext";
import type { ListedType } from "@/components/schools/types";
import CategoryPicker from "./CategoryPicker";
import { CATEGORY_CARDS } from "./data";
import { useHomeSection } from "./SectionHeading";

const CATEGORY_MEDIA: Record<
  "boarding" | "day" | "play",
  { image: string; badge: string; tags: string[]; idx: number }
> = {
  boarding: {
    image:
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1000&q=80",
    badge: "Residential · 24×7 Care",
    tags: ["CBSE · ICSE · IB", "Hostel & Sports", "Verified Fees"],
    idx: 0,
  },
  day: {
    image:
      "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1000&q=80",
    badge: "Nursery – Class 12",
    tags: ["Close to Home", "CBSE · ICSE · State", "Parent Reviews"],
    idx: 1,
  },
  play: {
    image:
      "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80",
    badge: "Early Learning",
    tags: ["Montessori & Playway", "Safe Campus", "Age 2–6 yrs"],
    idx: 2,
  },
};

/** Full-bleed image category cards with content & CTA buttons overlaid, editable from Super Admin. */
export default function CategoryCards() {
  const schools = useSchools();
  const catSec = useHomeSection("categories");
  const [open, setOpen] = useState<(typeof CATEGORY_CARDS)[number] | null>(
    null,
  );
  const [facetTypeCounts, setFacetTypeCounts] = useState<Map<ListedType, number> | null>(null);
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    let active = true;
    fetch("/api/schools/browse?facets=1&limit=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const rows = json?.facets?.groups?.type;
        if (active && Array.isArray(rows) && rows.length > 0) {
          const m = new Map<ListedType, number>();
          for (const [k, n] of rows) {
            if (k && typeof n === "number") m.set(k as ListedType, n);
          }
          setFacetTypeCounts(m);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    if (facetTypeCounts && facetTypeCounts.size > 0) return facetTypeCounts;
    const m = new Map<ListedType, number>();
    for (const s of schools) m.set(s.type, (m.get(s.type) ?? 0) + 1);
    return m;
  }, [facetTypeCounts, schools]);

  const visibleCards = useMemo(
    () => CATEGORY_CARDS.filter((c) => (counts.get(c.type) ?? 0) > 0),
    [counts],
  );

  if (visibleCards.length === 0) return null;

  const gridCols =
    visibleCards.length === 1
      ? "grid-cols-1 max-w-xl"
      : visibleCards.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-3";

  return (
    <>
      <div className={`mt-8 grid auto-rows-fr gap-6 lg:gap-7 ${gridCols}`}>
        {visibleCards.map((c) => {
          const media = CATEGORY_MEDIA[c.art] || CATEGORY_MEDIA.boarding;
          const customItem = catSec?.items?.[media.idx];
          const cardImg = fixMediaUrl(customItem?.imageUrl) || media.image;
          const cardTitle = customItem?.title?.trim() || c.title;
          const cardBadge = customItem?.badge?.trim() || media.badge;
          const cardDesc = customItem?.description?.trim() || c.description;
          const cardTags =
            Array.isArray(customItem?.tags) && customItem.tags.length > 0
              ? customItem.tags.filter((t) => t && t.trim())
              : media.tags;
          const total = counts.get(c.type) ?? 0;
          return (
            <button
              key={c.title}
              type="button"
              onClick={() => setOpen(c)}
              aria-haspopup="dialog"
              className="group relative flex min-h-[340px] sm:min-h-[375px] h-full min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-blue-200/40 bg-[#071538] p-5 sm:p-6 text-left shadow-[0_18px_42px_-16px_rgba(7,21,56,0.45)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_56px_-16px_rgba(29,78,216,0.45)] cursor-pointer"
            >
              {/* Full-bleed Background Campus Photo */}
              <img
                src={cardImg}
                alt={c.title}
                loading="lazy"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
              {/* Multi-stop gradient overlay for crisp text legibility */}
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040d24]/95 via-[#071842]/70 to-[#071842]/35" />

              {/* Top Row: School Count Pill + Category Tag */}
              <span className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[0.78rem] font-bold text-[#0e2257] shadow-md">
                  <span className="h-2 w-2 rounded-full bg-[#f4c430]" />
                  {total.toLocaleString()} schools
                </span>
                <span className="rounded-full border border-white/25 bg-[#0b1f4d]/85 px-3 py-1 text-[0.7rem] font-semibold tracking-wide text-blue-100">
                  {cardBadge}
                </span>
              </span>

              {/* Bottom Content + Action Button on Top of Full Image */}
              <span className="relative z-10 mt-14 flex flex-col">
                <span className="font-serif text-[clamp(1.35rem,1.05rem+0.9vw,1.75rem)] font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(4,12,30,0.7)]">
                  {cardTitle}
                </span>
                <span className="mt-2 block text-[0.9rem] leading-relaxed text-blue-50/90">
                  {cardDesc}
                </span>

                {/* Feature Chips */}
                <span className="mt-3.5 flex flex-wrap gap-2">
                  {cardTags.map((tg) => (
                    <span
                      key={tg}
                      className="rounded-full border border-white/25 bg-[#0b1f4d]/70 px-2.5 py-1 text-[0.72rem] font-semibold text-white"
                    >
                      {tg}
                    </span>
                  ))}
                </span>

                {/* Formal, High-Contrast CTA Button */}
                <span className="mt-5 flex w-full items-center justify-between rounded-xl bg-white px-4 py-2.5 text-[0.875rem] font-bold tracking-wide text-[#0b1c48] shadow-[0_8px_22px_rgba(4,12,30,0.35)] transition-all duration-200 group-hover:bg-[#f4c430] group-hover:text-[#0b1c48]">
                  <span>{c.cta}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eef3ff] text-sm font-bold text-[#1d4ed8] transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#0b1c48] group-hover:text-white">
                    →
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {open && (
        <CategoryPicker type={open.type} accent={open.accent} onClose={close} />
      )}
    </>
  );
}
