'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import type { ListedSchool } from '@/components/schools/types'
import type { SchoolProfile } from './data'
import { IconBook, IconCap, IconClock, IconHome, IconPin, IconShield, IconUser } from './ProfileIcons'
import ProfileActions from './ProfileActions'
import CoverImage from './CoverImage'
import { addressOf, feeHeadline } from './extras'
import { WRAP } from './ui'
import { useDynamicSchoolViews } from '@/lib/view-tracker'

export default function ProfileHero({ school, profile }: Readonly<{ school: ListedSchool; profile: SchoolProfile }>) {
  const fee = feeHeadline(school)
  const addr = addressOf(school)
  const { formatted: dynamicViews } = useDynamicSchoolViews(school.id || school.slug || school.name, profile.views)
  const photosCount = (school.gallery?.length ?? 0) + (school.image ? 1 : 0) || 12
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

  return (
    <section aria-label="School summary" className="relative isolate overflow-hidden bg-[#0e1f4d] text-white">
      <CoverImage src={school.image || ''} alt={school.name} />

      <div className={`${WRAP} relative pb-8 pt-5`}>
        {/* Top Breadcrumb & Status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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
          {Boolean(school.verified || school.ownerId) && (
            <span className="inline-flex items-center gap-2 rounded-lg border border-[#2f8f84] bg-[#0f4a52]/80 px-3.5 py-1 text-[0.78rem] font-bold text-[#b8f1e2] shadow-xs">
              <IconShield className="h-[1.05rem] w-[1.05rem]" />Verified Profile
            </span>
          )}
        </div>

        {/* Main Details & Photo (Natural Flow, Never Overlapping) */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 flex-1 min-w-0">
            <span
              className={`grid h-[clamp(4.2rem,6.5vw,5.2rem)] w-[clamp(4.2rem,6.5vw,5.2rem)] shrink-0 place-items-center rounded-2xl bg-linear-to-br text-[clamp(1.5rem,3vw,2.2rem)] font-extrabold shadow-xl ${profile.logoGradient}`}
            >
              {school.initials}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-[clamp(1.45rem,1rem+2vw,2.15rem)] font-extrabold leading-tight tracking-tight text-white">
                {school.name}
              </h1>
              <p className="mt-2 flex items-center gap-2 text-[0.88rem] sm:text-[0.92rem] text-white/85">
                <IconPin className="h-4.5 w-4.5 shrink-0 text-[#f59e0b]" />
                <span className="line-clamp-1">{addr.full}</span>
              </p>
              <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.84rem] text-white/85">
                {meta.map(([icon, text], idx) => (
                  <li key={`${text}-${idx}`} className="flex items-center gap-1.5">
                    <span className="text-[#9db3ff]">{icon}</span>
                    <span>{text}</span>
                  </li>
                ))}
                <li className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/90 font-medium">
                  👁 {dynamicViews}
                </li>
              </ul>

              {/* Status Chips Row from Reference */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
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
            </div>
          </div>

          {/* Crisp School Photo Card (Desktop/Tablet) with Photo Count */}
          {school.image && (
            <div className="hidden lg:block shrink-0 w-[290px] xl:w-[350px]">
              <a
                href="#photos"
                className="group relative block aspect-[16/10] overflow-hidden rounded-2xl border-2 border-white/20 shadow-2xl bg-black/40 cursor-pointer"
              >
                <img
                  src={school.image}
                  alt={school.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-md bg-black/75 px-2.5 py-0.5 text-[0.7rem] font-bold text-white backdrop-blur-xs">
                  Campus photo
                </span>
                <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2.5 py-0.5 text-[0.7rem] font-bold text-white backdrop-blur-xs">
                  {photosCount} photos
                </span>
              </a>
            </div>
          )}
        </div>

        {/* Summary Bar - Guaranteed Safe Spacing Underneath */}
        <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-white p-4.5 text-[#0e1f4d] shadow-[0_12px_36px_rgba(2,10,40,.22)] lg:flex-row lg:items-center lg:gap-0 lg:px-6 lg:py-3.5">
          <dl className="grid flex-1 gap-4 sm:grid-cols-3 sm:gap-0">
            <div className="sm:pr-6">
              <dt className="text-[0.78rem] font-semibold text-slate-500">{fee.label}</dt>
              <dd className="mt-0.5 text-[1.08rem] font-extrabold leading-tight text-[#0e1f4d]">{fee.value}</dd>
              {fee.note && <p className="mt-0.5 text-[0.72rem] text-slate-500">{fee.note}</p>}
            </div>
            <div className="sm:border-l sm:border-slate-200 sm:px-8">
              <dt className="text-[0.78rem] font-semibold text-slate-500">Admissions</dt>
              <dd className="mt-0.5 flex items-baseline gap-2.5 text-[1.08rem] font-extrabold leading-tight text-[#0e1f4d]">
                <span>{school.admissionsOpen ? 'Admissions Open' : 'Admissions Closed'}</span>
                <span className="text-[0.78rem] font-medium text-slate-500">{school.session}</span>
              </dd>
            </div>
            <div className="sm:border-l sm:border-slate-200 sm:px-8">
              <dt className="text-[0.78rem] font-semibold text-slate-500">Parent Rating</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-[1.08rem] font-extrabold leading-tight text-[#0e1f4d]">
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700 uppercase tracking-wide">
                  New
                </span>
              </dd>
            </div>
          </dl>
          <ProfileActions name={school.name} />
        </div>
      </div>

      <div aria-hidden="true" className="h-[3px] bg-linear-to-r from-[#f59e0b] via-[#14b8a6] to-[#3441d6]" />
    </section>
  )
}
