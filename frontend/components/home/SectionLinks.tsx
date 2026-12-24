'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { isHomePath, sectionFromPath } from '@/lib/sections'

/**
 * Makes links like /why-us (or the logo's /home) scroll smoothly when you are already on the home
 * page, and writes the clean URL into the address bar. Nothing reloads and no page remounts.
 * From other pages (/about, ...) the same links navigate normally.
 */
export default function SectionLinks() {
  const pathname = usePathname()

  useEffect(() => {
    const isOnHomeDom = isHomePath(pathname) || Boolean(document.getElementById('featured') && document.getElementById('categories'))
    if (!isOnHomeDom) return undefined
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const anchor = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]')
      if (!anchor || anchor.target === '_blank' || anchor.origin !== window.location.origin) return
      if (anchor.closest('[data-jump-bar]')) return
      const rawHref = anchor.getAttribute('href') || ''
      if (rawHref.startsWith('#') || anchor.hash) return
      if (!isHomePath(anchor.pathname)) return
      const section = sectionFromPath(anchor.pathname)
      if (!section) return
      e.preventDefault()
      if (section === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        const el = document.getElementById(section)
        if (el) {
          const headerEl = document.querySelector('header')
          const headerH = headerEl
            ? headerEl.getBoundingClientRect().height
            : Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 124
          const top = el.getBoundingClientRect().top + window.scrollY - headerH - 8
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
        }
      }
      const nextUrl = section === 'home' ? '/home' : `/${section}`
      if (window.location.pathname !== nextUrl || window.location.hash) {
        window.history.pushState(null, '', nextUrl)
      }
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [pathname])

  return null
}
