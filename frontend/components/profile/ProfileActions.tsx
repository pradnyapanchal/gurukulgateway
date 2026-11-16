'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { ListedSchool } from '@/components/schools/types'
import { useToast } from './Toast'
import { useAdmissionsModal } from './AdmissionsModalContext'

const OUTLINE = 'rounded-lg border border-slate-200 bg-white px-4 py-3 text-[0.791rem] font-medium text-[#2a3fc4] transition duration-200 hover:border-[#3441d6] hover:bg-[#f3f5ff] active:scale-95'

/** Apply now, Compare, Save, Share and Claim School in the hero summary bar. */
export default function ProfileActions({ name, school }: Readonly<{ name: string; school?: ListedSchool }>) {
  const say = useToast()
  const { openApply } = useAdmissionsModal()
  const [saved, setSaved] = useState(false)

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: name, url })
      else {
        await navigator.clipboard.writeText(url)
        say('Link copied')
      }
    } catch {
      // The visitor closed the share sheet: nothing to do.
    }
  }

  const claimHref = school
    ? `/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] || '')}&phone=${encodeURIComponent(school.phone || '')}&type=${encodeURIComponent(school.type || '')}`
    : '/school/register'

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
      <button
        type="button"
        onClick={openApply}
        className="btn-shine flex-1 sm:flex-none text-center rounded-xl bg-gradient-to-b from-[#f59e0b] to-[#e8800a] px-6 sm:px-8 py-2.5 sm:py-3.5 text-xs sm:text-[0.87rem] font-bold text-white shadow-[0_8px_20px_rgba(232,128,10,.35)] transition duration-200 hover:brightness-105 active:scale-95 cursor-pointer"
      >
        Apply now
      </button>
      <Link
        href={claimHref}
        className="flex-1 sm:flex-none justify-center rounded-xl border border-amber-300 bg-amber-50/90 px-3 sm:px-3.5 py-2.5 sm:py-3 text-[0.75rem] sm:text-[0.791rem] font-bold text-amber-900 transition duration-200 hover:bg-amber-100 hover:border-amber-400 active:scale-95 flex items-center gap-1.5 shadow-xs"
        title="Official institution representative? Claim this profile"
      >
        <span>🏫</span>
        <span>Claim Your School</span>
      </Link>
      <Link
        href={school ? `/compare?ids=${school.id}` : '/compare'}
        className={`${OUTLINE} px-3 py-2 sm:py-3 text-xs inline-flex items-center gap-1`}
        title="Compare this school side-by-side with other institutions"
      >
        <span>Compare</span>
      </Link>
      <button type="button" aria-pressed={saved} onClick={() => { setSaved((s) => !s); say(saved ? 'Removed from saved' : 'School saved') }} className={`${OUTLINE} px-3 py-2 sm:py-3 text-xs ${saved ? 'border-[#3441d6] bg-[#eef0ff]' : ''}`}>
        {saved ? 'Saved' : 'Save'}
      </button>
      <button type="button" onClick={share} className={`${OUTLINE} px-3 py-2 sm:py-3 text-xs`}>Share</button>
    </div>
  )
}
