'use client'

import Link from 'next/link'
import type { ListedSchool } from '@/components/schools/types'
import { useAdmissionsModal } from './AdmissionsModalContext'
import SaveShareButtons from '@/components/common/SaveShareButtons'

const OUTLINE = 'rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-3.5 sm:px-4 py-2 sm:py-2.5 text-[0.78rem] font-semibold text-white hover:text-white transition duration-200 hover:border-white/40 active:scale-95 cursor-pointer inline-flex items-center justify-center gap-1.5 backdrop-blur-md shadow-xs'

/** Apply now, Compare, Claim School, and Animated Save & Share in the hero summary bar. */
export default function ProfileActions({ name, school }: Readonly<{ name: string; school?: ListedSchool }>) {
  const { openApply } = useAdmissionsModal()

  const claimHref = school
    ? `/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] || '')}&phone=${encodeURIComponent(school.phone || '')}&type=${encodeURIComponent(school.type || '')}`
    : '/school/register'

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto pt-2 lg:pt-0 border-t lg:border-t-0 border-white/20">
      <button
        type="button"
        onClick={openApply}
        className="btn-shine text-center rounded-xl bg-gradient-to-r from-[#ff9900] via-[#f59e0b] to-[#ea580c] px-5 sm:px-7 py-2 sm:py-2.5 text-xs sm:text-[0.87rem] font-bold text-white shadow-[0_4px_24px_rgba(245,158,11,0.55)] transition duration-200 hover:brightness-110 hover:shadow-[0_4px_28px_rgba(245,158,11,0.7)] active:scale-95 cursor-pointer inline-flex items-center justify-center"
      >
        Apply now
      </button>

      <Link
        href={claimHref}
        className="rounded-xl border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 px-3.5 sm:px-4 py-2 sm:py-2.5 text-[0.78rem] font-semibold text-amber-300 hover:text-amber-200 transition duration-200 active:scale-95 inline-flex items-center justify-center gap-1.5 backdrop-blur-md shadow-xs text-center"
        title="Official institution representative? Claim this profile"
      >
        <span>Claim School</span>
      </Link>

      <Link
        href={school ? `/compare?ids=${school.id}` : '/compare'}
        className={OUTLINE}
        title="Compare this school side-by-side with other institutions"
      >
        <span>Compare</span>
      </Link>

      {/* Animated Icon-Only Save and Share Buttons */}
      <SaveShareButtons
        schoolId={school?.id}
        schoolName={name}
        schoolCity={school?.city}
        variant="hero"
        size="md"
      />
    </div>
  )
}
