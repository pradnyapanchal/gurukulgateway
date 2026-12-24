import { useEffect, useState } from 'react'

/** Returns the id of the section that currently occupies the reading focus area just below the sticky navbar. */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null)

  useEffect(() => {
    if (typeof window === 'undefined' || ids.length === 0) return undefined
    let rafId = 0

    const update = () => {
      rafId = 0
      const headerH =
        Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 124
      const focusY = headerH + 36

      let chosen: string | null = ids[0] ?? null
      for (const id of ids) {
        const el = id === 'home' ? document.getElementById('top') : document.getElementById(id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= focusY) {
          chosen = id
        }
      }
      setActive((prev) => (prev === chosen ? prev : chosen))
    }

    const onScroll = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(update)
    }

    update()
    const t1 = window.setTimeout(update, 180)
    const t2 = window.setTimeout(update, 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    window.addEventListener('gg-media-updated', onScroll)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('gg-media-updated', onScroll)
    }
  }, [ids])

  return active
}

