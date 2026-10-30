// 'use client'

// import Link from 'next/link'
// import { useSearchParams } from 'next/navigation'
// import { useMemo } from 'react'
// import { useSchools } from '@/components/schools/SchoolsContext'
// import { featuredSchools, recommendedSchools } from './live'
// import { useHomeSchools } from './useHomeSchools'
// import Reveal from './Reveal'
// import SchoolCard from './SchoolCard'
// import SectionHeading from './SectionHeading'

// export const COLLECTIONS = {
//   featured: { eyebrow: 'Featured', title: 'All featured schools' },
//   recommended: { eyebrow: 'Recommended', title: 'All recommended schools' },
//   boards: { eyebrow: 'Curriculum', title: 'Schools by board' },
//   budget: { eyebrow: 'Refine', title: 'Schools by budget, gender and category' },
// } as const
// export type CollectionKey = keyof typeof COLLECTIONS

// /** Full list behind each home-page section's "See all" button. Filters arrive as ?type=&board=&fee=&gender=&category= */
// export default function CollectionPage({ collection }: Readonly<{ collection: CollectionKey }>) {
//   const listed = useSchools()
//   const all = useHomeSchools()
//   const q = useSearchParams()
//   const type = q.get('type'), board = q.get('board'), fee = q.get('fee'), gender = q.get('gender'), category = q.get('category')

//   const schools = useMemo(() => {
//     if (collection === 'featured') return featuredSchools(listed).filter((s) => !type || s.type === type)
//     if (collection === 'recommended') return recommendedSchools(listed, 500).filter((s) => !type || s.type === type)
//     return all.filter((s) =>
//       (!type || s.type === type) &&
//       (!board || s.board.split(', ').includes(board)) &&
//       (!fee || s.fee === fee) &&
//       (!gender || s.gender === gender) &&
//       (!category || (s.categories?.includes(category as never) ?? false)))
//   }, [collection, listed, all, type, board, fee, gender, category])

//   const meta = COLLECTIONS[collection]
//   const chips = [type, board, fee, gender, category].filter(Boolean) as string[]

//   return (
//     <section className="bg-[#f6f8fc] py-14 md:py-20">
//       <div className="container-x">
//         <Link href={`/${collection === 'budget' ? 'budget' : collection}`} className="text-[0.84rem] font-semibold text-brand hover:underline">← Back to home</Link>
//         <div className="mt-4"><SectionHeading eyebrow={meta.eyebrow} title={meta.title} /></div>
//         <p className="mt-4 text-[0.9rem] text-slate-500">
//           {schools.length} schools {chips.length > 0 && <>· filtered by {chips.map((c) => <span key={c} className="ml-1 rounded-full bg-white px-3 py-1 text-[0.75rem] font-semibold text-[#0e1f4d] shadow-sm">{c}</span>)}</>}
//         </p>
//         {schools.length > 0 ? (
//           <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
//             {schools.map((s, i) => <Reveal key={`${s.id}-${i}`} delay={(i % 3) * 80}><SchoolCard school={s} /></Reveal>)}
//           </div>
//         ) : (
//           <p className="mt-8 rounded-2xl bg-white p-8 text-[0.84rem] text-slate-500">No schools match yet.</p>
//         )}
//       </div>
//     </section>
//   )
// }

"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { featuredSchools, recommendedSchools } from "./live";
import { useHomeSchools } from "./useHomeSchools";
import Reveal from "./Reveal";
import SchoolCard from "./SchoolCard";
import SectionHeading from "./SectionHeading";
import { COLLECTIONS, type CollectionKey } from "./collections";

/** Full list behind each home-page section's "See all" button. Filters arrive as ?type=&board=&fee=&gender=&category= */
export default function CollectionPage({
  collection,
}: Readonly<{ collection: CollectionKey }>) {
  const listed = useSchools();
  const all = useHomeSchools();
  const q = useSearchParams();
  const type = q.get("type"),
    board = q.get("board"),
    fee = q.get("fee"),
    gender = q.get("gender"),
    category = q.get("category");

  const schools = useMemo(() => {
    if (collection === "featured")
      return featuredSchools(listed).filter((s) => !type || s.type === type);
    if (collection === "recommended")
      return recommendedSchools(listed, 500).filter(
        (s) => !type || s.type === type,
      );
    return all.filter(
      (s) =>
        (!type || s.type === type) &&
        (!board || s.board.split(", ").includes(board)) &&
        (!fee || s.fee === fee) &&
        (!gender || s.gender === gender) &&
        (!category || (s.categories?.includes(category as never) ?? false)),
    );
  }, [collection, listed, all, type, board, fee, gender, category]);

  const meta = COLLECTIONS[collection];
  const chips = [type, board, fee, gender, category].filter(
    Boolean,
  ) as string[];

  return (
    <section className="bg-[#f6f8fc] py-14 md:py-20">
      <div className="container-x">
        <Link
          href={`/${collection === "budget" ? "budget" : collection}`}
          className="text-[0.84rem] font-semibold text-brand hover:underline"
        >
          ← Back to home
        </Link>
        <div className="mt-4">
          <SectionHeading eyebrow={meta.eyebrow} title={meta.title} />
        </div>
        <p className="mt-4 text-[0.9rem] text-slate-500">
          {schools.length} schools{" "}
          {chips.length > 0 && (
            <>
              · filtered by{" "}
              {chips.map((c) => (
                <span
                  key={c}
                  className="ml-1 rounded-full bg-white px-3 py-1 text-[0.75rem] font-semibold text-[#0e1f4d] shadow-sm"
                >
                  {c}
                </span>
              ))}
            </>
          )}
        </p>
        {schools.length > 0 ?
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {schools.map((s, i) => (
              <Reveal key={`${s.id}-${i}`} delay={(i % 3) * 80}>
                <SchoolCard school={s} />
              </Reveal>
            ))}
          </div>
        : <p className="mt-8 rounded-2xl bg-white p-8 text-[0.84rem] text-slate-500">
            No schools match yet.
          </p>
        }
      </div>
    </section>
  );
}