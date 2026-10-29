// "use client";

// import { useRouter } from "next/navigation";
// import { useMemo, useState } from "react";
// import SmartSearch, { type SearchPick } from "@/components/search/SmartSearch";
// import { useSchools } from "@/components/schools/SchoolsContext";
// import { exploreUrl } from "@/lib/search";
// import { Arrow, SearchIcon } from "./Icons";
// import Reveal from "./Reveal";

// /** School-type tabs under the heading. "All" searches every type. */
// const TYPES = [
//   { label: "All schools", value: "" },
//   { label: "Boarding", value: "Boarding School" },
//   { label: "Day", value: "Day School" },
//   { label: "Play", value: "Play School" },
// ] as const;

// /** Each quick chip and the address-bar parameter /explore-schools reads for it. */
// const CHIP_PARAMS: Readonly<Record<string, readonly [string, string]>> = {
//   open: ["open", "1"],
//   under6k: ["fee", "under-6k"],
//   cbse: ["board", "CBSE"],
//   intl: ["intl", "1"],
//   rating4: ["rating", "4"],
//   girls: ["gender", "Girls"],
//   partner: ["partner", "1"],
// };

// /**
//  * The home-page search: the smart search box, the school-type tabs and the quick filters
//  * (the box and chips that used to sit on the results page). Everything ends up in the address bar of /explore-schools.
//  */
// export default function SearchCard() {
//   const router = useRouter();
//   const listed = useSchools();
//   const [type, setType] = useState("");
//   const [quick, setQuick] = useState<readonly string[]>([]);

//   const chips = useMemo(
//     () => [
//       {
//         key: "open",
//         label: "Admission open",
//         count: listed.filter((s) => s.admissionsOpen).length,
//       },
//       {
//         key: "under6k",
//         label: "Under ₹6K",
//         count: listed.filter((s) => s.feeMin <= 6000).length,
//       },
//       {
//         key: "cbse",
//         label: "CBSE",
//         count: listed.filter((s) => s.boards.includes("CBSE")).length,
//       },
//       {
//         key: "intl",
//         label: "International",
//         count: listed.filter((s) => s.international).length,
//       },
//       {
//         key: "rating4",
//         label: "4★ & above",
//         count: listed.filter((s) => s.rating >= 4).length,
//       },
//       {
//         key: "girls",
//         label: "Girls only",
//         count: listed.filter((s) => s.gender === "Girls").length,
//       },
//       {
//         key: "partner",
//         label: "Partner schools",
//         count: listed.filter((s) => s.partner).length,
//       },
//     ],
//     [listed],
//   );

//   const toggle = (key: string) =>
//     setQuick((prev) =>
//       prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
//     );

//   /** exploreUrl(...) plus the ticked chips. */
//   const urlWith = (base: Record<string, string>): string => {
//     const url = exploreUrl(base);
//     const extra = new URLSearchParams();
//     for (const k of quick) {
//       const pair = CHIP_PARAMS[k];
//       if (pair) extra.set(pair[0], pair[1]);
//     }
//     const qs = extra.toString();
//     if (!qs) return url;
//     return `${url}${url.includes("?") ? "&" : "?"}${qs}`;
//   };

//   const onPick = (pick: SearchPick) => {
//     if (pick.type === "school") {
//       router.push(`/schools/${encodeURIComponent(pick.slug)}`);
//     } else if (pick.type === "place") {
//       router.push(urlWith({ ...(type ? { type } : {}), ...pick.params }));
//     } else {
//       router.push(
//         urlWith({
//           ...(type ? { type } : {}),
//           ...(pick.q ? { q: pick.q } : {}),
//         }),
//       );
//     }
//   };

//   return (
//     <section id="search" className="relative z-10 -mt-[110px] pb-16">
//       <div className="container-x">
//         <Reveal variant="up">
//           <div className="rounded-3xl bg-white p-4 shadow-[0_30px_70px_rgba(14,34,80,.22)] ring-1 ring-slate-900/5 sm:p-6 md:rounded-[28px] md:p-9">
//             <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
//               <div className="min-w-0">
//                 <p className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-gold">
//                   Search schools
//                 </p>
//                 <h2 className="mt-1 text-h4 font-bold text-[#0e1f4d]">
//                   Find your school
//                 </h2>
//                 <p className="mt-1 max-w-2xl text-[0.82rem] text-slate-500 md:text-[0.88rem]">
//                   Type a school name, locality, city or state. We fix spelling
//                   mistakes and understand Hindi, Marathi, Tamil, Telugu and
//                   other Indian languages.
//                 </p>
//               </div>
//               <div
//                 role="tablist"
//                 aria-label="School type"
//                 className="flex gap-1 rounded-xl bg-slate-100 p-1"
//               >
//                 {TYPES.map((t) => (
//                   <button
//                     key={t.label}
//                     type="button"
//                     role="tab"
//                     aria-selected={type === t.value}
//                     onClick={() => setType(t.value)}
//                     className={`rounded-lg px-3.5 py-1.5 text-[0.8rem] font-semibold transition ${type === t.value ? "bg-white text-brand shadow-sm" : "text-slate-600 hover:text-[#0e1f4d]"}`}
//                   >
//                     {t.label}
//                   </button>
//                 ))}
//               </div>
//             </div>

