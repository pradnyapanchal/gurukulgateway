'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { fixMediaUrl } from '@/lib/api'
import type { ListedSchool } from '@/components/schools/types'
import type { SchoolProfile } from './data'
import { IconBook, IconCap, IconClock, IconHome, IconPin, IconUser } from './ProfileIcons'
import ProfileActions from './ProfileActions'
import CoverImage from './CoverImage'
import { addressOf, feeHeadline, galleryOf } from './extras'
import { WRAP } from './ui'
import { useDynamicSchoolViews } from '@/lib/view-tracker'
import PhotoLightboxModal from './PhotoLightboxModal'
import SmartBackButton from '@/components/ui/SmartBackButton'
import SaveShareButtons from '@/components/common/SaveShareButtons'
import { getSchoolClaimState, getSchoolSectionVerifications, type SchoolClaimStatus } from '@/lib/claim-state'

export default function ProfileHero({ school, profile }: Readonly<{ school: ListedSchool; profile: SchoolProfile }>) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [logoError, setLogoError] = useState(false)
  const [coverError, setCoverError] = useState(false)
  const [claimStatus, setClaimStatus] = useState<SchoolClaimStatus>(() => getSchoolClaimState(school))
  const [sections, setSections] = useState(() => getSchoolSectionVerifications(school))

  useEffect(() => {
    const handleSync = () => {
      setClaimStatus(getSchoolClaimState(school))
      setSections(getSchoolSectionVerifications(school))
    }
    window.addEventListener('gg_school_verification_changed', handleSync)
    window.addEventListener('storage', handleSync)
    return () => {
      window.removeEventListener('gg_school_verification_changed', handleSync)
      window.removeEventListener('storage', handleSync)
    }
  }, [school])

  const safeImage = fixMediaUrl(school.image)
  const safeLogo = fixMediaUrl(school.logo)
  const logoSrc = safeLogo || safeImage || fixMediaUrl(school.gallery?.[0]) || ''
  const fee = feeHeadline(school)
  const addr = addressOf(school)
  const { formatted: dynamicViews } = useDynamicSchoolViews(school.id || school.slug || school.name, school.views ?? 0)
  const heroPhotos = [
    ...(safeImage ? [{ src: safeImage, label: `${school.name} - Cover & Campus photo` }] : []),
    ...((school.gallery ?? [])
      .map((src) => fixMediaUrl(src))
      .filter((s): s is string => Boolean(s))
      .map((src, i) => ({ src, label: `${school.name} - Photo ${i + 1}` }))),
  ]
  const allPhotos = heroPhotos.length > 0 ? heroPhotos : galleryOf(school)
  const crumbs: readonly [label: string, href: string][] = [
    ['Home', '/home'],
    ['Schools', '/explore-schools'],
    ...(school.city
      ? [[school.city, `/explore-schools?city=${encodeURIComponent(school.city)}`] as [string, string]]
      : []),
  ]
  const meta: readonly (readonly [icon: ReactNode, text: string])[] = [
    [<IconBook key="b" className="h-[1.15rem] w-[1.15rem]" />, profile.metaBoard],
    [<IconCap key="c" className="h-[1.15rem] w-[1.15rem]" />, school.classes ? `${school.classes} Class` : 'All classes'],
    [<IconUser key="u" className="h-[1.15rem] w-[1.15rem]" />, school.gender],
    [<IconHome key="h" className="h-[1.15rem] w-[1.15rem]" />, profile.typeLabel],
    ...(profile.founded ? [[<IconClock key="s" className="h-[1.15rem] w-[1.15rem]" />, `Since ${profile.founded}`] as const] : []),
  ]

  return (
    <section aria-label="School summary" className="relative isolate overflow-hidden bg-[#0f172a] text-white">
      <CoverImage src={school.image || ''} alt={school.name} />

      <div className={`${WRAP} relative pb-8 pt-5`}>
        {/* Top Breadcrumb & Desktop Top Right Action Icons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <SmartBackButton variant="dark" fallbackHref="/home" />
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-2 text-[0.84rem] text-white/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                {crumbs.map(([label, href]) => (
                  <li key={label} className="flex items-center gap-2">
                    <Link href={href} className="transition hover:text-white drop-shadow-xs">{label}</Link>
                    <span className="text-white/45" aria-hidden="true">/</span>
                  </li>
                ))}
                <li aria-current="page" className="font-bold text-white line-clamp-1 drop-shadow-xs">{school.name}</li>
              </ol>
            </nav>
          </div>

          {/* Top Right Corner Save & Share Animated Icons (Desktop) */}
          <div className="hidden sm:flex ml-auto items-center">
            <SaveShareButtons
              schoolId={school.id}
              schoolName={school.name}
              schoolCity={school.city}
              variant="hero"
              size="md"
            />
          </div>
        </div>

        {/* Main Details & Photo (Aligned in One Level Line on Desktop matching Reference) */}
        <div className="mt-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 xl:gap-8">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 flex-1 min-w-0 pr-0 lg:pr-2">
            <div className="flex items-center justify-between w-full sm:w-auto">
              {logoSrc && !logoError ? (
                <span className="grid h-[clamp(4.5rem,6.5vw,5.25rem)] w-[clamp(4.5rem,6.5vw,5.25rem)] shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-white/50 bg-white p-1.5 shadow-2xl ring-2 ring-black/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoSrc}
                    alt={`${school.name} logo`}
                    className="h-full w-full rounded-xl object-contain"
                    onError={() => setLogoError(true)}
                  />
                </span>
              ) : (
                <span
                  className={`grid h-[clamp(4.5rem,6.5vw,5.25rem)] w-[clamp(4.5rem,6.5vw,5.25rem)] shrink-0 place-items-center rounded-2xl bg-linear-to-br text-[clamp(1.5rem,3vw,2.2rem)] font-extrabold shadow-2xl ring-2 ring-black/20 ${profile.logoGradient}`}
                >
                  {school.initials}
                </span>
              )}

              {/* Mobile Save & Share: Beside school logo as requested */}
              <div className="sm:hidden flex items-center ml-auto">
                <SaveShareButtons
                  schoolId={school.id}
                  schoolName={school.name}
                  schoolCity={school.city}
                  variant="hero"
                  size="md"
                />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[clamp(1.5rem,1.1rem+2vw,2.3rem)] font-black leading-tight tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                {school.name}
              </h1>
              <p className="mt-1.5 flex items-center gap-2 text-[0.88rem] sm:text-[0.95rem] text-slate-100 font-medium drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
                <IconPin className="h-4.5 w-4.5 shrink-0 text-[#f59e0b]" />
                <span className="line-clamp-1">{addr.full}</span>
              </p>
              <ul className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.84rem] text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                {meta.map(([icon, text], idx) => (
                  <li key={`${text}-${idx}`} className="flex items-center gap-1.5 font-medium">
                    <span className="text-[#93c5fd] drop-shadow-xs">{icon}</span>
                    <span className="drop-shadow-xs">{text}</span>
                  </li>
                ))}
                <li
                  className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white font-medium backdrop-blur-xs shadow-xs drop-shadow-none"
                  suppressHydrationWarning
                >
                  👁 {dynamicViews}
                </li>
                <li className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white font-medium backdrop-blur-xs shadow-xs drop-shadow-none">
                  {Number(school.rating) > 0 ? (
                    <>★ {Number(school.rating).toFixed(1)} · {Number(school.reviews || 0).toLocaleString('en-IN')} {Number(school.reviews || 0) === 1 ? 'review' : 'reviews'}</>
                  ) : Number(school.reviews || 0) > 0 ? (
                    <>{Number(school.reviews).toLocaleString('en-IN')} {Number(school.reviews) === 1 ? 'review' : 'reviews'}</>
                  ) : (
                    <>No reviews yet</>
                  )}
                </li>
              </ul>

              {/* Status Chips Row */}
              {claimStatus === 'claimed' && sections.header && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#064e3b]/85 px-3 py-0.5 text-[0.76rem] font-bold text-[#6ee7b7] shadow-xs backdrop-blur-md">
                    ✓ Verified profile
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Crisp School Photo Card (Fully Responsive for Mobile, Tablet & Desktop) */}
          {safeImage && !coverError && (
            <div className="shrink-0 w-full sm:w-[300px] lg:w-[300px] xl:w-[350px] h-[160px] sm:h-[180px] xl:h-[200px]">
              <button
                type="button"
                onClick={() => { setPhotoIndex(0); setLightboxOpen(true) }}
                className="group relative block w-full h-full overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-white/35 shadow-2xl bg-black/40 cursor-pointer text-left"
                aria-label="View campus photo in high resolution"
              >
                <img
                  src={safeImage}
                  alt={school.name}
                  onError={() => setCoverError(true)}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute bottom-3 left-3 rounded-lg bg-black/80 px-2.5 py-1 text-[0.72rem] font-bold text-white backdrop-blur-xs">
                  Campus photo
                </span>
              </button>
            </div>
          )}
        </div>

        {/* True Translucent Frosted Glass Summary Action Bar (Matches Reference Image) */}
        <div className="mt-8 relative z-10 w-full flex flex-col gap-4 rounded-2xl border border-white/25 bg-slate-900/40 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] p-4 sm:p-5 lg:flex-row lg:items-center lg:gap-0 lg:px-6 lg:py-3.5 text-white ring-1 ring-white/10">
          <dl className="grid flex-1 grid-cols-3 gap-2 sm:gap-0 items-start">
            <div className="pr-2 sm:pr-6">
              <dt className="text-[0.66rem] sm:text-[0.78rem] font-medium text-slate-200/90">{fee.label}</dt>
              <dd className="mt-0.5 text-[0.88rem] sm:text-[1.22rem] font-extrabold leading-tight text-white tracking-tight drop-shadow-xs">{fee.value}</dd>
              {fee.note && <p className="mt-0.5 text-[0.62rem] sm:text-[0.68rem] text-slate-300 font-normal line-clamp-1">{fee.note}</p>}
            </div>
            <div className="border-l border-white/20 px-2 sm:px-8">
              <dt className="text-[0.66rem] sm:text-[0.78rem] font-medium text-slate-200/90">Admissions</dt>
              <dd className="mt-0.5 flex flex-wrap items-baseline gap-1 sm:gap-2 text-[0.88rem] sm:text-[1.22rem] font-bold leading-tight">
                <span className={school.admissionsOpen ? 'text-[#34d399] drop-shadow-[0_1px_4px_rgba(52,211,153,0.35)]' : 'text-slate-400'}>
                  {school.admissionsOpen ? 'Admissions Open' : 'Admissions Closed'}
                </span>
                <span className="text-[0.62rem] sm:text-[0.72rem] font-medium text-slate-300">{school.session}</span>
              </dd>
            </div>
            <div className="border-l border-white/20 pl-2 sm:px-8">
              <dt className="text-[0.66rem] sm:text-[0.78rem] font-medium text-slate-200/90">Parent Rating</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-[0.88rem] sm:text-[1.22rem] font-bold leading-tight">
                <span className="rounded-md border border-[#34d399]/40 bg-[#064e3b]/70 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-[#34d399] uppercase tracking-wider shadow-xs backdrop-blur-md">
                  NEW
                </span>
              </dd>
            </div>
          </dl>
          <ProfileActions name={school.name} school={school} />
        </div>
      </div>

      {/* Hero Photo Lightbox (Full Screen Modal Rendered at Body Root) */}
      <PhotoLightboxModal
        photos={allPhotos}
        currentIndex={photoIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setPhotoIndex}
      />
    </section>
  )
}
