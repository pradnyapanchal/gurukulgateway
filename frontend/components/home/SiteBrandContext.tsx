'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { resolveClientApiUrl } from '@/lib/api-origin'
import type { SectionMap } from './SectionHeading'

export interface SiteBrandData {
  topbarLeft?: string
  topbarRight?: string
  logoUrl?: string
  siteName?: string
  tagline?: string
  faviconUrl?: string
  badgeText?: string
  headline?: string
  headlinePart1?: string
  headlinePart2?: string
  headlinePart3?: string
  subtitle?: string
  supportEmail?: string
  supportPhone?: string
  socialFacebook?: string
  socialInstagram?: string
  socialYoutube?: string
  socialLinkedin?: string
  socialTwitter?: string
  sections?: SectionMap
  sectionOrder?: string[]
  listingGuideConfig?: Record<string, unknown> | null
  [key: string]: unknown
}

const SiteBrandContext = createContext<SiteBrandData | null>(null)

export function SiteBrandProvider({
  initialBrand,
  children,
}: Readonly<{ initialBrand?: SiteBrandData | null; children: ReactNode }>) {
  const [brand, setBrand] = useState<SiteBrandData | null>(initialBrand ?? null)

  useEffect(() => {
    const isPreview =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('preview') === 'draft'

    const fetchBrand = (bust = false) => {
      const apiBase = resolveClientApiUrl()
      const q = isPreview ? `?preview=draft${bust ? `&_t=${Date.now()}` : ''}` : bust ? `?_t=${Date.now()}` : ''
      fetch(`${apiBase}/site-brand${q}`, bust || isPreview ? { cache: 'no-store' } : undefined)
        .then((r) => (r.ok ? r.json() : null))
        .then((raw) => {
          const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
          if (d && typeof d === 'object') setBrand(d as SiteBrandData)
        })
        .catch(() => {})
    }

    if (!initialBrand || isPreview) {
      fetchBrand(isPreview)
    }

    let ch: BroadcastChannel | null = null
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('gg_site_brand_sync')
        ch.onmessage = () => fetchBrand(true)
      }
    } catch {}

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'gg_site_brand_ts') fetchBrand(true)
    }
    window.addEventListener('storage', onStorage)
    return () => {
      ch?.close()
      window.removeEventListener('storage', onStorage)
    }
  }, [initialBrand])

  return <SiteBrandContext.Provider value={brand}>{children}</SiteBrandContext.Provider>
}

export function useSiteBrand(): SiteBrandData | null {
  return useContext(SiteBrandContext)
}
