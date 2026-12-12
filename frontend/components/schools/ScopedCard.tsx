'use client'

import Link from 'next/link'
import { boardLabel, feeHeadline } from '@/components/profile/extras'
import { profileHref } from './profile'
import type { ListedSchool } from './types'
import SaveShareButtons from '@/components/common/SaveShareButtons'

/** Compact card for scoped pages with top-right Save & Share animated action icons. */
export default function ScopedCard({ school }: Readonly<{ school: ListedSchool }>) {
  const fee = feeHeadline(school)
  return (
    <article className="sl-fade flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_18px_rgba(14,34,80,.05)]">
      <div
        className="relative grid h-36 place-items-center"
        style={{ background: school.image ? `linear-gradient(to top, rgba(0,0,0,.4), transparent 55%), url(${school.image}) center / cover` : 'linear-gradient(135deg,#475569,#334155)' }}
      >
        <div className="absolute top-2.5 right-2.5 z-10">
          <SaveShareButtons
            schoolId={school.id}
            schoolName={school.name}
            schoolCity={school.city}
            variant="card"
            size="sm"
          />
        </div>
        {!school.image && <span className="grid h-14 w-14 place-items-center rounded-xl bg-white text-xl font-bold text-[#2a35c9]">{school.initials}</span>}
        {school.admissionsOpen && <span className="absolute bottom-3 left-3 rounded-md bg-[#f59e0b] px-2 py-1 text-[0.72rem] font-bold text-[#2b1a00]">Admissions Open</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[1.02rem] font-bold leading-tight text-[#0e1f4d]"><Link href={profileHref(school)} className="hover:underline">{school.name}</Link></h3>
        <p className="mt-1 text-[0.8rem] text-slate-500">{school.city}, {school.state} · {school.type}</p>
        <p className="mt-2 text-[0.8rem] text-slate-600">{boardLabel(school)} · {school.classes}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-[0.72rem] text-slate-500">{fee.label}</p>
            <p className="text-[0.95rem] font-bold text-[#0e1f4d]">{fee.value}</p>
          </div>
          {Number(school.rating) > 0 ? <span className="text-[0.84rem] font-bold text-[#0e1f4d]">★ {Number(school.rating).toFixed(1)}</span> : <span className="text-[0.76rem] font-medium text-slate-500">No reviews yet</span>}
        </div>
        <Link href={profileHref(school)} className="mt-3 rounded-lg border-2 border-[#0e1f4d] px-3 py-2 text-center text-[0.8rem] font-semibold text-[#0e1f4d] hover:bg-[#0e1f4d] hover:text-white">View profile</Link>
      </div>
    </article>
  )
}
