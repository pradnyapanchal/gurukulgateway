"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { buildScopedUrl } from "@/lib/scope";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useCity } from "./CityContext";
import { OTHER_CITY_LIST, POPULAR_CITY_LIST, type CityInfo } from "./cities";

/** Faint skyline drawn at the bottom of every city badge. */
function Skyline({ className = "" }: Readonly<{ className?: string }>) {
  return (
    <svg
      className={className}
      viewBox="0 0 80 28"
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="currentColor"
    >
      <path d="M0 28V18h6v-5h5v7h5V9h6v11h4v-6h6V6h5v14h5v-8h6v6h5v-4h7v14Z" />
    </svg>
  );
}

function CityBadge({
  city,
  size = "md",
}: Readonly<{ city: CityInfo; size?: "md" | "lg" }>) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25)] ${size === "lg" ? "h-14 w-14" : "h-11 w-11"}`}
      style={{
        backgroundImage: `linear-gradient(145deg, ${city.from}, ${city.to})`,
      }}
      aria-hidden="true"
    >
      <Skyline className="absolute inset-x-0 bottom-0 h-1/2 w-full text-white/15" />
      <span className="relative text-[0.8rem] font-bold tracking-[0.08em]">
        {city.code}
      </span>
    </span>
  );
}

function Check() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      aria-hidden="true"
    >
      <path
        d="m5 12.5 4.500 4.500L19 7.500"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function CityPicker() {
  const { city, setCity, pickerOpen, closePicker } = useCity();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Open: remember what had focus, lock page scroll, focus the search box. Close: undo all three.
  useEffect(() => {
    if (!pickerOpen) return undefined;
    returnFocus.current =
      document.activeElement instanceof HTMLElement ?
        document.activeElement
      : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePicker();
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      setQuery("");
      returnFocus.current?.focus();
    };
  }, [pickerOpen, closePicker]);

  const q = query.trim().toLowerCase();
  const popular = useMemo(
    () =>
      POPULAR_CITY_LIST.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.state.toLowerCase().includes(q),
      ),
    [q],
  );
  const others = useMemo(
    () =>
      OTHER_CITY_LIST.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.state.toLowerCase().includes(q),
      ),
    [q],
  );
  // Without a search the picker shows a short list so it fits without scrolling; searching reveals every city.
  const OTHERS_SHOWN = 10;
  const shownOthers = q ? others : others.slice(0, OTHERS_SHOWN);
  const hiddenCount = q ? 0 : others.length - shownOthers.length;
  const nothing = popular.length === 0 && others.length === 0;
  const current = POPULAR_CITY_LIST.find((c) => c.name === city);

  if (!pickerOpen) return null;

  const choose = (name: string) => {
    setCity(name);
    closePicker();
    router.push(buildScopedUrl({ city: name }));
  };

  return (
    <div
      className="fixed inset-0 z-100 grid place-items-end bg-[#050d26]/70 backdrop-blur-sm sm:place-items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && closePicker()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[92vh] w-full max-w-[980px] animate-dropdown flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_40px_90px_rgba(5,13,38,.5)] sm:rounded-3xl lg:flex-row"
      >
        {/* Brand panel */}
        <aside className="relative hidden w-[300px] shrink-0 flex-col overflow-hidden bg-linear-to-br from-[#0d2152] via-[#112c7a] to-[#1a43b8] p-8 text-white lg:flex">
          <div className="absolute -right-10 top-24 h-44 w-44 rounded-full bg-gold/25 blur-2xl" />
          <span className="grid h-12 w-[150px] place-items-center rounded-xl bg-white px-3">
            <Image
              src="/gurukullogo.png"
              alt="Gurukul Gateway"
              width={150}
              height={40}
              style={{ width: 'auto', height: 'auto' }}
              className="h-8 w-auto object-contain"
            />
          </span>
          <h2 className="mt-8 text-[1.6rem] font-bold leading-tight">
            Find schools and news near you
          </h2>
          <p className="mt-3 text-[0.875rem] leading-relaxed text-white/75">
            Pick your city and we will tailor school news, admission dates and
            fee guides to it.
          </p>
          <div className="mt-auto">
            {city ?
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white/60">
                  Current city
                </p>
                <div className="mt-2 flex items-center gap-3">
                  {current ?
                    <CityBadge city={current} />
                  : null}
                  <p className="text-[1.05rem] font-semibold">{city}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCity(null);
                    closePicker();
                  }}
                  className="mt-3 text-[0.8rem] font-semibold text-gold underline-offset-4 hover:underline"
                >
                  Clear selection
                </button>
              </div>
            : <p className="text-[0.8rem] text-white/60">
                No city selected. You are seeing national updates.
              </p>
            }
          </div>
          <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full text-white/[0.06]" />
        </aside>

        {/* Picker */}
        <div className="flex min-h-0 flex-1 flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <div>
              <h2 id={titleId} className="text-h3 font-bold text-[#0e1f4d]">
                Choose your city
              </h2>
              <p className="mt-1 text-[0.84rem] text-slate-500">
                Schools and news will be shown for the city you select.
              </p>
            </div>
            <button
              type="button"
              onClick={closePicker}
              aria-label="Close"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-[#0e1f4d] active:scale-90"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div className="px-5 pt-4 sm:px-8">
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10">
              <svg
                className="h-[18px] w-[18px] shrink-0 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.500-3.500" strokeLinecap="round" />
              </svg>
              <span className="sr-only">Search cities</span>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  const first = popular[0]?.name ?? others[0]?.name;
                  if (first) choose(first);
                }}
                placeholder="Search city or state"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-[0.9375rem] text-[#0e1f4d] outline-hidden placeholder:text-slate-400"
              />
            </label>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4 [scrollbar-width:none] sm:px-8 [&::-webkit-scrollbar]:hidden">
            {popular.length > 0 && (
              <section aria-label="Popular cities">
                <h3 className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Popular cities
                </h3>
                <ul className="mt-3 grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-3">
                  {popular.map((c) => {
                    const selected = c.name === city;
                    return (
                      <li key={c.name}>
                        <button
                          type="button"
                          onClick={() => choose(c.name)}
                          aria-pressed={selected}
                          className={`group flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_26px_rgba(14,34,80,.12)] active:scale-[0.98] ${selected ? "border-brand bg-blue-50/60 ring-2 ring-brand/20" : "border-slate-200 bg-white hover:border-brand/40"}`}
                        >
                          <CityBadge city={c} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[0.9375rem] font-semibold text-[#0e1f4d]">
                              {c.name}
                            </span>
                            <span className="block truncate text-[0.75rem] text-slate-500">
                              {c.state}
                            </span>
                          </span>
                          {selected && (
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-white">
                              <Check />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {others.length > 0 && (
              <section
                aria-label="Other cities"
                className={popular.length > 0 ? "mt-5" : ""}
              >
                <h3 className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Other cities
                </h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {shownOthers.map((c) => {
                    const selected = c.name === city;
                    return (
                      <li key={c.name}>
                        <button
                          type="button"
                          onClick={() => choose(c.name)}
                          aria-pressed={selected}
                          title={c.state}
                          className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-[0.84rem] font-medium transition duration-150 active:scale-95 ${selected ? "border-brand bg-brand text-white" : "border-slate-200 bg-white text-[#0e1f4d] hover:border-brand hover:bg-blue-50 hover:text-brand"}`}
                        >
                          {selected && <Check />}
                          {c.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {hiddenCount > 0 && (
                  <p className="mt-3 text-[0.78rem] text-slate-500">
                    Not listed? Search above to find {hiddenCount} more cities.
                  </p>
                )}
              </section>
            )}

            {nothing && (
              <div className="grid place-items-center py-14 text-center">
                <p className="text-[1rem] font-semibold text-[#0e1f4d]">
                  No city found for &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1 text-[0.84rem] text-slate-500">
                  Check the spelling or try a nearby city.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
