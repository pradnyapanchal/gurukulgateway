"use client";
import { useCallback, useMemo, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import type { ListedType } from "@/components/schools/types";
import { BoardingArt, DayArt, PlayArt } from "./CategoryArt";
import CategoryPicker from "./CategoryPicker";
import { CATEGORY_CARDS } from "./data";

const ART = { boarding: BoardingArt, day: DayArt, play: PlayArt } as const;

/** The three category cards. All cards are the same height at every screen width: the grid rows stretch, the picture keeps one
 *  fixed ratio (so it scales smoothly instead of jumping between heights) and the link row sits at the bottom of every card. */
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

  return (
    <>
      <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-3 lg:gap-7">
        {visibleCards.map((c) => {
          const Art = ART[c.art];
          return (
            <button
              key={c.title}
              type="button"
              onClick={() => setOpen(c)}
              aria-haspopup="dialog"
              className="group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white text-left shadow-[0_6px_24px_rgba(14,34,80,.06)] transition-shadow duration-200 hover:shadow-[0_18px_36px_rgba(14,34,80,.14)]"
            >
              <span
                className="relative block aspect-[466/260] w-full shrink-0 overflow-hidden"
                style={{
                  backgroundImage: `linear-gradient(180deg, ${c.skyTop}, ${c.skyBottom})`,
                }}
              >
                <Art />
                <span
                  className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[clamp(0.7rem,0.66rem+0.2vw,0.8rem)] font-bold sm:left-4 sm:top-4"
                  style={{ color: c.accent }}
                >
                  {counts.get(c.type) ?? 0} schools
                </span>
              </span>
              <span className="flex flex-1 flex-col px-[clamp(1rem,2vw,1.5rem)] pb-[clamp(1rem,2vw,1.5rem)] pt-[clamp(0.9rem,1.6vw,1.25rem)]">
                <span className="block text-[clamp(1.15rem,0.95rem+0.8vw,1.45rem)] font-bold leading-tight tracking-tight text-[#0e1f4d]">
                  {c.title}
                </span>
                <span className="mt-2 block text-[clamp(0.82rem,0.78rem+0.2vw,0.95rem)] text-slate-500">
                  {c.description}
                </span>
                <span
                  className="mt-auto flex items-center gap-3 pt-4 text-[clamp(0.82rem,0.78rem+0.2vw,0.95rem)] font-semibold"
                  style={{ color: c.accent }}
                >
                  {c.cta}
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:translate-x-1.5"
                    style={{ backgroundColor: c.tint }}
                  >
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
