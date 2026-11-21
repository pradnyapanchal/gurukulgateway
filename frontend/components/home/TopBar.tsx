'use client'

import { useCity } from './CityContext'
import { Chevron, Pin } from './Icons'

export default function TopBar() {
  const { city, openPicker } = useCity()

  return (
    <div className="bg-[#0e2250] text-white">
      <div className="container-x flex h-9 items-center justify-between gap-2 text-[0.68rem] sm:h-11 sm:text-[0.75rem] md:h-12">
        <p className="flex min-w-0 items-center gap-2.5 truncate">
          <span className="h-2 w-2 rounded-full bg-gold" />
          Your child&apos;s next chapter starts here.
        </p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={openPicker}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/25 bg-white/5 px-2 py-1 font-semibold sm:gap-2 sm:rounded-lg sm:px-3 sm:py-1.5 transition hover:bg-white/15 active:scale-95"
          >
            <Pin />
            {city ?? 'Select City'}
            <Chevron />
          </button>
          <span className="hidden md:inline">{city ? `Showing top verified schools in ${city}` : 'Compare verified fee structures, admission dates & top schools across India'}</span>
        </div>
      </div>
    </div>
  )
}
