'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import Reveal from './Reveal'
import { resolveClientApiUrl } from '@/lib/api-origin'
import { useSiteBrand } from './SiteBrandContext'

interface SectionHeadingProps {
  eyebrow: string
  title: string
  sectionKey?: string
  /** Use the tighter line height for headings that wrap onto two lines. */
  tight?: boolean
  /** Eyebrow colour utility. */
  eyebrowClass?: string
  titleClass?: string
}

export type SectionMap = Record<string, { eyebrow?: string; title?: string; subtitle?: string; enabled?: boolean; items?: Array<{ title?: string; description?: string; imageUrl?: string; badge?: string; tags?: string[] }>; whyStatsMode?: 'auto' | 'manual'; whyStats?: Array<{ value: string; label: string }> }>

const HomeSectionsContext = createContext<SectionMap | null>(null)

let _cachedSectionPromise: Promise<SectionMap | null> | null = null

export function getCachedSectionMap(): Promise<SectionMap | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  const preview = new URLSearchParams(window.location.search).get('preview') === 'draft'
  if (!preview && _cachedSectionPromise) return _cachedSectionPromise
  const apiBase = resolveClientApiUrl()
  const p = fetch(`${apiBase}/site-brand${preview ? `?preview=draft&_t=${Date.now()}` : ''}`, preview ? { cache: 'no-store' } : undefined)
    .then((r) => (r.ok ? r.json() : null))
    .then((raw) => {
      const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
      return d?.sections && typeof d.sections === 'object' ? (d.sections as SectionMap) : null
    })
    .catch(() => null)
  if (!preview) _cachedSectionPromise = p
  return p
}

export function HomeSectionsProvider({
  initialSections,
  children,
}: Readonly<{ initialSections?: SectionMap | null; children: ReactNode }>) {
  const ctxBrand = useSiteBrand()
  const [sections, setSections] = useState<SectionMap | null>(initialSections ?? ctxBrand?.sections ?? null)

  useEffect(() => {
    if (ctxBrand?.sections && typeof ctxBrand.sections === 'object') {
      setSections(ctxBrand.sections)
      return
    }
    if (initialSections) return
    let alive = true
    void getCachedSectionMap().then((m) => {
      if (alive && m) setSections(m)
    })
    return () => {
      alive = false
    }
  }, [initialSections, ctxBrand?.sections])

  return <HomeSectionsContext.Provider value={sections}>{children}</HomeSectionsContext.Provider>
}

export function useHomeSection(key: string) {
  const ctx = useContext(HomeSectionsContext)
  return ctx?.[key]
}

function resolveSectionKey(eyebrow: string, sectionKey?: string): string | null {
  if (sectionKey) return sectionKey
  const eb = eyebrow.trim().toLowerCase()
  if (eb.includes('blog')) return 'blogs'
  if (eb.includes('curriculum') || eb.includes('board')) return 'boards'
  if (eb.includes('featured')) return 'featured'
  if (eb.includes('recommend')) return 'recommended'
  if (eb.includes('why')) return 'why_us'
  if (eb.includes('budget') || eb.includes('fee')) return 'budget'
  if (eb.includes('rank')) return 'rankings'
  if (eb.includes('counsel')) return 'counselling'
  if (eb.includes('faq')) return 'faq'
  if (eb.includes('explore') || eb.includes('type') || eb.includes('categor')) return 'categories'
  return null
}

export default function SectionHeading({
  eyebrow,
  title,
  sectionKey,
  tight = false,
  eyebrowClass = 'text-[#1d3fb0]',
  titleClass = 'text-[#0e1f4d]',
}: Readonly<SectionHeadingProps>) {
  const ctxSections = useContext(HomeSectionsContext)
  const [fallbackSections, setFallbackSections] = useState<SectionMap | null>(null)

  useEffect(() => {
    if (ctxSections) return
    let alive = true
    void getCachedSectionMap().then((m) => {
      if (alive && m) setFallbackSections(m)
    })
    return () => {
      alive = false
    }
  }, [ctxSections])

  const sections = ctxSections || fallbackSections
  const key = resolveSectionKey(eyebrow, sectionKey)
  const override = key && sections ? sections[key] : undefined
  const finalEyebrow = override?.eyebrow?.trim() ? override.eyebrow : eyebrow
  const finalTitle = override?.title?.trim() ? override.title : title

  return (
    <Reveal>
      <p className={`flex items-center gap-3 text-[0.72rem] font-bold uppercase tracking-[0.2em] ${eyebrowClass}`}>
        <span className="h-[3px] w-8 bg-linear-to-r from-red-500 to-orange-400" />
        {finalEyebrow}
      </p>
      <h2 className={`mt-3 text-h2 font-bold tracking-tight ${tight ? 'leading-[1.1]' : ''} ${titleClass}`}>
        {finalTitle}
      </h2>
      <span className="mt-3 block h-1 w-[72px] rounded-full bg-linear-to-r from-red-500 to-orange-400" />
    </Reveal>
  )
}
