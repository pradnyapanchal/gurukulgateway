// 'use client'

// import Link from 'next/link'
// import { useMemo, useState } from 'react'
// import { useSchools } from '@/components/schools/SchoolsContext'
// import { TYPE_FILTERS } from './data'
// import { boardCounts } from './live'
// import { useHomeSchools } from './useHomeSchools'
// import Reveal from './Reveal'
// import SectionHeading from './SectionHeading'
// import SchoolCard from './SchoolCard'
// import type { TypeFilter } from './types'

// const HOME_LIMIT = 4

// export default function BoardSchools() {
//   const listed = useSchools()
//   const SCHOOLS = useHomeSchools()
//   const BOARDS = useMemo(() => boardCounts(listed), [listed])
//   const TOTAL_SCHOOLS = listed.length
//   const [type, setType] = useState<TypeFilter>('All School Types')
//   const [board, setBoard] = useState<string | null>(null)

//   const visible = SCHOOLS.filter((s) => (type === 'All School Types' || s.type === type) && (board === null || s.board.split(', ').includes(board)))
//   const shown = visible.slice(0, HOME_LIMIT)
//   const params = new URLSearchParams()
//   if (type !== 'All School Types') params.set('type', type)
//   if (board) params.set('board', board)
//   const qs = params.toString()

//   return (
//     <section id="boards" className="bg-[#f6f8fc] py-14 md:py-20">
//       <div className="container-x">
//         <SectionHeading eyebrow="Curriculum" title="Find schools by board" />
//         <p className="mt-6 text-[0.9375rem] text-slate-500">Filter schools by the curriculum that fits your child.</p>

//         <div className="mt-2 flex flex-wrap items-center gap-3" role="group" aria-label="School type">
//           <span className="mr-1 text-[0.8rem] font-semibold text-[#0e1f4d]">School type</span>
//           {TYPE_FILTERS.map((t) => (
//             <button
//               key={t}
//               type="button"
//               aria-pressed={type === t}
//               onClick={() => setType(t)}
//               className="pill px-5 py-2 text-[0.8rem] font-semibold"
//             >
//               {t}
//             </button>
//           ))}
//         </div>

//         <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-6">
//           {BOARDS.map((b, i) => (
//             <Reveal key={b.name} delay={i * 70} variant="zoom">
//             <button
//               type="button"
//               aria-pressed={board === b.name}
//               onClick={() => setBoard((cur) => (cur === b.name ? null : b.name))}
//               className={`w-full rounded-[18px] bg-white px-4 py-4 text-left shadow-[0_6px_24px_rgba(14,34,80,.08)] ring-2 transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(14,34,80,.14)] active:scale-95 ${board === b.name ? 'ring-brand' : 'ring-transparent'}`}
//             >
//               <p className="text-h4 font-bold tracking-tight text-[#0e1f4d]">{b.name}</p>
//               <p className="mt-2 text-[0.8rem] text-slate-500">{b.count} schools</p>
//             </button>
//             </Reveal>
//           ))}
//         </div>

//         <h3 className="mt-10 text-h4 font-bold text-[#0e1f4d]">
//           Schools <span className="text-[0.84rem] font-medium text-slate-500">({TOTAL_SCHOOLS})</span>
//         </h3>

//         {shown.length > 0 ? (
//           <div className="mt-6 grid gap-5 md:grid-cols-2 lg:gap-5 xl:grid-cols-3">
//             {shown.map((s, i) => <Reveal key={s.id} delay={(i % 3) * 100}><SchoolCard school={s} /></Reveal>)}
//           </div>
//         ) : (
//           <p className="mt-6 rounded-2xl bg-white p-8 text-[0.84rem] text-slate-500">No schools match this filter yet. Try another board or school type.</p>
//         )}

