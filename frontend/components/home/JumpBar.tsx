'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useActiveSection } from '@/hooks/useActiveSection'
import { JUMP } from './data'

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
    if (!id || !bar || bar.scrollWidth <= bar.clientWidth) return
    const chip = bar.querySelector<HTMLElement>(`[data-id="${id}"]`)
    if (!chip) return
    bar.scrollTo({
      left: Math.max(0, chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2),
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

  // Keep URL stable on /home during scroll so back/refresh never jumps to another section.

  const scrollToSectionId = useCallback((id: string, behavior: ScrollBehavior = 'smooth') => {
    const targetEl = document.getElementById(id)
    if (!targetEl) return false
    const headerEl = barRef.current?.closest('header')
    const headerH = headerEl
      ? headerEl.getBoundingClientRect().height
      : Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 124
    const top = targetEl.getBoundingClientRect().top + window.scrollY - headerH - 8
    window.scrollTo({ top: Math.max(0, top), behavior })
    return true
  }, [])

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

  // Sync smooth section scroll when navigating back/forward across #section URLs
  useEffect(() => {
    const onHashOrPop = () => {
      const hashId = window.location.hash.replace(/^#/, '')
      if (hashId && IDS.includes(hashId)) {
        setClicked(hashId)
        scrollToSectionId(hashId, 'smooth')
      }
    }
    window.addEventListener('hashchange', onHashOrPop)
    return () => window.removeEventListener('hashchange', onHashOrPop)
  }, [scrollToSectionId])

  return (
    <div className="border-t border-slate-200/80 bg-white/95">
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
        className="jump-bar relative w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="mx-auto flex h-11 sm:h-[3rem] w-max min-w-full items-center justify-start xl:justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 lg:px-8 xl:px-10">
          <span className="mr-1 shrink-0 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
            Jump to
          </span>
          {JUMP.map(([label, id]) => (
            <a
              key={id}
              href={`#${id}`}
              data-id={id}
              aria-current={active === id ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault()
                const targetEl = document.getElementById(id)
                if (targetEl) {
                  setClicked(id)
                  const basePath = window.location.pathname.startsWith('/home') ? '/home' : '/'
                  const nextUrl = `${basePath}#${id}`
                  if (`${window.location.pathname}${window.location.hash}` !== nextUrl) {
                    window.history.pushState(null, '', nextUrl)
                  }
                  scrollToSectionId(id, 'smooth')
                } else {
                  router.push(`/home#${id}`)
                }
              }}
              className="pill shrink-0 border border-slate-200/90 px-3 sm:px-3.5 py-1.5 text-xs sm:text-[0.78rem] font-semibold cursor-pointer whitespace-nowrap"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>
    </div>
  )
}
