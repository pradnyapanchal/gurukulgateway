'use client'

import Link from 'next/link'
import { profileHrefByName } from '@/components/schools/profile'
import { useSchools } from '@/components/schools/SchoolsContext'
import { Arrow, Pin } from './Icons'
import type { School } from './types'

const FALLBACK = 'linear-gradient(135deg, #1b1f7a 0%, #123070 100%)'
/** Clear at the top so the photo shows, dark at the bottom so the details are readable. */
const SHADE = 'linear-gradient(to top, rgba(6,14,36,.94) 0%, rgba(6,14,36,.72) 34%, rgba(6,14,36,.1) 62%, rgba(6,14,36,.15) 100%)'

/** Photo card: full-size school photo (zooms slowly on hover) with a frosted details panel on the lower part. */
export default function SchoolCard({ school }: Readonly<{ school: School }>) {
  const schools = useSchools()
  const href = profileHrefByName(schools, school.name)
  const rating = Number.parseFloat(school.rating)
  const hasRating = Number.isFinite(rating) && rating > 0
  const cleanImage = school.image ? school.image.replace('gurukul-backend.onrender.com', 'gurukul-backend-0scx.onrender.com') : undefined
  const photo = cleanImage ? `url(${cleanImage}) center / cover, ${FALLBACK}` : FALLBACK

  return (
    <article className="group relative aspect-[4/3.9] overflow-hidden rounded-3xl bg-[#0e1f4d] text-white shadow-[0_8px_24px_rgba(14,34,80,.18)] ring-1 ring-black/5 transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(14,34,80,.32)]">
      <div aria-hidden="true" className="absolute inset-0 scale-105 transition-transform duration-700 ease-out group-hover:scale-[1.1]" style={{ background: photo }} />
      <div aria-hidden="true" className="absolute inset-0" style={{ background: SHADE }} />

      <div className="relative flex h-full flex-col justify-between p-4">
        <span className="flex w-fit items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[0.72rem] font-semibold text-[#0e1f4d] shadow-md">
          <span className="text-[#f59e0b]" aria-hidden="true">★</span>{school.badge}
        </span>

        <div>
          <h3 className="line-clamp-2 text-[1.15rem] font-bold leading-tight tracking-tight">{school.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 truncate text-[0.8rem] text-white/85"><Pin className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" /><span className="truncate">{school.place}</span></p>

          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-white/20 pt-3 text-[0.72rem]">
            <div className="min-w-0"><dt className="text-white/70">Rating</dt><dd className="mt-0.5 truncate text-[0.86rem] font-semibold">{hasRating ? <><span className="text-[#fbbf24]">★</span> {rating.toFixed(1)}</> : 'New'}</dd></div>
            <div className="min-w-0 border-l border-white/20 pl-3"><dt className="text-white/70">Classes</dt><dd className="mt-0.5 truncate text-[0.86rem] font-semibold">{school.classes}</dd></div>
            <div className="min-w-0 border-l border-white/20 pl-3"><dt className="text-white/70">Board</dt><dd className="mt-0.5 truncate text-[0.86rem] font-semibold">{school.board}</dd></div>
          </dl>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href={`${href}#admissions`} className="btn-shine flex items-center justify-center gap-1 rounded-full bg-[#2b4fd8] py-2.5 text-[0.8rem] font-semibold transition hover:bg-[#2340b8] active:scale-[0.97]">Enquire now <Arrow className="h-3.5 w-3.5" /></Link>
            <Link href={href} className="flex items-center justify-center gap-1 rounded-full bg-[#f59e0b] py-2.5 text-[0.8rem] font-semibold text-white transition hover:bg-[#d98a06] active:scale-[0.97]">View profile ↗</Link>
          </div>
        </div>
      </div>
    </article>
  )
}
