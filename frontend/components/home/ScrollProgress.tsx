'use client'

import { useScrollProgress } from '@/hooks/useScrollProgress'

/** Owns the scroll state so the navbar itself does not re-render on every scroll frame. */
export default function ScrollProgress() {
  const progress = useScrollProgress()
  return (
    <div className="h-[3px]" role="progressbar" aria-label="Page scroll" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
      <div className="h-full bg-linear-to-r from-red-500 to-orange-400" style={{ width: `${progress}%` }} />
    </div>
  )
}
