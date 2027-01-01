'use client'

import Link from 'next/link'
import { useState } from 'react'
import { fixMediaUrl } from '@/lib/api'
import { profileHrefByName } from '@/components/schools/profile'
import { useSchools } from '@/components/schools/SchoolsContext'
import { Arrow, Pin } from './Icons'
import type { School } from './types'
import SaveShareButtons from '@/components/common/SaveShareButtons'

const FALLBACK = 'linear-gradient(135deg, #1b1f7a 0%, #123070 100%)'
/** Clear at the top so the photo shows, dark at the bottom so the details are readable. */
const SHADE = 'linear-gradient(to top, rgba(6,14,36,.96) 0%, rgba(6,14,36,.85) 36%, rgba(6,14,36,.28) 68%, rgba(6,14,36,.08) 100%)'

/** Photo card: full-size school photo (zooms slowly on hover) with a frosted details panel on the lower part. */
export default function SchoolCard({
  school,
  onEnquire,
}: Readonly<{ school: School; onEnquire?: (school: School) => void }>) {
  const schools = useSchools()
  const [imgFailed, setImgFailed] = useState(false)
  const href = profileHrefByName(schools, school.name)
  const cleanImage = fixMediaUrl(school.image)

  return (
    <article className="group relative aspect-[4/4.3] sm:aspect-[4/4] md:aspect-[4/3.9] min-h-[350px] sm:min-h-0 overflow-hidden rounded-3xl bg-[#0e1f4d] text-white shadow-[0_8px_24px_rgba(14,34,80,.18)] ring-1 ring-black/5 transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(14,34,80,.32)]">
      <div aria-hidden="true" className="absolute inset-0" style={{ background: FALLBACK }} />
      {cleanImage && !imgFailed ? (
        <img
          src={cleanImage}
          alt={school.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-105 transition-transform duration-700 ease-out group-hover:scale-[1.1]"
        />
      ) : (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-10 flex justify-center opacity-20 select-none">
          <span className="font-serif text-6xl font-black tracking-widest text-white">
            {school.logo || school.name.slice(0, 2).toUpperCase()}
          </span>
        </div>
      )}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: SHADE }} />

      <div className="relative flex h-full flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between w-full z-10">
          <span className="flex w-fit items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[0.72rem] font-bold text-[#0e1f4d] shadow-md">
            <span className="text-[#f59e0b]" aria-hidden="true">★</span>{String(school.badge || '').replace(/^★\s*/, '').trim() || 'Featured'}
          </span>
          <SaveShareButtons
            schoolId={school.id}
            schoolName={school.name}
            schoolCity={school.place}
            url={typeof window !== 'undefined' ? `${window.location.origin}${href}` : href}
            variant="card"
            size="sm"
          />
        </div>

        <div>
          <h3 className="line-clamp-2 text-[1.1rem] sm:text-[1.18rem] font-bold leading-snug tracking-tight text-white">{school.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 truncate text-[0.78rem] sm:text-[0.8rem] text-white/85">
            <Pin className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
            <span className="truncate">{school.place}</span>
          </p>

          <dl className="mt-3 grid grid-cols-3 divide-x divide-white/20 border-t border-white/20 pt-2.5 sm:pt-3 text-[0.72rem]">
            <div className="min-w-0 pr-2">
              <dt className="text-white/70 text-[0.66rem] sm:text-[0.7rem] uppercase tracking-wider font-medium">Rating</dt>
              <dd className="mt-0.5 truncate text-[0.84rem] sm:text-[0.88rem] font-bold text-white">
                {Number(school.rating) > 0 ? (
                  <span>★ {Number(school.rating).toFixed(1)}{school.reviews ? ` (${school.reviews})` : ''}</span>
                ) : (
                  <span className="text-[0.74rem] font-medium text-white/75">
                    No reviews yet
                  </span>
                )}
              </dd>
            </div>
            <div className="min-w-0 px-2 sm:px-3 text-center sm:text-left">
              <dt className="text-white/70 text-[0.66rem] sm:text-[0.7rem] uppercase tracking-wider font-medium">Classes</dt>
              <dd className="mt-0.5 truncate text-[0.84rem] sm:text-[0.88rem] font-bold text-white">{school.classes}</dd>
            </div>
            <div className="min-w-0 pl-2 sm:pl-3">
              <dt className="text-white/70 text-[0.66rem] sm:text-[0.7rem] uppercase tracking-wider font-medium">Board</dt>
              <dd className="mt-0.5 truncate text-[0.84rem] sm:text-[0.88rem] font-bold text-white">{school.board}</dd>
            </div>
          </dl>

          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:gap-2.5">
            {onEnquire ? (
              <button
                type="button"
                onClick={() => onEnquire(school)}
                className="btn-shine flex h-10 sm:h-10.5 items-center justify-center gap-1.5 rounded-full bg-[#2b4fd8] px-2 text-[0.76rem] sm:text-[0.82rem] font-semibold text-white shadow-md shadow-blue-900/30 transition hover:bg-[#2340b8] active:scale-[0.97] whitespace-nowrap cursor-pointer"
              >
                Enquire now <Arrow className="h-3.5 w-3.5 shrink-0" />
              </button>
            ) : (
              <Link
                href={`${href}${href.includes('?') ? '&' : '?'}counselling=1#admissions`}
                aria-label={`Enquire now about ${school.name}`}
                className="btn-shine flex h-10 sm:h-10.5 items-center justify-center gap-1.5 rounded-full bg-[#2b4fd8] px-2 text-[0.76rem] sm:text-[0.82rem] font-semibold text-white shadow-md shadow-blue-900/30 transition hover:bg-[#2340b8] active:scale-[0.97] whitespace-nowrap cursor-pointer"
              >
                Enquire now <Arrow className="h-3.5 w-3.5 shrink-0" />
              </Link>
            )}
            <Link
              href={href}
              className="flex h-10 sm:h-10.5 items-center justify-center gap-1 rounded-full bg-[#f5c542] px-2 text-[0.76rem] sm:text-[0.82rem] font-bold text-[#0e1f4d] shadow-md shadow-amber-900/20 transition hover:bg-[#eab308] active:scale-[0.97] whitespace-nowrap"
            >
              View profile ↗
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}
