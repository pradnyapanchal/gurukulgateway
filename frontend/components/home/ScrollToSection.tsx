'use client'

import { useEffect } from 'react'

/** When someone opens /why-us directly (or refreshes), scroll to that section once the page is ready. */
export default function ScrollToSection({ id }: Readonly<{ id: string }>) {
  useEffect(() => {
    const navEntry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined
    const isReloadOrBack = navEntry?.type === 'reload' || navEntry?.type === 'back_forward'
    if (isReloadOrBack) {
      try {
        if ((window as unknown as { __ggPreRestored?: boolean }).__ggPreRestored) return
        const key = `gg_scroll_${window.location.pathname}${window.location.search}`
        const raw = sessionStorage.getItem(key)
        if (raw) {
          const st = raw.startsWith('{') ? JSON.parse(raw) : { y: Number(raw) }
          if ((st?.y || 0) > 0 || st?.secId) return
        }
      } catch {}
    }
    const go = () => {
      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: 'auto' })
        return
      }
      const el = document.getElementById(id)
      if (!el) return
      const headerEl = document.querySelector('header')
      const headerH = headerEl
        ? headerEl.getBoundingClientRect().height
        : Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 124
      const top = el.getBoundingClientRect().top + window.scrollY - headerH - 8
      window.scrollTo({ top: Math.max(0, top), behavior: 'auto' })
    }
    const frame = requestAnimationFrame(go)
    // Images and fonts can shift the layout a little after first paint; correct once more.
    const timer = window.setTimeout(go, 400)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [id])
  return null
}
