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
    <div className={`flex flex-wrap items-center gap-2 sm:gap-2.5 md:gap-3 ${className}`} role="group" aria-label={label}>
      <span className={`text-[0.78rem] sm:text-[0.82rem] font-semibold shrink-0 mr-1 ${dark ? 'text-white' : 'text-[#0e1f4d]'}`}>
        School type
      </span>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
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
              className={`flex items-center justify-center px-3 sm:px-4 py-1.5 sm:py-2 text-[0.75rem] sm:text-[0.8rem] font-semibold transition min-h-[36px] sm:min-h-[38px] active:scale-95 ${
                dark ? `rounded-full border ${selected ? 'border-gold bg-gold text-[#0e1a3d]' : idle}` : 'pill'
              }`}
            >
              {t}
            </button>
          )
        })}
      </div>
    </div>
  )
}
