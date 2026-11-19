import { useEffect, useState } from 'react'

/** Returns the id of the section that currently occupies the reading focus area of the viewport. */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const visibleMap = new Map<string, IntersectionObserverEntry>()

    const calculateActive = () => {
      const visibleEntries = Array.from(visibleMap.values()).filter((e) => e.isIntersecting)
      if (visibleEntries.length === 0) return

      // Target focus line: approximately 120px below top of viewport (just below sticky header & jumpbar)
      const FOCUS_Y = 120
      let bestId: string | null = null
      let bestDist = Infinity

      for (const entry of visibleEntries) {
        const rect = entry.boundingClientRect
        // If section encompasses the focus line, distance is 0
        const dist =
          rect.top <= FOCUS_Y && rect.bottom >= FOCUS_Y
            ? 0
            : rect.top > FOCUS_Y
              ? rect.top - FOCUS_Y
              : FOCUS_Y - rect.bottom

        if (dist < bestDist) {
          bestDist = dist
          bestId = entry.target.id
        }
      }

      if (bestId) {
        setActive(bestId)
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleMap.set(entry.target.id, entry)
        }
        calculateActive()
      },
      { rootMargin: '-10% 0px -30% 0px' },
    )

    const observedSet = new Set<string>()
    const attachAll = () => {
      for (const id of ids) {
        if (!observedSet.has(id)) {
          const el = document.getElementById(id)
          if (el) {
            observer.observe(el)
            observedSet.add(id)
          }
        }
      }
    }

    attachAll()

    // Retry periodically on initial load to ensure dynamically hydrated components are observed
    const t1 = setTimeout(attachAll, 100)
    const t2 = setTimeout(attachAll, 400)
    const t3 = setTimeout(attachAll, 1200)

    const onMediaUpdate = () => attachAll()
    window.addEventListener('gg-media-updated', onMediaUpdate)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
      window.removeEventListener('gg-media-updated', onMediaUpdate)
      observer.disconnect()
    }
  }, [ids])

  return active
}