//             <SmartSearch variant="hero" onPick={onPick} />

//             <div className="mt-5 border-t border-slate-100 pt-5">
//               <div className="mb-2.5 flex items-center justify-between gap-3">
//                 <p className="text-[0.7rem] font-bold uppercase tracking-wider text-slate-500">
//                   Popular filters
//                 </p>
//                 {quick.length > 0 && (
//                   <button
//                     type="button"
//                     onClick={() => setQuick([])}
//                     className="text-[0.8rem] font-semibold text-brand hover:underline"
//                   >
//                     Clear
//                   </button>
//                 )}
//               </div>
//               <div className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible">
//                 {chips.map((c) => {
//                   const on = quick.includes(c.key);
//                   const off = c.count === 0 && !on;
//                   return (
//                     <button
//                       key={c.key}
//                       type="button"
//                       disabled={off}
//                       aria-pressed={on}
//                       onClick={() => toggle(c.key)}
//                       className={`flex shrink-0 items-center gap-2.5 rounded-full border px-4 py-2 text-[0.84rem] font-semibold transition duration-200 active:scale-95 ${
//                         on ?
//                           "border-[#0e1f4d] bg-[#0e1f4d] text-white shadow-md shadow-blue-900/20"
//                         : off ?
//                           "cursor-not-allowed border-slate-200 bg-white/60 text-slate-400"
//                         : "border-slate-200 bg-white text-[#0e1f4d] hover:border-brand hover:bg-blue-50 hover:text-brand"
//                       }`}
//                     >
//                       {c.label}
//                       <span
//                         className={`rounded-full px-2 py-0.5 text-[0.72rem] font-medium tabular-nums ${on ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}
//                       >
//                         {c.count}
//                       </span>
//                     </button>
//                   );
//                 })}
//               </div>

//               {quick.length > 0 && (
//                 <button
//                   type="button"
//                   onClick={() => router.push(urlWith(type ? { type } : {}))}
//                   className="mt-4 inline-flex items-center gap-3 rounded-xl bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] btn-shine px-6 py-3 text-[0.9375rem] font-bold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98]"
//                 >
//                   <SearchIcon className="h-5 w-5" />
//                   Show schools with these filters <Arrow />
//                 </button>
//               )}
//             </div>

//             <p className="mt-4 text-center text-[0.78rem] text-slate-500 md:text-left">
//               Try “Doon School”, “banglore”, “Koramangala” or “दिल्ली”
//             </p>
//           </div>
//         </Reveal>
//       </div>
//     </section>
//   );
// }

"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import SmartSearch, { type SearchPick } from "@/components/search/SmartSearch";
import { useSchools } from "@/components/schools/SchoolsContext";
import { exploreUrl } from "@/lib/search";
import { Arrow, SearchIcon } from "./Icons";
import Reveal from "./Reveal";

/** School-type tabs under the heading. "All" searches every type. */
const TYPES = [
  { label: "All schools", value: "" },
  { label: "Boarding", value: "Boarding School" },
  { label: "Day", value: "Day School" },
  { label: "Play", value: "Play School" },
] as const;

/** Each quick chip and the address-bar parameter /explore-schools reads for it. */
const CHIP_PARAMS: Readonly<Record<string, readonly [string, string]>> = {
  open: ["open", "1"],
  under6k: ["fee", "under-6k"],
  cbse: ["board", "CBSE"],
  intl: ["intl", "1"],
  rating4: ["rating", "4"],
  girls: ["gender", "Girls"],
  partner: ["partner", "1"],
};

/**
 * The home-page search: the smart search box, the school-type tabs and the quick filters
 * (the box and chips that used to sit on the results page). Everything ends up in the address bar of /explore-schools.
 */