//         <div className="mt-8 flex flex-col items-center gap-4">
//           <p className="text-[0.78rem] text-slate-500" aria-live="polite">
//             Showing <b className="text-[#0e1f4d]">{shown.length}</b> of <b className="text-[#0e1f4d]">{visible.length}</b> schools
//           </p>
//           {visible.length > shown.length && (
//             <Link href={`/browse/boards${qs ? `?${qs}` : ''}`} className="btn-shine rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-3 text-[0.84rem] font-semibold text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e1f4d] hover:text-white">
//               See all {visible.length} schools →
//             </Link>
//           )}
//         </div>
//       </div>
//     </section>
//   )
// }

"use client";

import Link from "next/link";
import { buildScopedUrl } from "@/lib/scope";
import { useMemo, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { TYPE_FILTERS } from "./data";
import { boardCounts } from "./live";
import { useHomeSchools } from "./useHomeSchools";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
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
  const SCHOOLS = useHomeSchools();
  const BOARDS = useMemo(() => boardCounts(listed), [listed]);
  const TOTAL_SCHOOLS = listed.length;
  const [type, setType] = useState<TypeFilter>("Boarding School");
  const [board, setBoard] = useState<string | null>(null);

  const visible = SCHOOLS.filter(
    (s) =>
      s.type === type &&
      (board === null || s.board.split(", ").includes(board)),
  );
  const shown = visible.slice(0, HOME_LIMIT);

  // Scoped page: type (+ board when one is picked). Built by the shared helper.
  const scopedHref = buildScopedUrl({ type, ...(board ? { board } : {}) });

  return (
    <section id="boards" className="bg-[#f6f8fc] py-14 md:py-20">
      <div className="container-x">
        <SectionHeading eyebrow="Curriculum" title="Find schools by board" />
        <p className="mt-6 text-[0.9375rem] text-slate-500">
          Filter schools by the curriculum that fits your child.
        </p>

        <div
          className="mt-2 flex flex-wrap items-center gap-3"
          role="group"
          aria-label="School type"
        >
          <span className="mr-1 text-[0.8rem] font-semibold text-[#0e1f4d]">
            School type
          </span>
          {TYPE_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className="pill px-5 py-2 text-[0.8rem] font-semibold"
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-6">
          {BOARDS.map((b, i) => (
            <Reveal key={b.name || `board-${i}`} delay={i * 70} variant="zoom">
              <button
                type="button"
                aria-pressed={board === b.name}
                onClick={() =>
                  setBoard((cur) => (cur === b.name ? null : b.name))
                }
                className={`w-full rounded-[18px] bg-white px-4 py-4 text-left shadow-[0_6px_24px_rgba(14,34,80,.08)] ring-2 transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(14,34,80,.14)] active:scale-95 ${
                  board === b.name ? "ring-brand" : "ring-transparent"
                }`}
              >
                <p className="text-h4 font-bold tracking-tight text-[#0e1f4d]">
                  {b.name}
                </p>
                <p className="mt-2 text-[0.8rem] text-slate-500">
                  {b.count} schools
                </p>
              </button>
            </Reveal>
          ))}
        </div>

        <h3 className="mt-10 text-h4 font-bold text-[#0e1f4d]">
          Schools{" "}
          <span className="text-[0.84rem] font-medium text-slate-500">
            ({TOTAL_SCHOOLS})
          </span>
        </h3>

        {shown.length > 0 ?
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {shown.map((s, i) => (
              <Reveal key={keyOf(s, i)} delay={(i % 3) * 100}>
                <SchoolCard school={s} />
              </Reveal>
            ))}
          </div>
        : <p className="mt-6 rounded-2xl bg-white p-8 text-[0.84rem] text-slate-500">
            No schools match this filter yet. Try another board or school type.
          </p>
        }

        <div className="mt-8 flex flex-col items-center gap-4">
          <p className="text-[0.78rem] text-slate-500" aria-live="polite">
            Showing <b className="text-[#0e1f4d]">{shown.length}</b> of{" "}
            <b className="text-[#0e1f4d]">{visible.length}</b> schools
          </p>
          {visible.length > shown.length && (
            <Link
              href={scopedHref}
              className="btn-shine rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-3 text-[0.84rem] font-semibold text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e1f4d] hover:text-white"
            >
              See all {visible.length} schools →
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
