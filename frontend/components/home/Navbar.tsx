'use client'

import AuthButton from './AuthButton'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { isHomePath } from '@/lib/sections'
import { NAV } from './data'
import { Chevron } from './Icons'
import JumpBar from './JumpBar'
import ScrollProgress from './ScrollProgress'
import type { NavItemData } from './types'

/** Home is current on /, /home and every section URL (/why-us ...); other links match their own path. */
function isActive(href: string, pathname: string): boolean {
  if (href === '/home') return isHomePath(pathname)
  if (isHomePath(href)) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}

function NavItem({ item, active }: Readonly<{ item: NavItemData; active: boolean }>) {
  const [open, setOpen] = useState(false)
  const { menu } = item
  return (
    <li
      className="relative"
      onMouseEnter={() => menu && setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => menu && setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onClickCapture={() => {
        // Close right after a click and drop focus, so the focus handler cannot re-open it.
        setOpen(false)
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      }}
    >
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        data-open={open}
        className={`nav-link flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-[0.84rem] active:scale-95 ${active ? 'font-semibold text-brand' : 'font-medium'}`}
      >
        {item.label}
        {menu && <Chevron className={`h-3 w-3 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />}
      </Link>
      {menu && open && (
        <ul className="absolute left-0 top-full z-50 mt-1 grid w-[26rem] animate-dropdown grid-cols-2 gap-1 rounded-2xl bg-white p-3 shadow-[0_22px_50px_rgba(14,34,80,.18)] ring-1 ring-black/5">
          {menu.map((m) => (
            <li key={m.label}>
              <Link href={m.href} className="group/item relative block rounded-xl px-3.5 py-3 transition-colors duration-150 hover:bg-blue-50 active:scale-[0.98]">
                <span className="absolute inset-y-3 left-0 w-[3px] origin-center scale-y-0 rounded-full bg-brand transition-transform duration-200 group-hover/item:scale-y-100" />
                <span className="block text-[0.9rem] font-semibold text-[#0e1f4d] transition-colors group-hover/item:text-brand">{m.label}</span>
                {m.description && <span className="mt-0.5 block text-[0.78rem] text-slate-500">{m.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function MobileItem({ item, active, onNavigate }: Readonly<{ item: NavItemData; active: boolean; onNavigate: () => void }>) {
  const [open, setOpen] = useState(false)
  const { menu } = item
  return (
    <li className="border-b border-slate-100 last:border-0">
      <div className="flex items-center justify-between">
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          className={`flex-1 py-3.5 text-[0.9375rem] ${active ? 'font-semibold text-brand' : 'font-medium'}`}
        >
          {item.label}
        </Link>
        {menu && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${item.label} submenu`}
            onClick={() => setOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-full transition active:scale-90"
          >
            <Chevron className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>
      {menu && (
        <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <ul className="overflow-hidden">
            {menu.map((m) => (
              <li key={m.label}>
                <Link href={m.href} onClick={onNavigate} className="block rounded-lg py-2.5 pl-4 text-[0.84rem] text-slate-600 transition hover:text-brand">
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  )
}

export default function Navbar() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)

  // Publish the real header height so in-page jumps stop exactly under it.
  // Avoid publishing when menu is open so opening/closing animation doesn't cause constant 60fps style reflows.
  useEffect(() => {
    const el = headerRef.current
    if (!el) return undefined
    const publish = () => {
      if (!menuOpen) {
        document.documentElement.style.setProperty('--header-h', `${el.offsetHeight - 1}px`)
      }
    }
    publish()
    const ro = new ResizeObserver(publish)
    ro.observe(el)
    return () => ro.disconnect()
  }, [pathname, menuOpen])

  const closeMenu = () => setMenuOpen(false)

  // Lock body scroll while mobile menu is open to prevent touch conflicts.
  useEffect(() => {
    if (menuOpen) {
      const original = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = original
      }
    }
    return undefined
  }, [menuOpen])

  // Close the mobile menu with Escape.
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header ref={headerRef} className="sticky top-0 z-40 bg-white/95 shadow-xs backdrop-blur-md">
      <div className="container-x flex h-[4.25rem] items-center justify-between gap-4">
        <Link href="/home" aria-label="Gurukul Gateway home" className="flex shrink-0 items-center transition-transform duration-300 hover:scale-[1.03]">
          <Image
            src="/gurukullogo.png"
            alt="Gurukul Gateway — Your Path to Education"
            width={220}
            height={58}
            preload
            className="h-10 w-auto object-contain md:h-11"
          />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 xl:gap-1.5">
            {NAV.map((n) => (
              <NavItem key={n.label} item={n} active={isActive(n.href, pathname)} />
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2.5">
          <AuthButton />
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-[#0e1f4d] transition active:scale-90 touch-manipulation select-none hover:bg-slate-50 lg:hidden"
          >
            {menuOpen ? (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="3.75" y1="6.75" x2="20.25" y2="6.75" />
                <line x1="3.75" y1="12" x2="20.25" y2="12" />
                <line x1="3.75" y1="17.25" x2="20.25" y2="17.25" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-out lg:hidden ${menuOpen ? 'grid-rows-[1fr] border-t border-slate-100' : 'grid-rows-[0fr]'}`}>
        <div className="min-h-0 overflow-hidden">
          <nav aria-label="Mobile" className="container-x max-h-[70vh] overflow-y-auto pb-4">
            <ul>
              {NAV.map((n) => (
                <MobileItem key={n.label} item={n} active={isActive(n.href, pathname)} onNavigate={closeMenu} />
              ))}
            </ul>
            <AuthButton mobile />
          </nav>
        </div>
      </div>

      {isHomePath(pathname) && (
        <div className={menuOpen ? 'hidden' : 'block'}>
          <JumpBar menuOpen={menuOpen} />
        </div>
      )}

      <ScrollProgress />
    </header>
  )
}