export default function SearchCard() {
  const router = useRouter();
  const listed = useSchools();
  const [type, setType] = useState("");
  const [quick, setQuick] = useState<readonly string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const chips = useMemo(
    () => [
      {
        key: "open",
        label: "Admission open",
        count: listed.filter((s) => s.admissionsOpen).length,
      },
      {
        key: "under6k",
        label: "Under ₹6K",
        count: listed.filter((s) => s.feeMin <= 6000).length,
      },
      {
        key: "cbse",
        label: "CBSE",
        count: listed.filter((s) => s.boards.includes("CBSE")).length,
      },
      {
        key: "intl",
        label: "International",
        count: listed.filter((s) => s.international).length,
      },
      {
        key: "rating4",
        label: "4★ & above",
        count: listed.filter((s) => s.rating >= 4).length,
      },
      {
        key: "girls",
        label: "Girls only",
        count: listed.filter((s) => s.gender === "Girls").length,
      },
      {
        key: "partner",
        label: "Partner schools",
        count: listed.filter((s) => s.partner).length,
      },
    ],
    [listed],
  );

  const toggle = (key: string) =>
    setQuick((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  /** exploreUrl(...) plus the ticked chips. */
  const urlWith = (base: Record<string, string>): string => {
    const url = exploreUrl(base);
    const extra = new URLSearchParams();
    for (const k of quick) {
      const pair = CHIP_PARAMS[k];
      if (pair) extra.set(pair[0], pair[1]);
    }
    const qs = extra.toString();
    if (!qs) return url;
    return `${url}${url.includes("?") ? "&" : "?"}${qs}`;
  };

  const onPick = (pick: SearchPick) => {
    if (pick.type === "school") {
      router.push(`/schools/${encodeURIComponent(pick.slug)}`);
    } else if (pick.type === "place") {
      router.push(urlWith({ ...(type ? { type } : {}), ...pick.params }));
    } else {
      router.push(
        urlWith({
          ...(type ? { type } : {}),
          ...(pick.q ? { q: pick.q } : {}),
        }),
      );
    }
  };

  return (
    <section id="search" className="relative z-10 -mt-[110px] pb-16">
      <div className="container-x">
        <Reveal variant="up">
          <div className="mx-auto w-full max-w-4xl rounded-2xl bg-white p-4 shadow-[0_24px_56px_rgba(14,34,80,.20)] ring-1 ring-slate-900/5 sm:p-5 md:rounded-3xl md:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <h2 className="text-[1.05rem] font-bold leading-tight text-[#0e1f4d] md:text-[1.15rem]">
                  Find your school
                </h2>
                <p className="mt-0.5 text-[0.76rem] text-slate-500">
                  School, locality, city or state, in any language.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div
                  role="tablist"
                  aria-label="School type"
                  className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5"
                >
                  {TYPES.map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      role="tab"
                      aria-selected={type === t.value}
                      onClick={() => setType(t.value)}
                      className={`rounded-md px-2.5 py-1 text-[0.76rem] font-semibold transition ${type === t.value ? "bg-white text-brand shadow-sm" : "text-slate-600 hover:text-[#0e1f4d]"}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-expanded={showFilters}
                  onClick={() => setShowFilters((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.76rem] font-semibold transition ${showFilters || quick.length > 0 ? "border-[#0e1f4d] text-[#0e1f4d]" : "border-slate-200 text-slate-600 hover:border-brand hover:text-brand"}`}
                >
                  Filters{quick.length > 0 ? ` (${quick.length})` : ""}
                  <svg
                    className={`h-3 w-3 transition-transform ${showFilters ? "rotate-180" : ""}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden="true"
                  >
                    <path
                      d="m6 9 6 6 6-6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Compact search box: smaller text and button at every width (overrides the hero size from outside). */}
            <div className="[&_button]:!h-9 [&_button]:!rounded-lg [&_button]:!px-4 [&_button]:!text-[0.82rem] [&_input]:!text-[0.9rem] [&_svg]:!h-4 [&_svg]:!w-4 sm:[&_input]:!text-[0.95rem]">
              <SmartSearch variant="hero" onPick={onPick} />
            </div>

            {showFilters && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="mb-2.5 flex items-center justify-between gap-3">
                  <p className="text-[0.7rem] font-bold uppercase tracking-wider text-slate-500">
                    Popular filters
                  </p>
                  {quick.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuick([])}
                      className="text-[0.8rem] font-semibold text-brand hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible">
                  {chips.map((c) => {
                    const on = quick.includes(c.key);
                    const off = c.count === 0 && !on;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        disabled={off}
                        aria-pressed={on}
                        onClick={() => toggle(c.key)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[0.78rem] font-medium transition duration-150 active:scale-95 ${
                          on ? "border-[#0e1f4d] bg-[#0e1f4d] text-white"
                          : off ?
                            "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                          : "border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand"
                        }`}
                      >
                        {c.label}
                        <span
                          className={`text-[0.7rem] tabular-nums ${on ? "text-white/70" : "text-slate-400"}`}
                        >
                          {c.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {quick.length > 0 && (
                  <button
                    type="button"
                    onClick={() => router.push(urlWith(type ? { type } : {}))}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1d4ed8] px-4 py-2 text-[0.82rem] font-semibold text-white transition hover:bg-[#1a44c2] active:scale-[0.98]"
                  >
                    <SearchIcon className="h-4 w-4" />
                    Show schools with these filters <Arrow />
                  </button>
                )}
                <p className="mt-3 text-center text-[0.78rem] text-slate-500 md:text-left">
                  Try “Doon School”, “banglore”, “Koramangala” or “दिल्ली”
                </p>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}