'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { ListedSchool } from '@/components/schools/types'
import type { SchoolProfile } from './data'
import { IconBook, IconCalendar, IconHome, IconPin, IconStar } from './ProfileIcons'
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
  const photosCount = allPhotos.length || 7

  const crumbs: readonly [label: string, href: string][] = [
    ['Home', '/home'],
    ['Schools', '/explore-schools'],
    [school.city, `/explore-schools?location=${encodeURIComponent(school.city)}`],
  ]

  // Clean class display (e.g. "3 to 12" or "Nursery to 12")
  const classDisplay = school.classes
    ? school.classes.replace(/class/i, '').trim()
    : '1 to 12'

  return (
    <section aria-label="School summary" className="relative isolate overflow-hidden bg-[#0a1b42] text-white">
      <CoverImage src={school.image || ''} alt={school.name} />

      <div className={`${WRAP} relative pb-8 pt-5`}>
        {/* Top Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-xs sm:text-[0.84rem] text-white/80">
              {crumbs.map(([label, href]) => (
                <li key={label} className="flex items-center gap-2">
                  <Link href={href} className="transition hover:text-white">{label}</Link>
                  <span className="text-white/40" aria-hidden="true">/</span>
                </li>
              ))}
              <li aria-current="page" className="font-semibold text-white">{school.name}</li>
            </ol>
          </nav>
        </div>

        {/* Main Details & Photo (Aligned in One Level Row Matching Reference Layout) */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 xl:gap-8">
          {/* Left Info Stack */}
          <div className="flex items-start gap-4 sm:gap-5 flex-1 min-w-0">
            {/* Square Initials Logo */}
            <span
              className="grid h-16 w-16 sm:h-20 sm:w-20 shrink-0 place-items-center rounded-2xl bg-white text-[#0e1f4d] text-2xl sm:text-3xl font-black shadow-xl border border-white/20"
            >
              {school.initials}
            </span>

            <div className="min-w-0 flex-1">
              {/* Line 1: School Title */}
              <h1 className="text-2xl sm:text-3xl lg:text-[2.2rem] font-black tracking-tight text-white leading-tight">
                {school.name}
              </h1>

              {/* Line 2: Full Address */}
              <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm text-white/85">
                <IconPin className="h-4 w-4 shrink-0 text-[#f59e0b]" />
                <span className="line-clamp-1">{addr.full}</span>
              </p>

              {/* Line 3: Info Chips */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-semibold text-white backdrop-blur-xs">
                  ✓ Verified profile
                </span>
                {profile.metaBoard && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-semibold text-white backdrop-blur-xs">
                    {profile.metaBoard}
                  </span>
                )}
                {school.gender && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-semibold text-white backdrop-blur-xs">
                    {school.gender}
                  </span>
                )}
                {profile.founded && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-semibold text-white backdrop-blur-xs">
                    Since {profile.founded}
                  </span>
                )}
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs text-white/80 font-medium"
                  suppressHydrationWarning
                >
                  👁 {dynamicViews}
                </span>
              </div>

              {/* Line 4: Action Buttons directly under the chips */}
              <div className="mt-4">
                <ProfileActions name={school.name} school={school} />
              </div>
            </div>
          </div>

          {/* Right Campus Photo Card Aligned with Left Stack */}
          {school.image && (
            <div className="shrink-0 w-full sm:w-[320px] lg:w-[350px] xl:w-[390px] h-[190px] xl:h-[210px]">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="group relative block w-full h-full overflow-hidden rounded-2xl border-2 border-white/35 shadow-2xl bg-black/40 cursor-pointer text-left"
                aria-label="View campus photo in high resolution"
              >
                <img
                  src={school.image}
                  alt={school.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md border border-white/15">
                  Campus photo · View {photosCount} photos
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Floating White Summary Bar: 5 Metrics Separated by Vertical Dividers */}
        <div className="mt-8 relative z-10 w-full rounded-2xl bg-white p-3 sm:p-4 shadow-[0_12px_36px_rgba(2,10,40,.20)] text-[#0e1f4d]">
          <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {/* 1. Annual fee */}
            <div className="flex items-center gap-3 p-2.5 sm:p-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-[#1e40af] flex items-center justify-center font-bold text-base shrink-0">
                ₹
              </div>
              <div className="min-w-0">
                <p className="text-[0.74rem] font-semibold text-slate-500 truncate">Annual fee (indicative)</p>
                <p className="text-sm sm:text-base font-black text-[#0e1f4d] leading-tight mt-0.5 truncate">{fee.value}</p>
              </div>
            </div>

            {/* 2. Admissions */}
            <div className="flex items-center gap-3 p-2.5 sm:p-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                <IconCalendar className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[0.74rem] font-semibold text-slate-500 truncate">Admissions {school.session || '2027–28'}</p>
                <p className="text-sm sm:text-base font-black text-emerald-600 leading-tight mt-0.5">
                  {school.admissionsOpen !== false ? 'Open' : 'Closed'}
                </p>
              </div>
            </div>

            {/* 3. Classes */}
            <div className="flex items-center gap-3 p-2.5 sm:p-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                <IconBook className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[0.74rem] font-semibold text-slate-500 truncate">Classes</p>
                <p className="text-sm sm:text-base font-black text-[#0e1f4d] leading-tight mt-0.5 truncate">
                  {classDisplay}
                </p>
              </div>
            </div>

            {/* 4. Boarding */}
            <div className="flex items-center gap-3 p-2.5 sm:p-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                <IconHome className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[0.74rem] font-semibold text-slate-500 truncate">Boarding</p>
                <p className="text-sm sm:text-base font-black text-[#0e1f4d] leading-tight mt-0.5 truncate">
                  {school.boardingType || profile.typeLabel || 'Full'}
                </p>
              </div>
            </div>

            {/* 5. Parent rating */}
            <div className="flex items-center gap-3 p-2.5 sm:p-3 col-span-2 md:col-span-1">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                <IconStar className="w-5 h-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0">
                <p className="text-[0.74rem] font-semibold text-slate-500 truncate">Parent rating</p>
                <p className="text-sm sm:text-base font-black text-[#0e1f4d] leading-tight mt-0.5 flex items-center gap-1.5">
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
    </section>
  )
}
