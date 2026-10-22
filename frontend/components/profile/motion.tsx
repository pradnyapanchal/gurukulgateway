'use client'

import { useEffect, useRef, useState } from 'react'

/** Counts up to `value` the first time it is on screen. `format` turns the number into text (e.g. ₹ and commas). */
const INDIAN = new Intl.NumberFormat('en-IN')
const FORMATS = {
  number: (n: number) => INDIAN.format(n),
  inr: (n: number) => `₹${INDIAN.format(n)}`,
  plain: (n: number) => String(n),
} as const
export type NumberFormat = keyof typeof FORMATS

export function AnimatedNumber({ value, format = 'number', duration = 1300 }: Readonly<{ value: number; format?: NumberFormat; duration?: number }>) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(value)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let frame = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        observer.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          setShown(Math.round(value * (1 - (1 - t) ** 3)))
          if (t < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.5 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value, duration])

  return <span ref={ref} className="tabular-nums">{FORMATS[format](Number.isFinite(shown) ? shown : 0)}</span>
}
