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

  const rafCentreRef = useRef<number>(0)

  const centreActive = useCallback((id: string | null, smooth = false) => {
    if (rafCentreRef.current) window.cancelAnimationFrame(rafCentreRef.current)
    rafCentreRef.current = window.requestAnimationFrame(() => {
      rafCentreRef.current = 0
      const bar = barRef.current
      if (!id || !bar || bar.scrollWidth <= bar.clientWidth) return
      const chip = bar.querySelector<HTMLElement>(`[data-id="${id}"]`)
      if (!chip) return
      const left = Math.max(0, chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2)
      bar.scrollTo({
        left,
        behavior: smooth ? 'smooth' : 'auto',
      })
    })
  }, [])

  // Keep the current chip centred. When menu opens/closes or on first mount, avoid unnecessary forced reflows.
  useEffect(() => {
    if (menuOpen) return
    const wasMenuClosed = prevMenuOpen.current && !menuOpen
    prevMenuOpen.current = menuOpen

    if (!pointerOver.current) {
      if (isFirstMount.current && (!active || active === 'home')) {
        isFirstMount.current = false
        return
      }
      const shouldSmooth = Boolean(clicked) && !wasMenuClosed && !isFirstMount.current
      centreActive(active, shouldSmooth)
      isFirstMount.current = false
    }
    return () => {
      if (rafCentreRef.current) {
        window.cancelAnimationFrame(rafCentreRef.current)
        rafCentreRef.current = 0
      }
    }
  }, [active, clicked, menuOpen, centreActive])

  // Keep URL stable on /home during scroll so back/refresh never jumps to another section.

  const scrollToSectionId = useCallback((id: string, behavior: ScrollBehavior = 'smooth') => {
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior })
      return true
    }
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

  // Sync section scroll when navigating Back/Forward across clean /<section> URLs
  useEffect(() => {
    const onPopState = () => {
      const isHomeDom = Boolean(document.getElementById('featured') && document.getElementById('categories'))
      if (!isHomeDom) return
      const slug = window.location.pathname.replace(/^\/+|\/+$/g, '')
      const targetId = slug === '' || slug === 'home' ? 'home' : slug
      if (!IDS.includes(targetId)) return
      try {
        const key = `gg_scroll_${window.location.pathname}${window.location.search}`
        const raw = sessionStorage.getItem(key)
        if (raw) {
          const parsed = raw.startsWith('{') ? JSON.parse(raw) : { y: Number(raw) }
          if ((parsed?.y || 0) > 0 || parsed?.secId) return
        }
      } catch {}
      setClicked(targetId)
      scrollToSectionId(targetId, 'smooth')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [scrollToSectionId])

  return (
    <div className="border-t border-slate-200/80 bg-white/95">
      <nav
        ref={barRef}
        data-jump-bar="true"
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
          <span className="mr-1 shrink-0 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-600">
            Jump to
          </span>
          {JUMP.map(([label, id]) => {
            const targetHref = id === 'home' ? '/home' : `/${id}`
            return (
              <a
                key={id}
                href={targetHref}
                data-id={id}
                aria-current={active === id ? 'location' : undefined}
                onClick={(e) => {
                  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                  e.preventDefault()
                  const isHomeDom = Boolean(document.getElementById('featured') && document.getElementById('categories'))
                  const targetEl = id === 'home' ? (document.getElementById('top') || document.body) : document.getElementById(id)
                  if (isHomeDom && targetEl) {
                    setClicked(id)
                    if (window.location.pathname !== targetHref || window.location.hash) {
                      window.history.pushState(null, '', targetHref)
                    }
                    scrollToSectionId(id, 'smooth')
                  } else {
                    router.push(targetHref)
                  }
                }}
                className="pill shrink-0 border border-slate-200/90 px-3 sm:px-3.5 py-1.5 text-xs sm:text-[0.78rem] font-semibold cursor-pointer whitespace-nowrap"
              >
                {label}
              </a>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
