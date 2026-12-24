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
    if (!isHomePath(pathname)) return undefined
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const anchor = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]')
      if (!anchor || anchor.target === '_blank' || anchor.origin !== window.location.origin) return
      const rawHref = anchor.getAttribute('href') || ''
      if (rawHref.startsWith('#') || anchor.hash) return
      const section = sectionFromPath(anchor.pathname)
      if (!section) return
      e.preventDefault()
      if (section === 'home') window.scrollTo({ top: 0, behavior: 'auto' })
      else document.getElementById(section)?.scrollIntoView({ behavior: 'auto', block: 'start' })
      window.history.replaceState(null, '', `/${section}`)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [pathname])

  return null
}
