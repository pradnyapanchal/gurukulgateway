'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useActiveSection } from '@/hooks/useActiveSection'
import { JUMP } from './data'
import { isHomePath } from '@/lib/sections'

const IDS: readonly string[] = JUMP.map(([, id]) => id)

interface JumpBarProps {
  menuOpen?: boolean
}

export default function JumpBar({ menuOpen = false }: Readonly<JumpBarProps>) {
  const router = useRouter()
  const scrolled = useActiveSection(IDS)
  // After a click the clicked chip stays selected until the page stops scrolling,
  // so the highlight does not flicker across every section the page passes.
  const [clicked, setClicked] = useState<string | null>(null)
  const active = clicked ?? scrolled
  const barRef = useRef<HTMLElement>(null)
  const pointerOver = useRef(false)
  const isFirstMount = useRef(true)
  const prevMenuOpen = useRef(menuOpen)

  const centreActive = useCallback((id: string | null, smooth = false) => {
    const bar = barRef.current
    if (!id || !bar) return
    const chip = bar.querySelector<HTMLElement>(`[data-id="${id}"]`)
    if (!chip) return
    bar.scrollTo({
      left: chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2,
      behavior: smooth ? 'smooth' : 'auto',
    })
  }, [])

  // Keep the current chip centred. When menu opens/closes or on first mount, use instant positioning (no animated scrolling).
  // Only smooth-scroll if the user explicitly clicked a chip.
  useEffect(() => {
    if (menuOpen) return
    const wasMenuClosed = prevMenuOpen.current && !menuOpen
    prevMenuOpen.current = menuOpen

    if (!pointerOver.current) {
      // If the user clicked a chip, smooth scroll. If page naturally scrolled or menu just closed, instant center.
      const shouldSmooth = Boolean(clicked) && !wasMenuClosed && !isFirstMount.current
      centreActive(active, shouldSmooth)
      isFirstMount.current = false
    }
  }, [active, clicked, menuOpen, centreActive])

  // Keep the address bar in step with the section on screen: /home at the top, /why-us further down.
  // Skipped while a click is scrolling, because the click already wrote the right URL.
  useEffect(() => {
    if (clicked) return undefined
    let frame = 0
    const sync = () => {
      frame = 0
      const current = window.location.pathname
      // Only sync address bar when actually on the HomePage (verify #search exists in DOM)
      if (!isHomePath(current) || !document.getElementById('search')) return
      const target = window.scrollY < 120 ? '/home' : scrolled && !['blogs', 'counselling', 'faq'].includes(scrolled) ? `/${scrolled}` : null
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
        className="jump-bar w-full px-4 sm:px-6 lg:px-8 xl:px-12 relative flex h-12 sm:h-[3.25rem] items-center justify-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none]"
      >
        <span className="mr-1 shrink-0 text-xs sm:text-[0.82rem] font-medium text-slate-500">Jump to</span>
        {JUMP.map(([label, id]) => (
          <a
            key={id}
            href={`#${id}`}
            data-id={id}
            aria-current={active === id ? 'location' : undefined}
            onClick={(e) => {
              const targetEl = document.getElementById(id)
              if (targetEl) {
                e.preventDefault()
                setClicked(id)
                const headerH = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 110
                const top = targetEl.getBoundingClientRect().top + window.scrollY - headerH - 8
                window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
              } else {
                e.preventDefault()
                router.push(`/home#${id}`)
              }
            }}
            className="pill shrink-0 px-3 sm:px-4 py-1.5 text-xs sm:text-[0.78rem] font-medium cursor-pointer"
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  )
}
