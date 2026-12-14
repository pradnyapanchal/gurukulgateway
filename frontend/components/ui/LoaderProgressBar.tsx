'use client'

import { useEffect, useState } from 'react'

/** Live percentage progress bar for Gurukul Gateway PageLoader: climbs smoothly while loading and hits 100% when ready. */
export default function LoaderProgressBar() {
  const [pct, setPct] = useState(18)

  useEffect(() => {
    let alive = true
    const finish = () => {
      if (alive) setPct(100)
    }

    if (typeof document !== 'undefined' && document.readyState === 'complete') {
      const t = window.setTimeout(finish, 180)
      return () => {
        alive = false
        window.clearTimeout(t)
      }
    }

    const interval = window.setInterval(() => {
      setPct((prev) => {
        if (prev >= 96) return prev
        if (prev < 45) return prev + 11
        if (prev < 75) return prev + 7
        return prev + 3
      })
    }, 130)

    window.addEventListener('load', finish)
    return () => {
      alive = false
      window.clearInterval(interval)
      window.removeEventListener('load', finish)
    }
  }, [])

  return (
    <div className="mt-4 flex w-full max-w-[360px] items-center gap-3">
      <div className="flex-1 rounded-full border border-blue-200/90 bg-white/95 p-1 shadow-[0_6px_18px_-8px_rgba(29,78,216,0.35)]">
        <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#e6effd]">
          <div
            className="gg-progress-fill-live h-full rounded-full transition-[width] duration-200 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <span className="min-w-[44px] text-right text-[0.9rem] font-bold tabular-nums text-[#102c6e]">
        {pct}%
      </span>
    </div>
  )
}
