'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { ListedSchool } from '@/components/schools/types'
import type { SchoolProfile } from './data'
import { IconBook, IconCalendar, IconCap, IconClock, IconHome, IconPin, IconShield, IconStar, IconUser } from './ProfileIcons'
import ProfileActions from './ProfileActions'
import CoverImage from './CoverImage'
import { addressOf, feeHeadline, galleryOf } from './extras'
import { WRAP } from './ui'
import { useDynamicSchoolViews } from '@/lib/view-tracker'
import PhotoLightboxModal from './PhotoLightboxModal'

export default function ProfileHero({ school, profile }: Readonly<{ school: ListedSchool; profile: SchoolProfile }>) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const fee = feeHeadline(school)
  const addr = addressOf(school)
  const { formatted: dynamicViews } = useDynamicSchoolViews(school.id || school.slug || school.name, 0)
  const heroPhotos = [
    ...(school.image ? [{ src: school.image, label: `${school.name} - Cover & Campus photo` }] : []),
    ...((school.gallery ?? []).map((src, i) => ({ src, label: `${school.name} - Photo ${i + 1}` }))),
  ]
  const allPhotos = heroPhotos.length > 0 ? heroPhotos : galleryOf(school)
  const photosCount = allPhotos.length || 12
  const crumbs: readonly [label: string, href: string][] = [
    ['Home', '/home'],
    ['Schools', '/explore-schools'],
    [school.city, `/explore-schools?location=${encodeURIComponent(school.city)}`],
  ]
  const meta: readonly (readonly [icon: ReactNode, text: string])[] = [
    [<IconBook key="b" className="h-[1.15rem] w-[1.15rem]" />, profile.metaBoard],
    [<IconCap key="c" className="h-[1.15rem] w-[1.15rem]" />, school.classes ? `${school.classes} Class` : 'All classes'],
    [<IconUser key="u" className="h-[1.15rem] w-[1.15rem]" />, school.gender],
    [<IconHome key="h" className="h-[1.15rem] w-[1.15rem]" />, profile.typeLabel],
    ...(profile.founded ? [[<IconClock key="s" className="h-[1.15rem] w-[1.15rem]" />, `Since ${profile.founded}`] as const] : []),
  ]

  const classDisplay = school.classes
    ? school.classes.replace(/class/i, '').trim()
    : '1 to 12'

  return (
    <>
      <section aria-label="School summary" className="relative isolate overflow-hidden bg-[#0f172a] text-white">
        <CoverImage src={school.image || ''} alt={school.name} />

        <div className={`${WRAP} relative pb-16 lg:pb-20 pt-5`}>
          {/* Top Breadcrumb & Status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-[0.78rem] font-bold text-white hover:bg-white/20 transition cursor-pointer backdrop-blur-xs"
                aria-label="Go back to previous page"
              >
                <span>← Back</span>
              </button>
              <nav aria-label="Breadcrumb">
                <ol className="flex flex-wrap items-center gap-2 text-[0.839rem] text-white/85">
                  {crumbs.map(([label, href]) => (
                    <li key={label} className="flex items-center gap-2">
                      <Link href={href} className="transition hover:text-white">{label}</Link>
                      <span className="text-white/45" aria-hidden="true">/</span>
                    </li>
                  ))}
                  <li aria-current="page" className="font-bold text-white">{school.name}</li>
                </ol>
              </nav>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {allPhotos.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-1 text-[0.78rem] font-bold text-white hover:bg-white/20 transition shadow-xs backdrop-blur-xs cursor-pointer"
                >
                  <span>📷 Photos ({allPhotos.length})</span>
                </button>
              )}
              {Boolean(school.verified || school.ownerId) && (
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#2f8f84] bg-[#0f4a52]/80 px-3.5 py-1 text-[0.78rem] font-bold text-[#b8f1e2] shadow-xs">
                  <IconShield className="h-[1.05rem] w-[1.05rem]" />Verified Profile
                </span>
              )}
              <Link
                href={`/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] || '')}&phone=${encodeURIComponent(school.phone || '')}&type=${encodeURIComponent(school.type || '')}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1 text-[0.78rem] font-bold text-amber-200 hover:bg-amber-500/30 transition shadow-xs backdrop-blur-xs"
              >
                <span>🏫 Claim Your School →</span>
              </Link>
            </div>
          </div>

          {/* Main Details & Photo */}
          <div className="mt-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 xl:gap-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 flex-1 min-w-0 pr-0 lg:pr-2">
              <span
                className={`grid h-[clamp(4.2rem,6.2vw,5rem)] w-[clamp(4.2rem,6.2vw,5rem)] shrink-0 place-items-center rounded-2xl bg-linear-to-br text-[clamp(1.5rem,3vw,2.2rem)] font-extrabold shadow-xl ${profile.logoGradient}`}
              >
                {school.initials}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="text-[clamp(1.45rem,1rem+2vw,2.15rem)] font-extrabold leading-tight tracking-tight text-white">
                  {school.name}
                </h1>
                <p className="mt-1.5 flex items-center gap-2 text-[0.88rem] sm:text-[0.92rem] text-white/85">
                  <IconPin className="h-4.5 w-4.5 shrink-0 text-[#f59e0b]" />
                  <span className="line-clamp-1">{addr.full}</span>
                </p>
                <ul className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.84rem] text-white/85">
                  {meta.map(([icon, text], idx) => (
                    <li key={`${text}-${idx}`} className="flex items-center gap-1.5">
                      <span className="text-[#9db3ff]">{icon}</span>
                      <span>{text}</span>
                    </li>
                  ))}
                  <li
                    className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/90 font-medium"
                    suppressHydrationWarning
                  >
                    👁 {dynamicViews}
                  </li>
                </ul>

                {/* Status Chips Row */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-0.5 text-[0.76rem] font-semibold text-emerald-300 shadow-xs">
                    ✓ Verified profile
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-0.5 text-[0.76rem] font-medium text-white/90">
                    Replies in about 1 day
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-0.5 text-[0.76rem] font-medium text-white/90">
                    Updated 12 Nov
                  </span>
                </div>

                {/* Action Buttons Row */}
                <div className="mt-3.5">
                  <ProfileActions name={school.name} school={school} />
                </div>
              </div>
            </div>

            {/* Crisp School Photo Card (Desktop/Tablet) */}
            {school.image && (
              <div className="hidden lg:block shrink-0 w-[300px] xl:w-[350px] h-[180px] xl:h-[200px]">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="group relative block w-full h-full overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-white/35 shadow-2xl bg-black/40 cursor-pointer text-left"
                  aria-label="View campus photo in high resolution"
                >
                  <img
                    src={school.image}
                    alt={school.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute bottom-3 left-3 rounded-lg bg-black/80 px-2.5 py-1 text-[0.72rem] font-bold text-white backdrop-blur-xs">
                    Campus photo
                  </span>
                  <span className="absolute bottom-3 right-3 rounded-lg bg-black/80 px-2.5 py-1 text-[0.72rem] font-bold text-white backdrop-blur-xs">
                    🔍 {photosCount} photos
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. IN BETWEEN OVERVIEW & COVER IMAGE: THE FLOATING 5-METRIC CARD */}
      <div className={`${WRAP} relative z-20 -mt-10 sm:-mt-12 mb-4 sm:mb-6`}>
        <div className="rounded-2xl bg-white p-3.5 sm:p-5 shadow-[0_16px_40px_rgba(15,23,42,0.12)] border border-slate-100 text-[#0e1f4d]">
          <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {/* Col 1: Annual Fee */}
            <div className="flex items-center gap-3.5 p-2.5 sm:p-3 lg:px-4">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563eb] font-bold text-lg grid place-items-center shrink-0">
                ₹
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400 truncate">Annual fee (indicative)</p>
                <p className="text-sm sm:text-base font-extrabold text-[#0e1f4d] tracking-tight mt-0.5 truncate">{fee.value}</p>
              </div>
            </div>

            {/* Col 2: Admissions */}
            <div className="flex items-center gap-3.5 p-2.5 sm:p-3 lg:px-4">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563eb] grid place-items-center shrink-0">
                <IconCalendar className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400 truncate">Admissions {school.session || '2027–28'}</p>
                <p className="text-sm sm:text-base font-extrabold text-emerald-600 mt-0.5">
                  {school.admissionsOpen !== false ? 'Open' : 'Closed'}
                </p>
              </div>
            </div>

            {/* Col 3: Classes */}
            <div className="flex items-center gap-3.5 p-2.5 sm:p-3 lg:px-4">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563eb] grid place-items-center shrink-0">
                <IconBook className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400 truncate">Classes</p>
                <p className="text-sm sm:text-base font-extrabold text-[#0e1f4d] mt-0.5 truncate">
                  {classDisplay}
                </p>
              </div>
            </div>

            {/* Col 4: Boarding */}
            <div className="flex items-center gap-3.5 p-2.5 sm:p-3 lg:px-4">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563eb] grid place-items-center shrink-0">
                <IconHome className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400 truncate">Boarding</p>
                <p className="text-sm sm:text-base font-extrabold text-[#0e1f4d] mt-0.5 truncate">
                  {school.boardingType || profile.typeLabel || 'Full'}
                </p>
              </div>
            </div>

            {/* Col 5: Parent Rating */}
            <div className="flex items-center gap-3.5 p-2.5 sm:p-3 lg:px-4 col-span-2 md:col-span-1">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563eb] grid place-items-center shrink-0">
                <IconStar className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400 truncate">Parent rating</p>
                <p className="text-sm sm:text-base font-extrabold text-[#0e1f4d] mt-0.5 flex items-center gap-1.5">
                  {school.rating && school.rating > 0 ? (
                    <span>★ {school.rating.toFixed(1)}</span>
                  ) : (
                    <span>New</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Photo Lightbox */}
      <PhotoLightboxModal
        photos={allPhotos}
        currentIndex={0}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={() => {}}
      />
    </>
  )
}
