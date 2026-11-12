import Link from 'next/link'
import type { ReactNode } from 'react'
import type { ListedSchool } from '@/components/schools/types'
import type { SchoolProfile } from './data'
import { IconBook, IconCap, IconClock, IconHome, IconPin, IconShield, IconStar, IconUser } from './ProfileIcons'
import ProfileActions from './ProfileActions'
import { addressOf, feeHeadline, parentRating } from './extras'
import { WRAP } from './ui'

export default function ProfileHero({ school, profile }: Readonly<{ school: ListedSchool; profile: SchoolProfile }>) {
  const fee = feeHeadline(school)
  const pr = parentRating(school)
  const addr = addressOf(school)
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
    <section aria-label="School summary" className="relative isolate overflow-hidden bg-slate-800 text-white">
      {school.image ? (
        <>
          <div aria-hidden="true" className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url(${school.image})` }} />
          {/* Light neutral fade only behind the text, so the photo stays clear */}
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/70 via-black/30 to-black/10" />
        </>
      ) : (
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-br from-slate-800 via-slate-700 to-slate-600" />
      )}
      <div className={`${WRAP} relative pb-6 pt-5`}>
        <div className="animate-rise flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.839rem] text-white/85">
              {crumbs.map(([label, href]) => (
                <li key={label} className="flex items-center gap-3">
                  <Link href={href} className="transition hover:text-white">{label}</Link>
                  <span className="text-white/45" aria-hidden="true">/</span>
                </li>
              ))}
              <li aria-current="page" className="font-bold text-white">{school.name}</li>
            </ol>
          </nav>
          {Boolean(school.verified || school.ownerId) && (
            <span className="anim-ring inline-flex items-center gap-2 rounded-lg border border-[#2f8f84] bg-[#0f4a52]/70 px-4 py-1.5 text-[0.791rem] font-bold text-[#b8f1e2]">
              <IconShield className="h-[1.1rem] w-[1.1rem]" />Verified profile
            </span>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-center">
          <span className={`animate-rise [animation-delay:120ms] grid h-[clamp(4rem,7vw,5.5rem)] w-[clamp(4rem,7vw,5.5rem)] shrink-0 place-items-center rounded-2xl bg-linear-to-br text-[clamp(1.503rem,3.4vw,2.294rem)] font-bold shadow-[0_14px_30px_rgba(0,0,0,.3)] ${profile.logoGradient}`}>
            {school.initials}
          </span>
          <div className="min-w-0 animate-rise [animation-delay:220ms]">
            <h1 className="text-[clamp(1.503rem,0.949rem+2.2vw,2.294rem)] font-bold leading-tight tracking-tight">{school.name}</h1>
            <p className="mt-3 flex items-center gap-2.5 text-[0.949rem] text-white/90">
              <IconPin className="h-5 w-5 text-[#f59e0b]" />{addr.full}
            </p>
            <ul className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.886rem] text-white/90">
              {meta.map(([icon, text], idx) => (
                <li key={`${text}-${idx}`} className="flex items-center gap-2"><span className="text-[#9db3ff]">{icon}</span>{text}</li>
              ))}
              <li>{profile.views} views</li>
            </ul>
          </div>
        </div>

        {/* Summary bar */}
        <div className="animate-rise mt-8 flex flex-col gap-5 rounded-2xl bg-white p-4 text-[#0e1f4d] shadow-[0_18px_40px_rgba(2,10,40,.35)] [animation-delay:340ms] lg:flex-row lg:items-center lg:gap-0 lg:px-6 lg:py-3.5">
          <dl className="grid flex-1 gap-4 sm:grid-cols-3 sm:gap-0">
            <div className="sm:pr-6">
              <dt className="text-[0.796rem] text-slate-500">{fee.label}</dt>
              <dd className="mt-0.5 text-[1.092rem] font-bold leading-tight">{fee.value}</dd>
              {fee.note && <p className="mt-0.5 text-[0.74rem] text-slate-500">{fee.note}</p>}
            </div>
            <div className="sm:border-l sm:border-slate-200 sm:px-8">
              <dt className="text-[0.796rem] text-slate-500">Admissions</dt>
              <dd className="mt-0.5 flex items-baseline gap-3 text-[1.092rem] font-bold leading-tight">
                {school.admissionsOpen ? 'Admissions Open' : 'Admissions Closed'}
                <span className="text-[0.791rem] font-medium text-slate-500">{school.session}</span>
              </dd>
            </div>
            <div className="sm:border-l sm:border-slate-200 sm:px-8">
              <dt className="text-[0.796rem] text-slate-500">Parent rating</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-[1.092rem] font-bold leading-tight">
                <IconStar className="h-5 w-5 text-[#f59e0b]" />{pr > 0 ? pr.toFixed(1) : 'New'}
                {(school.reviews ?? 0) > 0 && <span className="text-[0.791rem] font-medium text-slate-500">({school.reviews} reviews)</span>}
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
