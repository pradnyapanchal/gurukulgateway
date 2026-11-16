'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { ListedSchool } from '@/components/schools/types'
import { useToast } from './Toast'
import { useAdmissionsModal } from './AdmissionsModalContext'

const HERO_OUTLINE = 'rounded-xl border border-white/30 bg-white/10 px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20 transition active:scale-95 cursor-pointer inline-flex items-center gap-1'

/** Apply now, Compare, Save, Share and Claim in the hero actions row. */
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
        say('Link copied to clipboard')
      }
    } catch {
      // The visitor closed the share sheet: nothing to do.
    }
  }

  const claimHref = school
    ? `/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] || '')}&phone=${encodeURIComponent(school.phone || '')}&type=${encodeURIComponent(school.type || '')}`
    : '/school/register'

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
      <button
        type="button"
        onClick={openApply}
        className="btn-shine rounded-xl bg-gradient-to-b from-[#f59e0b] to-[#e8800a] px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-white shadow-[0_6px_18px_rgba(232,128,10,.35)] hover:brightness-105 transition active:scale-95 cursor-pointer"
      >
        Apply now
      </button>

      <Link
        href={school ? `/compare?ids=${school.id}` : '/compare'}
        className={HERO_OUTLINE}
        title="Compare this school side-by-side with other institutions"
      >
        Compare
      </Link>

      <button
        type="button"
        aria-pressed={saved}
        onClick={() => {
          setSaved((s) => !s)
          say(saved ? 'Removed from saved' : `${name} saved to your shortlist`)
        }}
        className={`${HERO_OUTLINE} ${saved ? 'border-amber-400 bg-amber-400/20 text-amber-200' : ''}`}
      >
        {saved ? 'Saved ✓' : 'Save'}
      </button>

      <button
        type="button"
        onClick={share}
        className={HERO_OUTLINE}
      >
        Share
      </button>

      <Link
        href={claimHref}
        className="rounded-xl border border-amber-400/40 bg-amber-500/20 px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-amber-200 hover:bg-amber-500/30 transition shadow-xs backdrop-blur-xs flex items-center gap-1.5"
        title="Official institution representative? Claim this profile"
      >
        <span>🏫</span>
        <span>Claim</span>
      </Link>
    </div>
  )
}
