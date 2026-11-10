'use client'

import { ALL_TYPE_FILTERS } from './data'
import type { SchoolTypeFilter } from './types'

interface TypeFilterBarProps {
  label: string
  value: SchoolTypeFilter
  onChange: (next: SchoolTypeFilter) => void
  className?: string
  /** "dark" is for use on navy sections. */
  tone?: 'light' | 'dark'
}

export default function TypeFilterBar({ label, value, onChange, className = '', tone = 'light' }: Readonly<TypeFilterBarProps>) {
  const dark = tone === 'dark'
  return (
    <div className={`flex flex-wrap items-center gap-2 sm:gap-3 ${className}`} role="group" aria-label={label}>
      <span className={`mr-1 text-[0.8rem] font-semibold ${dark ? 'text-white' : 'text-[#0e1f4d]'}`}>School type</span>
      {ALL_TYPE_FILTERS.map((t) => {
        const selected = value === t
        const idle = dark
          ? 'border-transparent bg-white text-[#0e1f4d] hover:bg-blue-50 hover:-translate-y-0.5'
          : 'pill'
        return (
          <button
            key={t}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(t)}
            className={`flex items-center justify-center px-3.5 sm:px-5 py-2 text-[0.76rem] sm:text-[0.8rem] font-semibold transition min-h-[38px] ${
              dark ? `rounded-full border ${selected ? 'border-gold bg-gold text-[#0e1a3d]' : idle}` : 'pill'
            }`}
          >
            {t}
          </button>
        )
      })}
    </div>
  )
}
