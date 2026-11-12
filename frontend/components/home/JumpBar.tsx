'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useActiveSection } from '@/hooks/useActiveSection'
import { JUMP } from './data'
import { isHomePath } from '@/lib/sections'

const IDS: readonly string[] = JUMP.map(([, id]) => id)

export default function JumpBar() {
  const scrolled = useActiveSection(IDS)
  // After a click the clicked chip stays selected until the page stops scrolling,
  // so the highlight does not flicker across every section the page passes.
  const [clicked, setClicked] = useState<string | null>(null)
  const active = clicked ?? scrolled
  const barRef = useRef<HTMLElement>(null)
  const pointerOver = useRef(false)
  const isFirstMount = useRef(true)

  const centreActive = useCallback((id: string | null, smooth = true) => {
    const bar = barRef.current
    if (!id || !bar) return
    const chip = bar.querySelector<HTMLElement>(`[data-id="${id}"]`)
    if (!chip) return
    bar.scrollTo({
      left: chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2,
      behavior: smooth ? 'smooth' : 'auto',
    })
  }, [])

  // Keep the current chip centred, but never move the bar while the pointer is on it:
  // chips sliding under the cursor would look hovered.
  useEffect(() => {
    if (!pointerOver.current) {
      centreActive(active, !isFirstMount.current)
      isFirstMount.current = false
    }
  }, [active, centreActive])

  // Keep the address bar in step with the section on screen: /home at the top, /why-us further down.
  // Skipped while a click is scrolling, because the click already wrote the right URL.
  useEffect(() => {
    if (clicked) return undefined
    let frame = 0
    const sync = () => {
      frame = 0
      const current = window.location.pathname
      if (!isHomePath(current) || current.startsWith('/explore-schools')) return
      const target = window.scrollY < 120 ? '/home' : scrolled ? `/${scrolled}` : null
      if (target && current !== target) window.history.replaceState(null, '', target)
    }
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(sync)
    }
    // No sync on mount: a direct visit to /why-us must keep its URL while the page scrolls there.
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [scrolled, clicked])

  // Release the click lock once scrolling has been quiet for a moment.
  useEffect(() => {
    if (!clicked) return undefined
    let timer = window.setTimeout(() => setClicked(null), 900)
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setClicked(null), 160)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [clicked])

  return (
    <div className="border-t border-slate-100 bg-linear-to-b from-slate-50/80 to-white/60">
      <nav
        ref={barRef}
        aria-label="Jump to section"
        data-hover="false"
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return
          pointerOver.current = true
          e.currentTarget.dataset.hover = 'true'
        }}
        onPointerLeave={(e) => {
          pointerOver.current = false
          e.currentTarget.dataset.hover = 'false'
          centreActive(active)
        }}
        className="jump-bar container-x relative flex h-[3.4rem] items-center gap-2.5 overflow-x-auto [scrollbar-width:none]"
      >
        <span className="mr-1 shrink-0 text-[0.84rem] font-medium text-slate-500">Jump to</span>
        {JUMP.map(([label, id]) => (
          <a
            key={id}
            href={`/${id}`}
            data-id={id}
            aria-current={active === id ? 'location' : undefined}
            onClick={() => setClicked(id)}
            className="pill shrink-0 px-4 py-[0.4rem] text-[0.78rem] font-medium"
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  )
}
