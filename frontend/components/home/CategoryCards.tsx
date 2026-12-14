"use client";
import { useCallback, useMemo, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import type { ListedType } from "@/components/schools/types";
import CategoryPicker from "./CategoryPicker";
import { CATEGORY_CARDS } from "./data";

const CATEGORY_MEDIA: Record<
  "boarding" | "day" | "play",
  { image: string; badge: string; tags: string[]; grad: string }
> = {
  boarding: {
    image:
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1000&q=80",
    badge: "Residential · 24×7 Care",
    tags: ["CBSE · ICSE · IB", "Hostel & Sports", "Verified Fees"],
    grad: "from-[#0b1f4d]/85 via-[#0d2768]/35 to-transparent",
  },
  day: {
    image:
      "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1000&q=80",
    badge: "Nursery – Class 12",
    tags: ["Close to Home", "CBSE · ICSE · State", "Parent Reviews"],
    grad: "from-[#0d2461]/85 via-[#173b94]/35 to-transparent",
  },
  play: {
    image:
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1000&q=80",
    badge: "Early Learning",
    tags: ["Montessori & Playway", "Safe Campus", "Age 2–6 yrs"],
    grad: "from-[#10285e]/85 via-[#1d4ed8]/30 to-transparent",
  },
};

/** Premium category cards with curated campus photography matching Gurukul Gateway's navy + gold + royal-blue theme. */
export default function CategoryCards() {
  const schools = useSchools();
  const [open, setOpen] = useState<(typeof CATEGORY_CARDS)[number] | null>(
    null,
  );
  const close = useCallback(() => setOpen(null), []);
  const counts = useMemo(() => {
    const m = new Map<ListedType, number>();
    for (const s of schools) m.set(s.type, (m.get(s.type) ?? 0) + 1);
    return m;
  }, [schools]);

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
          const total = counts.get(c.type) ?? 0;
          return (
            <button
              key={c.title}
              type="button"
              onClick={() => setOpen(c)}
              aria-haspopup="dialog"
              className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-blue-100/90 bg-white text-left shadow-[0_14px_38px_-18px_rgba(14,34,80,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300/80 hover:shadow-[0_24px_50px_-18px_rgba(29,78,216,0.28)]"
            >
              {/* Top Campus Photography Header */}
              <span className="relative block aspect-[16/9] w-full shrink-0 overflow-hidden bg-[#0e2257]">
                <img
                  src={media.image}
                  alt={c.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <span
                  className={`pointer-events-none absolute inset-0 bg-linear-to-t ${media.grad}`}
                />
                {/* School Count Pill */}
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[0.78rem] font-bold text-[#0e2257] shadow-md backdrop-blur-sm">
                  <span className="h-2 w-2 rounded-full bg-[#f4c430]" />
                  {total.toLocaleString()} schools
                </span>
                {/* Subtle Category Tag */}
                <span className="absolute right-4 top-4 rounded-full border border-white/25 bg-[#0b1f4d]/75 px-3 py-1 text-[0.7rem] font-semibold tracking-wide text-blue-100 backdrop-blur-md">
                  {media.badge}
                </span>
                {/* Title Overlay Strip at Bottom of Image for Clean Editorial Depth */}
                <span className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-2">
                  <span className="font-serif text-[clamp(1.25rem,1rem+0.8vw,1.6rem)] font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(4,12,30,0.65)]">
                    {c.title}
                  </span>
                </span>
              </span>

              {/* Clean Card Body */}
              <span className="flex flex-1 flex-col px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
                <span className="block text-[0.9rem] leading-relaxed text-slate-600">
                  {c.description}
                </span>

                {/* Feature Chips */}
                <span className="mt-3.5 flex flex-wrap gap-2">
                  {media.tags.map((tg) => (
                    <span
                      key={tg}
                      className="rounded-full border border-blue-100 bg-[#f0f5ff] px-2.5 py-1 text-[0.72rem] font-semibold text-[#1d3f8a]"
                    >
                      {tg}
                    </span>
                  ))}
                </span>

                {/* Bottom CTA Row */}
                <span className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-[0.88rem] font-bold text-[#1d4ed8]">
                  <span>{c.cta}</span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#eef4ff] text-[#1d4ed8] transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#1d4ed8] group-hover:text-white">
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
