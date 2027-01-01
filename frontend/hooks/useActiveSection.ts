import { useEffect, useState } from 'react'

/** Returns the id of the section that currently occupies the reading focus area just below the sticky navbar. */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null)

  useEffect(() => {
    if (typeof window === 'undefined' || ids.length === 0) return undefined
    let rafId = 0
    let headerH = 124

    const readHeaderHeight = () => {
      headerH = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 124
    }

    const update = () => {
      rafId = 0
      if ((window.scrollY || 0) <= 20) {
        const firstId = ids[0] ?? null
        setActive((prev) => (prev === firstId ? prev : firstId))
        return
      }
      const focusY = headerH + 36
      let chosen: string | null = ids[0] ?? null
      for (const id of ids) {
        const el = id === 'home' ? document.getElementById('top') : document.getElementById(id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= focusY) {
          chosen = id
        }
      }
      setActive((prev) => (prev === chosen ? prev : chosen))
    }

    const onScroll = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(update)
    }

    const onResize = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(() => {
        readHeaderHeight()
        update()
      })
    }

    if ((window.scrollY || 0) > 20) {
      rafId = window.requestAnimationFrame(() => {
        readHeaderHeight()
        update()
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('gg-media-updated', onScroll)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('gg-media-updated', onScroll)
    }
  }, [ids])

  return active
}

