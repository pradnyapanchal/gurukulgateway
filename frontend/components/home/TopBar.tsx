'use client'

import { useEffect, useState } from 'react'
import { useCity } from './CityContext'
import { Chevron, Pin } from './Icons'

export default function TopBar() {
  const { city, openPicker } = useCity()
  const [tb, setTb] = useState<{ topbarLeft?: string; topbarRight?: string }>({})

  useEffect(() => {
    const preview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'draft'
    const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:8000/api' : 'https://gurukul-backend-tgj8.onrender.com/api')).replace(/\/+$/, '')
    fetch(`${apiBase}/site-brand${preview ? '?preview=draft&' : '?'}_t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
        if (d && typeof d === 'object') setTb(d)
      })
      .catch(() => {})
  }, [])

  return (
    <div style={{ backgroundColor: 'var(--gg-topbar-bg, #0e2250)', color: 'var(--gg-topbar-text, #ffffff)' }}>
      <div className="container-x flex h-9 items-center justify-between gap-2 text-[0.68rem] sm:h-11 sm:text-[0.75rem] md:h-12">
        <p className="flex min-w-0 items-center gap-2.5 truncate">
          <span className="h-2 w-2 rounded-full bg-gold" />
          {(tb.topbarLeft || "Your child's next chapter starts here.").slice(0, 60)}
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
          <span className="hidden md:inline truncate max-w-[360px]">
            {city ? `Showing top verified schools in ${city}` : (tb.topbarRight || 'Compare verified fee structures, admission dates & top schools across India').slice(0, 60)}
          </span>
        </div>
      </div>
    </div>
  )
}
