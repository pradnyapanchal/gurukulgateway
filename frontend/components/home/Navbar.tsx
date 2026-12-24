'use client'

import AuthButton from './AuthButton'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { isHomePath } from '@/lib/sections'
import { fixMediaUrl } from '@/lib/api'
import { resolveClientApiUrl } from '@/lib/api-origin'
import { NAV } from './data'
import { Chevron } from './Icons'
import JumpBar from './JumpBar'
import type { NavItemData } from './types'

/** Home is current on /, /home and every section URL (/why-us ...); other links match their own path. */
function isActive(href: string, pathname: string, onHomeDom = false): boolean {
  if (href === '/home') return isHomePath(pathname) || onHomeDom
  if (onHomeDom) return false
  if (isHomePath(href)) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}

function NavItem({ item, active }: Readonly<{ item: NavItemData; active: boolean }>) {
  const [open, setOpen] = useState(false)
  const itemRef = useRef<HTMLLIElement>(null)
  const closeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { menu } = item

  const handleMouseEnter = () => {
    if (closeTimeout.current) {
      clearTimeout(closeTimeout.current)
      closeTimeout.current = null
    }
    if (menu) setOpen(true)
  }

  const handleMouseLeave = () => {
    if (!menu) return
    closeTimeout.current = setTimeout(() => {
      setOpen(false)
    }, 220)
  }

  // Close when clicking anywhere outside
  useEffect(() => {
    if (!open) return undefined
    const handleClickOutside = (e: MouseEvent) => {
      if (itemRef.current && !itemRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      if (closeTimeout.current) clearTimeout(closeTimeout.current)
    }
  }, [open])

  return (
    <li
      ref={itemRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {menu ? (
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="true"
          aria-label={`${item.label} menu`}
          onClick={() => setOpen((o) => !o)}
          className={`nav-link group flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[0.84rem] transition-colors cursor-pointer select-none ${
            active || open ? 'font-semibold text-brand bg-blue-50/70' : 'font-medium text-slate-700 hover:text-brand hover:bg-slate-50'
          }`}
        >
          <span>{item.label}</span>
          <Chevron className={`h-3.5 w-3.5 transition-transform duration-200 text-slate-400 group-hover:text-brand ${open ? 'rotate-180 text-brand' : ''}`} />
        </button>
      ) : (
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={`nav-link flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-[0.84rem] transition-colors ${
            active ? 'font-semibold text-brand' : 'font-medium text-slate-700 hover:text-brand'
          }`}
        >
          {item.label}
        </Link>
      )}

      {menu && open && (
        <div
          className="absolute left-0 top-full z-50 pt-2"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <ul className="grid w-[26rem] animate-dropdown grid-cols-2 gap-1 rounded-2xl bg-white p-3 shadow-[0_22px_50px_rgba(14,34,80,.18)] ring-1 ring-black/5">
            {menu.map((m) => (
              <li key={m.label}>
                <Link
                  href={m.href}
                  onClick={() => setOpen(false)}
                  className="group/item relative block rounded-xl px-3.5 py-3 transition-colors duration-150 hover:bg-blue-50 active:scale-[0.98]"
                >
                  <span className="absolute inset-y-3 left-0 w-[3px] origin-center scale-y-0 rounded-full bg-brand transition-transform duration-200 group-hover/item:scale-y-100" />
                  <span className="block text-[0.9rem] font-semibold text-[#0e1f4d] transition-colors group-hover/item:text-brand">{m.label}</span>
                  {m.description && <span className="mt-0.5 block text-[0.78rem] text-slate-500">{m.description}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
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
        {menu ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className={`flex w-full items-center justify-between py-3 text-left text-[0.9375rem] cursor-pointer ${
              active ? 'font-semibold text-brand' : 'font-medium text-slate-800'
            }`}
          >
            <span>{item.label}</span>
            <Chevron className={`h-4 w-4 transition-transform duration-200 text-slate-400 ${open ? 'rotate-180 text-brand' : ''}`} />
          </button>
        ) : (
          <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={`flex-1 py-3 text-[0.9375rem] ${active ? 'font-semibold text-brand' : 'font-medium'}`}
          >
            {item.label}
          </Link>
        )}
      </div>
      {menu && (
        <div className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <ul className="overflow-hidden">
            {menu.map((m) => (
              <li key={m.label}>
                <Link href={m.href} onClick={onNavigate} className="block rounded-lg py-2 pl-4 text-[0.84rem] text-slate-600 transition hover:text-brand">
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
  const [hasHomeDom, setHasHomeDom] = useState(false)
  const [brand, setBrand] = useState<{ logoUrl?: string; logoName?: string; logoNameColor?: string; announcementBanner?: string }>({})
  const headerRef = useRef<HTMLElement>(null)
  const topBarRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setHasHomeDom(Boolean(document.getElementById('featured') && document.getElementById('categories')))
  }, [pathname])

  const showJumpBar = isHomePath(pathname) || hasHomeDom

  useEffect(() => {
    const apiBase = resolveClientApiUrl()
    const preview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'draft'
    const loadBrand = () => {
      fetch(`${apiBase}/site-brand${preview ? '?preview=draft&' : '?'}_t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((raw) => {
          const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
          if (d && typeof d === 'object') setBrand(d)
        })
        .catch(() => {})
    }
    loadBrand()
    let ch: BroadcastChannel | null = null
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('gg_site_brand_sync')
        ch.onmessage = () => loadBrand()
      }
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'gg_site_brand_ts') loadBrand()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      ch?.close()
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  // Measure full sticky header height (including JumpBar when visible) so section jumps never land underneath it
  useEffect(() => {
    const el = headerRef.current || topBarRef.current
    if (!el) return undefined
    const publish = () => {
      document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    }
    publish()
    const ro = new ResizeObserver(publish)
    ro.observe(el)
    return () => ro.disconnect()
  }, [pathname])

  const closeMenu = () => setMenuOpen(false)

  // Close the mobile menu on Escape key
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header ref={headerRef} className="sticky top-0 z-40 bg-white/95 shadow-xs backdrop-blur-md">
      {brand.announcementBanner && (
        <div className="bg-[#0d2152] text-white text-center text-[11px] font-semibold px-4 py-1 truncate">
          {brand.announcementBanner.slice(0, 120)}
        </div>
      )}
      <div ref={topBarRef} className="container-x flex h-[4.5rem] sm:h-[4.75rem] items-center justify-between gap-4">
        <Link href="/home" aria-label={`${brand.logoName || 'Gurukul Gateway'} home`} className="flex shrink-0 items-center gap-2 transition-transform duration-300 hover:scale-[1.02]">
          {fixMediaUrl(brand.logoUrl) ? (
            <img
              src={fixMediaUrl(brand.logoUrl)}
              alt={brand.logoName || 'Gurukul Gateway'}
              style={{ height: '44px', width: 'auto', maxWidth: '180px' }}
              className="object-contain"
              onError={(e) => {
                const el = e.currentTarget
                if (el.dataset.fb) return
                el.dataset.fb = '1'
                el.src = '/gurukullogo.png'
              }}
            />
          ) : (
            <Image
              src="/gurukullogo.png"
              alt={brand.logoName || 'Gurukul Gateway — Your Path to Education'}
              width={210}
              height={55}
              priority
              style={{ height: '48px', width: 'auto', maxWidth: '210px' }}
              className="h-10 sm:h-11 md:h-12 lg:h-[3rem] w-auto object-contain drop-shadow-xs"
            />
          )}
          {(brand.logoName && (brand.logoUrl || brand.logoName !== 'Gurukul Gateway' || brand.logoNameColor)) && (
            <span className="font-bold text-sm max-w-[160px] truncate" style={{ color: brand.logoNameColor || '#0f172a' }}>{brand.logoName.slice(0, 26)}</span>
          )}
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 xl:gap-1.5">
            {NAV.map((n) => (
              <NavItem key={n.label} item={n} active={isActive(n.href, pathname, hasHomeDom)} />
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2.5">
          <AuthButton />

          {/* Smooth hardware-accelerated hamburger toggle button */}
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-[#0e1f4d] transition-colors duration-150 active:scale-95 touch-manipulation select-none hover:bg-slate-50 lg:hidden cursor-pointer"
          >
            <div className="relative h-3.5 w-4 flex flex-col justify-between" aria-hidden="true">
              <span
                className={`h-[2px] w-full rounded-full bg-current transition-transform duration-200 ease-out origin-center ${
                  menuOpen ? 'translate-y-[6px] rotate-45' : ''
                }`}
              />
              <span
                className={`h-[2px] w-full rounded-full bg-current transition-opacity duration-150 ${
                  menuOpen ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`h-[2px] w-full rounded-full bg-current transition-transform duration-200 ease-out origin-center ${
                  menuOpen ? '-translate-y-[6px] -rotate-45' : ''
                }`}
              />
            </div>
          </button>
        </div>
      </div>

      {/* GPU-accelerated overlay mobile drawer with zero layout reflows */}
      <div
        id="mobile-menu"
        aria-hidden={!menuOpen}
        className={`absolute inset-x-0 top-full z-50 border-t border-slate-100 bg-white shadow-2xl transition-all duration-200 ease-out lg:hidden ${
          menuOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto visible'
            : 'opacity-0 -translate-y-2 pointer-events-none invisible'
        }`}
      >
        <div className="container-x max-h-[75vh] overflow-y-auto py-3 pb-5">
          <nav aria-label="Mobile">
            <ul>
              {NAV.map((n) => (
                <MobileItem key={n.label} item={n} active={isActive(n.href, pathname, hasHomeDom)} onNavigate={closeMenu} />
              ))}
            </ul>
            <AuthButton mobile />
          </nav>
        </div>
      </div>

      {/* Subtle backdrop overlay for outside tap */}
      <div
        aria-hidden="true"
        onClick={closeMenu}
        className={`fixed inset-0 top-[4.25rem] z-30 bg-black/20 backdrop-blur-[1px] transition-opacity duration-200 lg:hidden ${
          menuOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
        }`}
      />

      {showJumpBar && (
        <div className={menuOpen ? 'hidden lg:block' : 'block'}>
          <JumpBar menuOpen={menuOpen} />
        </div>
      )}
    </header>
  )
}
