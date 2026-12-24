'use client'

import { useEffect, useRef, useState } from 'react'

/** Smoothly ticks upward toward `value` when scrolled into view without ever flashing 0. */
export default function CountUp({ value, duration = 420 }: Readonly<{ value: string; duration?: number }>) {
  const target = Number.parseInt(value, 10)
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState<number | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || Number.isNaN(target) || target <= 3) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    const startVal = Math.max(1, Math.floor(target * 0.88))
    let frame = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        observer.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          const eased = 1 - (1 - t) ** 3
          setShown(Math.round(startVal + (target - startVal) * eased))
          if (t < 1) {
            frame = requestAnimationFrame(tick)
          } else {
            setShown(null)
          }
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.15 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      setShown(null)
    }
  }, [target, duration])

  return <span ref={ref}>{shown ?? value}</span>
}
