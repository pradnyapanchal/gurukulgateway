'use client'

import { useActiveSection } from '@/hooks/useActiveSection'
import { WRAP } from './ui'

export const TABS = [
  ['overview', 'Overview'], ['admissions', 'Admissions'], ['fee-structure', 'Fee Structure'], ['facilities', 'Facilities'],
  ['photos', 'Photos'], ['reviews', 'Reviews'], ['alumni', 'Alumni & Results'], ['faqs', 'FAQs'],
] as const

/** Sections in the order they appear on the page (the tab order differs: Alumni sits before Photos). */
const IDS: readonly string[] = ['overview', 'admissions', 'fee-structure', 'facilities', 'alumni', 'photos', 'reviews', 'results', 'faqs']

/** Sticks under the site header. The tab for the section on screen is highlighted. */
export default function ProfileTabs() {
  const seen = useActiveSection(IDS) ?? 'overview'
  // The results block (results, address, related schools) belongs to the Alumni & Results tab.
  const active = seen === 'results' ? 'alumni' : seen
  return (
    <div className="animate-rise sticky top-[var(--header-h,5.5rem)] z-30 border-b border-slate-200 bg-white/95 backdrop-blur [animation-delay:350ms]">
      <nav aria-label="Profile sections" className={`${WRAP} flex gap-[clamp(1.25rem,2.4vw,2.5rem)] overflow-x-auto [scrollbar-width:none]`}>
        {TABS.map(([id, label]) => {
          const on = active === id
          return (
            <a
              key={id}
              href={`#${id}`}
              aria-current={on ? 'location' : undefined}
              className={`relative shrink-0 px-1 py-[1.05rem] text-[0.949rem] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-[#3441d6] after:transition-transform after:duration-300 ${
                on ? 'font-semibold text-[#3441d6] after:scale-x-100' : 'font-medium text-slate-500 after:scale-x-0 hover:text-[#3441d6] hover:after:scale-x-100'
              }`}
            >
              {label}
            </a>
          )
        })}
      </nav>
    </div>
  )
}
