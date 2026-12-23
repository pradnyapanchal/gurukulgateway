'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { api } from '@/lib/admin-api'
import { pushPanelNotification } from '@/components/ui/NotificationBell'
import { ColorPaletteButton } from '@/components/ui/ColorPaletteButton'
import {
  DEFAULT_SECTIONS,
  DEFAULT_THEME,
  SECTION_META,
  THEME_PRESETS,
  getContrastRatio,
  type SectionConfig,
  type ThemeConfig,
} from '@/lib/site-studio-defaults'

interface BrandConfig {
  logoUrl: string
  logoName: string
  logoNameColor: string
  faviconUrl: string
  heroBadge: string
  heroTitle: string
  heroTitleHighlight: string
  heroSubtitle: string
  heroBannerUrl: string
  announcementBanner: string
  topbarLeft: string
  topbarRight: string
  socialFacebook: string
  socialInstagram: string
  socialLinkedin: string
  socialYoutube: string
  socialTwitter: string
  socialWhatsapp: string
  supportEmail: string
  supportPhone: string
  officeAddress1: string
  officeAddress2: string
  officeAddressIconUrl: string
  footerDesc: string
  footerCopyright: string
  seoTitle: string
  seoDescription: string
  theme: ThemeConfig
  sectionOrder: string[]
  sections: Record<string, SectionConfig>
}

const DEFAULT_BRAND: BrandConfig = {
  logoUrl: '',
  logoName: 'Gurukul Gateway',
  logoNameColor: '',
  faviconUrl: '',
  heroBadge: 'A smarter way to choose a school',
  heroTitle: 'Find the right school.',
  heroTitleHighlight: 'Shape a brighter future.',
  heroSubtitle:
    "Discover, compare, and choose the right school for your child's future with trusted information and smarter school search tools.",
  heroBannerUrl: '',
  announcementBanner: '',
  topbarLeft: "Your child's next chapter starts here",
  topbarRight: '100% Verified School Profiles · Free Parent Counselling',
  socialFacebook: '',
  socialInstagram: '',
  socialLinkedin: '',
  socialYoutube: '',
  socialTwitter: '',
  socialWhatsapp: '',
  supportEmail: '',
  supportPhone: '',
  officeAddress1: '4th Floor, Academic Arcade, Connaught Place',
  officeAddress2: 'New Delhi — 110001, India',
  officeAddressIconUrl: '',
  footerDesc: 'Better Schools. Brighter Futures.',
  footerCopyright: '© 2026 Gurukul Gateway. All rights reserved.',
  seoTitle: 'GurukulGateway: Better Schools',
  seoDescription: 'Discover, compare, and choose the right school for your child.',
  theme: { ...DEFAULT_THEME },
  sectionOrder: SECTION_META.map((s) => s.id),
  sections: { ...DEFAULT_SECTIONS },
}

const LIMITS = {
  logoName: 26,
  heroBadge: 45,
  heroTitle: 60,
  heroSubtitle: 180,
  announcementBanner: 120,
  topbarLeft: 60,
  topbarRight: 60,
  seoTitle: 70,
  seoDescription: 165,
}

function readImageFile(file: File, cb: (dataUrl: string) => void) {
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') cb(reader.result)
  }
  reader.readAsDataURL(file)
}

function SiteStudioContent() {
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab')
  const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND)
  const [section, setSection] = useState<'brand' | 'theme' | 'sections' | 'headings' | 'social' | 'hero' | 'seo'>('brand')
  const [hasDraftChanges, setHasDraftChanges] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (tabParam === 'brand' || tabParam === 'theme' || tabParam === 'sections' || tabParam === 'headings' || tabParam === 'social' || tabParam === 'hero' || tabParam === 'seo') {
      setSection(tabParam)
      return
    }
    try {
      const saved = sessionStorage.getItem('gg_studio_tab')
      if (saved === 'brand' || saved === 'theme' || saved === 'sections' || saved === 'headings' || saved === 'social' || saved === 'hero' || saved === 'seo') {
        setSection(saved)
      }
    } catch {}
  }, [tabParam])

  useEffect(() => {
    try {
      sessionStorage.setItem('gg_studio_tab', section)
    } catch {}
  }, [section])

  const mergeBrand = (raw: Partial<BrandConfig>): BrandConfig => {
    const mergedSections: Record<string, SectionConfig> = { ...DEFAULT_SECTIONS }
    if (raw.sections && typeof raw.sections === 'object') {
      for (const [k, v] of Object.entries(raw.sections)) {
        mergedSections[k] = { ...(DEFAULT_SECTIONS[k] || { enabled: true, title: '', subtitle: '' }), ...v }
      }
    }
    return {
      ...DEFAULT_BRAND,
      ...raw,
      theme: { ...DEFAULT_THEME, ...(raw.theme || {}) },
      sectionOrder: Array.isArray(raw.sectionOrder) && raw.sectionOrder.length ? raw.sectionOrder : DEFAULT_BRAND.sectionOrder,
      sections: mergedSections,
    }
  }

  const unwrap = (res: unknown): { brand?: Partial<BrandConfig>; hasDraftChanges?: boolean } => {
    const r = res as { data?: { brand?: Partial<BrandConfig>; hasDraftChanges?: boolean }; brand?: Partial<BrandConfig>; hasDraftChanges?: boolean } | null
    return r?.data && typeof r.data === 'object' ? r.data : (r || {})
  }

  useEffect(() => {
    api<{ brand: BrandConfig; hasDraftChanges?: boolean }>('/super-admin/site-brand')
      .then((res) => {
        const payload = unwrap(res)
        setBrand(mergeBrand(payload.brand || {}))
        setHasDraftChanges(Boolean(payload.hasDraftChanges))
      })
      .catch(() => setErr('Could not load site settings.'))
      .finally(() => setLoading(false))
  }, [])

  const notifyBrandSync = () => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('gg_site_brand_sync')
        ch.postMessage({ type: 'refresh', ts: Date.now() })
        ch.close()
      }
      localStorage.setItem('gg_site_brand_ts', String(Date.now()))
    } catch {}
  }

  const saveDraft = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSaving(true)
    setMsg('')
    setErr('')
    try {
      const res = await api<{ brand: BrandConfig; hasDraftChanges?: boolean }>('/super-admin/site-brand', 'PUT', {
        ...brand,
        publish: false,
      })
      const payload = unwrap(res)
      setBrand(mergeBrand(payload.brand || {}))
      setHasDraftChanges(Boolean(payload.hasDraftChanges))
      setMsg('Saved to Draft! Click "Preview Draft" to review before publishing live.')
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const publishLive = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setPublishing(true)
    setMsg('')
    setErr('')
    try {
      const res = await api<{ brand: BrandConfig; hasDraftChanges?: boolean }>('/super-admin/site-brand', 'PUT', {
        ...brand,
        publish: true,
      })
      const payload = unwrap(res)
      setBrand(mergeBrand(payload.brand || {}))
      setHasDraftChanges(Boolean(payload.hasDraftChanges))
      notifyBrandSync()
      setMsg('Published Live! All changes are now visible on your website.')
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Publish failed')
    } finally {
      setPublishing(false)
    }
  }

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    setBrand((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }))
  }

  const persistReset = async (patch: Partial<BrandConfig>, label: string) => {
    const next = mergeBrand({ ...brand, ...patch })
    setBrand(next)
    try {
      const res = await api<{ brand: BrandConfig; hasDraftChanges?: boolean }>('/super-admin/site-brand', 'PUT', {
        ...next,
        publish: true,
      })
      const payload = unwrap(res)
      setBrand(mergeBrand(payload.brand || next))
      setHasDraftChanges(Boolean(payload.hasDraftChanges))
      setMsg(`${label} reset to default and published live!`)
    } catch {
      setErr('Could not save reset to server.')
    }
  }

  const updateSectionItem = (id: string, patch: Partial<SectionConfig>) => {
    const base = DEFAULT_SECTIONS[id] || { enabled: true, title: '', subtitle: '' }
    setBrand((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [id]: { ...base, ...(prev.sections[id] || {}), ...patch },
      },
    }))
  }

  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= brand.sectionOrder.length) return
    const next = [...brand.sectionOrder]
    const [moved] = next.splice(from, 1)
    if (!moved) return
    next.splice(to, 0, moved)
    setBrand((prev) => ({ ...prev, sectionOrder: next }))
  }

  const contrastChecks = [
    { label: 'Top Bar Text / Background', fg: brand.theme.topbarText, bg: brand.theme.topbarBg },
    { label: 'Header Menu Text / Background', fg: brand.theme.headerText, bg: brand.theme.headerBg },
    { label: 'Primary Button (#fff) / Primary Color', fg: '#ffffff', bg: brand.theme.primary },
    { label: 'Accent Button (#0f172a) / Accent Color', fg: '#0f172a', bg: brand.theme.accent },
    { label: 'Heading Text / Card Background', fg: brand.theme.headingText, bg: brand.theme.cardBg },
    { label: 'Body Text / Page Background', fg: brand.theme.bodyText, bg: brand.theme.pageBg },
    { label: 'Footer Text / Footer Background', fg: brand.theme.footerText, bg: brand.theme.footerBg },
  ]

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900">Site Settings Studio — Theme, Sections, Brand &amp; SEO</h1>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${hasDraftChanges ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
              {hasDraftChanges ? 'Unpublished Draft' : 'Live Synced'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Edits stay in Draft until published. Locked items (Jump-to bar, Search box, Button labels/links &amp; School Cards) stay protected.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => saveDraft()} disabled={saving} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer">
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <a href="/home?preview=draft" target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg border border-blue-300 bg-blue-50 text-blue-700 text-xs font-semibold">
            Preview Draft
          </a>
          <button type="button" onClick={() => void publishLive()} disabled={publishing} className="px-4 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer">
            {publishing ? 'Publishing...' : 'Save & Publish Live'}
          </button>
        </div>
      </div>

      <div className="flex flex-nowrap overflow-x-auto gap-1.5 bg-slate-100 p-1.5 rounded-xl">
        {[
          ['brand', '1. Brand & Logo'],
          ['theme', '2. Theme & Colors'],
          ['sections', '3. Sections & Order'],
          ['hero', '4. Top Bar & Hero'],
          ['social', '5. Socials & Footer'],
          ['seo', '6. Homepage SEO'],
          ['headings', '7. Section Headings'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id as typeof section)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              section === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && (() => { pushPanelNotification('Website Studio', msg, '/super-admin/homepage-brand'); setMsg(''); return null; })()}
      {err && <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">{err}</div>}

      <form onSubmit={(e) => void publishLive(e)} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        {loading ? (
          <div className="text-xs text-slate-400">Loading settings...</div>
        ) : (
          <>
            {section === 'brand' && (
              <div className="space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Brand Identity, Logo, Colors &amp; Favicon</h2>
                  <div className="flex items-center gap-3">
                    <a
                      href="/super-admin/category-contacts"
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Listing Contact Settings →
                    </a>
                    <button type="button" onClick={() => void persistReset({ logoUrl: '', logoName: DEFAULT_BRAND.logoName, logoNameColor: '', faviconUrl: '' }, 'Brand Identity')} className="text-xs text-rose-600 hover:underline cursor-pointer">
                      Reset to Default
                    </button>
                    <button
                      type="button"
                      onClick={() => void publishLive()}
                      disabled={publishing}
                      className="px-3 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer"
                    >
                      {publishing ? 'Applying...' : 'Save & Publish Logo Now'}
                    </button>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <img src={brand.logoUrl || '/gurukullogo.png'} alt="Logo Preview" className="h-10 w-auto object-contain rounded" />
                  <span className="text-base font-extrabold" style={{ color: brand.logoNameColor || '#0f172a' }}>
                    {brand.logoName || 'Gurukul Gateway'}
                  </span>
                  <span className="ml-auto text-[11px] text-slate-400">Live Navbar Preview</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Image (URL or Upload PNG/SVG/JPG)</label>
                    <div className="flex gap-2 items-center">
                      <input value={brand.logoUrl} onChange={(e) => setBrand({ ...brand, logoUrl: e.target.value })} placeholder="https://... or /gurukullogo.png" className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                      <label className="shrink-0 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer">
                        Upload PNG
                        <input
                          type="file"
                          accept="image/*,.png,.jpg,.jpeg,.webp,.svg,.ico"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) readImageFile(f, (url) => setBrand((prev) => ({ ...prev, logoUrl: url })))
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Browser Favicon (URL or Upload .png / .ico / .svg)</label>
                    <div className="flex gap-2 items-center">
                      <input value={brand.faviconUrl} onChange={(e) => setBrand({ ...brand, faviconUrl: e.target.value })} placeholder="https://... or /G.png" className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                      <label className="shrink-0 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer">
                        Upload Icon
                        <input
                          type="file"
                          accept="image/*,.png,.ico,.svg"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) readImageFile(f, (url) => setBrand((prev) => ({ ...prev, faviconUrl: url })))
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Brand / Logo Name</label>
                      <span className="text-[11px] text-slate-400">{brand.logoName.length}/{LIMITS.logoName}</span>
                    </div>
                    <input maxLength={LIMITS.logoName} value={brand.logoName} onChange={(e) => setBrand({ ...brand, logoName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Name Color (All Shades)</label>
                    <ColorPaletteButton
                      value={brand.logoNameColor}
                      onChange={(hex) => setBrand({ ...brand, logoNameColor: hex })}
                      defaultColor="#0f172a"
                      label="Choose Color & Shades"
                    />
                  </div>
                </div>
              </div>
            )}

            {section === 'theme' && (
              <div className="space-y-5">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Theme Colors, Presets, Fonts &amp; Roundness</h2>
                    <p className="text-xs text-slate-500">Button colors &amp; roundness follow your theme even though button text/links stay locked.</p>
                  </div>
                  <button type="button" onClick={() => void persistReset({ theme: { ...DEFAULT_THEME } }, 'Theme')} className="text-xs text-rose-600 hover:underline cursor-pointer">
                    Reset Theme to Default
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {Object.entries(THEME_PRESETS).map(([k, p]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => updateTheme(p.theme)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        brand.theme.preset === k ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-300 bg-white'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-white shadow-xs" style={{ backgroundColor: p.theme.primary }} />
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {([
                    ['primary', 'Primary Color'],
                    ['accent', 'Accent Color'],
                    ['heroBg', 'Hero Background'],
                    ['topbarBg', 'Top Bar Background'],
                    ['topbarText', 'Top Bar Text'],
                    ['headerBg', 'Header Background'],
                    ['headerText', 'Header Menu Text'],
                    ['pageBg', 'Page Background'],
                    ['cardBg', 'Card Background'],
                    ['headingText', 'Heading Text'],
                    ['bodyText', 'Body Text'],
                    ['footerBg', 'Footer Background'],
                    ['footerText', 'Footer Text'],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                      <span className="font-medium text-slate-700">{label}</span>
                      <input
                        type="color"
                        value={(brand.theme as unknown as Record<string, string>)[key] || '#000000'}
                        onChange={(e) => updateTheme({ [key]: e.target.value } as Partial<ThemeConfig>)}
                        className="w-8 h-6 border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Heading Font</label>
                    <select value={brand.theme.headingFont} onChange={(e) => updateTheme({ headingFont: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                      <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                      <option value="Inter">Inter</option>
                      <option value="Source Serif 4">Source Serif 4</option>
                      <option value="Poppins">Poppins</option>
                      <option value="Merriweather">Merriweather</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Body Font</label>
                    <select value={brand.theme.bodyFont} onChange={(e) => updateTheme({ bodyFont: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                      <option value="Inter">Inter</option>
                      <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                      <option value="Poppins">Poppins</option>
                      <option value="System UI">System UI</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Button Roundness</label>
                    <select value={brand.theme.btnRadius} onChange={(e) => updateTheme({ btnRadius: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                      <option value="4px">Sharp (4px)</option>
                      <option value="10px">Rounded (10px)</option>
                      <option value="9999px">Pill (Full)</option>
                    </select>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800">WCAG Contrast Checker (Target ≥ 4.5:1)</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {contrastChecks.map((c) => {
                      const ratio = getContrastRatio(c.fg, c.bg)
                      const ok = ratio >= 4.5
                      return (
                        <div key={c.label} className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                          <span className="text-slate-700">{c.label}</span>
                          <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                            {ratio}:1 {ok ? 'PASS' : 'LOW CONTRAST'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {section === 'headings' && (
              <div className="space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">All Section Headings, Eyebrows &amp; Subtitles</h2>
                    <p className="text-xs text-slate-500">Edit the eyebrow tag, main heading, and subtitle for every homepage section, then click &ldquo;Publish Live&rdquo;.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void persistReset({ sections: { ...DEFAULT_SECTIONS } }, 'All Section Headings')}
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset All Headings
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SECTION_META.map((meta) => {
                    const cfg = brand.sections[meta.id] || DEFAULT_SECTIONS[meta.id]
                    if (!cfg) return null
                    return (
                      <div key={meta.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-slate-900">{meta.label}</span>
                            <p className="text-[10px] text-slate-500">Controls the heading block shown above the {meta.label} section on the homepage.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const def = DEFAULT_SECTIONS[meta.id]
                              if (def) updateSectionItem(meta.id, { eyebrow: '', title: def.title, subtitle: def.subtitle })
                            }}
                            className="text-[11px] text-rose-600 hover:underline cursor-pointer shrink-0"
                          >
                            Reset
                          </button>
                        </div>

                        {/* Live Website Preview */}
                        <div className="rounded-lg bg-[#0d1f4b] px-4 py-3 text-white space-y-1 border border-slate-800">
                          <div className="text-[9px] font-semibold uppercase tracking-widest text-amber-300/90">
                            Live Website Preview
                          </div>
                          {(cfg.eyebrow || meta.label) && (
                            <div className="flex items-center gap-2">
                              <span className="inline-block h-0.5 w-4 rounded bg-gradient-to-r from-rose-500 to-amber-400" />
                              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                                {cfg.eyebrow || meta.label.toUpperCase()}
                              </span>
                            </div>
                          )}
                          <div className="text-sm font-bold leading-snug text-white">
                            {cfg.title || 'Section Heading'}
                          </div>
                          {cfg.subtitle && (
                            <div className="text-[11px] text-slate-300 line-clamp-2">
                              {cfg.subtitle}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <div>
                            <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-0.5">
                              <span>1. Eyebrow Tag <span className="font-normal text-slate-400">(small uppercase text above title)</span></span>
                              <span className="text-slate-400">{(cfg.eyebrow || '').length}/40</span>
                            </div>
                            <input
                              maxLength={40}
                              value={cfg.eyebrow || ''}
                              onChange={(e) => updateSectionItem(meta.id, { eyebrow: e.target.value })}
                              placeholder="e.g. BLOGS, CURRICULUM, FEATURED"
                              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-0.5">
                              <span>2. Main Section Heading <span className="font-normal text-slate-400">(large bold title)</span></span>
                              <span className="text-slate-400">{(cfg.title || '').length}/70</span>
                            </div>
                            <input
                              maxLength={70}
                              value={cfg.title}
                              onChange={(e) => updateSectionItem(meta.id, { title: e.target.value })}
                              placeholder="Section Heading (max 70)"
                              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-0.5">
                              <span>3. Subtitle / Description <span className="font-normal text-slate-400">(short line below heading)</span></span>
                              <span className="text-slate-400">{(cfg.subtitle || '').length}/150</span>
                            </div>
                            <input
                              maxLength={150}
                              value={cfg.subtitle}
                              onChange={(e) => updateSectionItem(meta.id, { subtitle: e.target.value })}
                              placeholder="Section Subtitle (max 150)"
                              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          {meta.id === 'categories' && (
                            <div className="mt-2 pt-2.5 border-t border-slate-200 space-y-2.5">
                              <div className="text-[11px] font-bold text-slate-800">
                                Explore School Type Cards (Image + All Texts, Button Fixed)
                              </div>
                              {(cfg.items && cfg.items.length > 0 ? cfg.items : DEFAULT_SECTIONS.categories?.items || []).map((cardItem, idx) => (
                                <div key={idx} className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-[#0e1f4d]">Card #{idx + 1}: {cardItem.title}</span>
                                    <label className="cursor-pointer rounded-md bg-slate-100 hover:bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                      Upload Image
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0]
                                          if (!file) return
                                          readImageFile(file, (dataUrl) => {
                                            const baseItems = [...(cfg.items && cfg.items.length > 0 ? cfg.items : DEFAULT_SECTIONS.categories?.items || [])]
                                            const cur = baseItems[idx]
                                            baseItems[idx] = { title: cur?.title || '', description: cur?.description || '', badge: cur?.badge || '', tags: cur?.tags || [], imageUrl: dataUrl }
                                            updateSectionItem('categories', { items: baseItems })
                                          })
                                        }}
                                      />
                                    </label>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    <input
                                      value={cardItem.title || ''}
                                      onChange={(e) => {
                                        const baseItems = [...(cfg.items && cfg.items.length > 0 ? cfg.items : DEFAULT_SECTIONS.categories?.items || [])]
                                        const cur = baseItems[idx]
                                        baseItems[idx] = { ...cur, title: e.target.value, description: cur?.description || '' }
                                        updateSectionItem('categories', { items: baseItems })
                                      }}
                                      placeholder="Card Title"
                                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                                    />
                                    <input
                                      value={cardItem.badge || ''}
                                      onChange={(e) => {
                                        const baseItems = [...(cfg.items && cfg.items.length > 0 ? cfg.items : DEFAULT_SECTIONS.categories?.items || [])]
                                        const cur = baseItems[idx]
                                        baseItems[idx] = { ...cur, title: cur?.title || '', description: cur?.description || '', badge: e.target.value }
                                        updateSectionItem('categories', { items: baseItems })
                                      }}
                                      placeholder="Top Right Badge (e.g. Early Learning)"
                                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px]"
                                    />
                                  </div>
                                  <input
                                    value={cardItem.description || ''}
                                    onChange={(e) => {
                                      const baseItems = [...(cfg.items && cfg.items.length > 0 ? cfg.items : DEFAULT_SECTIONS.categories?.items || [])]
                                      const cur = baseItems[idx]
                                      baseItems[idx] = { ...cur, title: cur?.title || '', description: e.target.value }
                                      updateSectionItem('categories', { items: baseItems })
                                    }}
                                    placeholder="Card Description"
                                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px]"
                                  />
                                  <input
                                    value={Array.isArray(cardItem.tags) ? cardItem.tags.join(', ') : ''}
                                    onChange={(e) => {
                                      const baseItems = [...(cfg.items && cfg.items.length > 0 ? cfg.items : DEFAULT_SECTIONS.categories?.items || [])]
                                      const cur = baseItems[idx]
                                      baseItems[idx] = { ...cur, title: cur?.title || '', description: cur?.description || '', tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) }
                                      updateSectionItem('categories', { items: baseItems })
                                    }}
                                    placeholder="Feature tags (comma-separated, e.g. Safe Campus, Age 2-6 yrs)"
                                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px]"
                                  />
                                  <div className="flex items-center gap-2">
                                    {cardItem.imageUrl && (
                                      <img src={cardItem.imageUrl} alt={cardItem.title} className="h-9 w-14 rounded object-cover border border-slate-200 shrink-0" />
                                    )}
                                    <input
                                      value={cardItem.imageUrl || ''}
                                      onChange={(e) => {
                                        const baseItems = [...(cfg.items && cfg.items.length > 0 ? cfg.items : DEFAULT_SECTIONS.categories?.items || [])]
                                        const cur = baseItems[idx]
                                        baseItems[idx] = { ...cur, title: cur?.title || '', description: cur?.description || '', imageUrl: e.target.value }
                                        updateSectionItem('categories', { items: baseItems })
                                      }}
                                      placeholder="https://... or /media/..."
                                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px]"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {meta.id === 'why_us' && (
                            <div className="mt-2 pt-2.5 border-t border-slate-200 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-slate-800">
                                  Trust Numbers Source
                                </span>
                                <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[11px]">
                                  <button
                                    type="button"
                                    onClick={() => updateSectionItem('why_us', { whyStatsMode: 'auto' })}
                                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                                      (cfg.whyStatsMode || 'auto') === 'auto'
                                        ? 'bg-[#0e1f4d] text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                  >
                                    Database Actual Counts (Default)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const existing = cfg.whyStats && cfg.whyStats.length ? cfg.whyStats : [
                                        { value: '500+', label: 'Verified Schools' },
                                        { value: '28', label: 'States Covered' },
                                        { value: '120+', label: 'Cities Covered' },
                                        { value: '10,000+', label: 'Parent Reviews' },
                                        { value: '100%', label: 'Verified Fee Data' },
                                        { value: '6', label: 'Education Boards' },
                                      ]
                                      updateSectionItem('why_us', { whyStatsMode: 'manual', whyStats: existing })
                                    }}
                                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                                      cfg.whyStatsMode === 'manual'
                                        ? 'bg-[#0e1f4d] text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                  >
                                    Manual Custom Numbers
                                  </button>
                                </div>
                              </div>
                              {cfg.whyStatsMode === 'manual' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                  {(cfg.whyStats || []).slice(0, 6).map((st, sIdx) => (
                                    <div key={sIdx} className="flex gap-1.5 bg-white p-1.5 rounded-lg border border-slate-200">
                                      <input
                                        value={st.value}
                                        onChange={(e) => {
                                          const next = [...(cfg.whyStats || [])]
                                          next[sIdx] = { ...st, value: e.target.value }
                                          updateSectionItem('why_us', { whyStats: next })
                                        }}
                                        placeholder="Value (e.g. 500+)"
                                        className="w-20 border border-slate-300 rounded px-2 py-1 text-[11px] font-bold text-[#0e1f4d]"
                                      />
                                      <input
                                        value={st.label}
                                        onChange={(e) => {
                                          const next = [...(cfg.whyStats || [])]
                                          next[sIdx] = { ...st, label: e.target.value }
                                          updateSectionItem('why_us', { whyStats: next })
                                        }}
                                        placeholder="Label"
                                        className="flex-1 min-w-0 border border-slate-300 rounded px-2 py-1 text-[11px]"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {section === 'sections' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Page Sections — Toggle On/Off, Drag to Reorder &amp; Edit</h2>
                    <p className="text-xs text-slate-500">Drag rows or use ↑ / ↓ to reorder sections on the homepage.</p>
                  </div>
                  <button type="button" onClick={() => setBrand((p) => ({ ...p, sectionOrder: DEFAULT_BRAND.sectionOrder, sections: { ...DEFAULT_SECTIONS } }))} className="text-xs text-rose-600 hover:underline cursor-pointer">
                    Reset All Sections
                  </button>
                </div>
                <div className="space-y-2.5">
                  {brand.sectionOrder.map((secId, idx) => {
                    const meta = SECTION_META.find((m) => m.id === secId)
                    const cfg = brand.sections[secId] || DEFAULT_SECTIONS[secId]
                    if (!meta || !cfg) return null
                    return (
                      <div
                        key={secId}
                        draggable
                        onDragStart={() => setDragIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIdx !== null && dragIdx !== idx) moveSection(dragIdx, idx)
                          setDragIdx(null)
                        }}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="cursor-grab text-slate-400 font-bold">⠿</span>
                            <span className="text-xs font-bold text-slate-900">{idx + 1}. {meta.label}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => moveSection(idx, idx - 1)} className="px-2 py-0.5 rounded border bg-white text-xs cursor-pointer">↑</button>
                            <button type="button" onClick={() => moveSection(idx, idx + 1)} className="px-2 py-0.5 rounded border bg-white text-xs cursor-pointer">↓</button>
                            <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                              <input type="checkbox" checked={cfg.enabled} onChange={(e) => updateSectionItem(secId, { enabled: e.target.checked })} />
                              {cfg.enabled ? 'Visible' : 'Hidden'}
                            </label>
                            <button type="button" onClick={() => { const def = DEFAULT_SECTIONS[secId]; if (def) updateSectionItem(secId, def) }} className="text-[11px] text-rose-600 hover:underline cursor-pointer">
                              Reset
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <input maxLength={70} value={cfg.title} onChange={(e) => updateSectionItem(secId, { title: e.target.value })} placeholder="Section Title (max 70)" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                          <input maxLength={150} value={cfg.subtitle} onChange={(e) => updateSectionItem(secId, { subtitle: e.target.value })} placeholder="Section Subtitle (max 150)" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                          <input value={cfg.bannerUrl || ''} onChange={(e) => updateSectionItem(secId, { bannerUrl: e.target.value })} placeholder="Optional Banner/Icon URL" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {section === 'hero' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold text-slate-900">Top Bar &amp; Hero Text / Banner</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setBrand((p) => ({
                        ...p,
                        topbarLeft: DEFAULT_BRAND.topbarLeft,
                        topbarRight: DEFAULT_BRAND.topbarRight,
                        heroBadge: DEFAULT_BRAND.heroBadge,
                        heroTitle: DEFAULT_BRAND.heroTitle,
                        heroSubtitle: DEFAULT_BRAND.heroSubtitle,
                        heroBannerUrl: '',
                        announcementBanner: '',
                      }))
                    }
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset Top Bar &amp; Hero
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Top Bar Left Message</label>
                      <span className="text-[11px] text-slate-400">{brand.topbarLeft.length}/{LIMITS.topbarLeft}</span>
                    </div>
                    <input maxLength={LIMITS.topbarLeft} value={brand.topbarLeft} onChange={(e) => setBrand({ ...brand, topbarLeft: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Top Bar Right Message</label>
                      <span className="text-[11px] text-slate-400">{brand.topbarRight.length}/{LIMITS.topbarRight}</span>
                    </div>
                    <input maxLength={LIMITS.topbarRight} value={brand.topbarRight} onChange={(e) => setBrand({ ...brand, topbarRight: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Hero Eyebrow / Tag</label>
                      <span className="text-[11px] text-slate-400">{brand.heroBadge.length}/{LIMITS.heroBadge}</span>
                    </div>
                    <input maxLength={LIMITS.heroBadge} value={brand.heroBadge} onChange={(e) => setBrand({ ...brand, heroBadge: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Hero Main Heading</label>
                      <span className="text-[11px] text-slate-400">{brand.heroTitle.length}/{LIMITS.heroTitle}</span>
                    </div>
                    <input maxLength={LIMITS.heroTitle} value={brand.heroTitle} onChange={(e) => setBrand({ ...brand, heroTitle: e.target.value })} placeholder="Find the right school." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Hero Golden Highlight Text <span className="font-normal text-amber-600">(shining gold text)</span></label>
                      <span className="text-[11px] text-slate-400">{(brand.heroTitleHighlight || '').length}/40</span>
                    </div>
                    <input maxLength={40} value={brand.heroTitleHighlight || ''} onChange={(e) => setBrand({ ...brand, heroTitleHighlight: e.target.value })} placeholder="Shape a brighter future." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div className="md:col-span-2">
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Hero Subtitle (kept compact so sky &amp; school animations stay visible)</label>
                      <span className="text-[11px] text-slate-400">{brand.heroSubtitle.length}/{LIMITS.heroSubtitle}</span>
                    </div>
                    <textarea rows={2} maxLength={LIMITS.heroSubtitle} value={brand.heroSubtitle} onChange={(e) => setBrand({ ...brand, heroSubtitle: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Background Banner URL (Optional)</label>
                    <input value={brand.heroBannerUrl} onChange={(e) => setBrand({ ...brand, heroBannerUrl: e.target.value })} placeholder="Optional hero banner image URL" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Top Announcement Banner (Optional)</label>
                      <span className="text-[11px] text-slate-400">{brand.announcementBanner.length}/{LIMITS.announcementBanner}</span>
                    </div>
                    <input maxLength={LIMITS.announcementBanner} value={brand.announcementBanner} onChange={(e) => setBrand({ ...brand, announcementBanner: e.target.value })} placeholder="e.g. Admissions Open for 2027–28 Session" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                </div>
              </div>
            )}

            {section === 'social' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold text-slate-900">Social Links, Contact &amp; Footer</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setBrand((p) => ({
                        ...p,
                        socialFacebook: '',
                        socialInstagram: '',
                        socialLinkedin: '',
                        socialYoutube: '',
                        socialTwitter: '',
                        socialWhatsapp: '',
                        supportEmail: '',
                        supportPhone: '',
                        officeAddress1: DEFAULT_BRAND.officeAddress1,
                        officeAddress2: DEFAULT_BRAND.officeAddress2,
                        officeAddressIconUrl: '',
                        footerDesc: DEFAULT_BRAND.footerDesc,
                        footerCopyright: DEFAULT_BRAND.footerCopyright,
                      }))
                    }
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset Footer &amp; Socials
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input value={brand.socialFacebook} onChange={(e) => setBrand({ ...brand, socialFacebook: e.target.value })} placeholder="Facebook URL (https://facebook.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.socialInstagram} onChange={(e) => setBrand({ ...brand, socialInstagram: e.target.value })} placeholder="Instagram URL (https://instagram.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.socialLinkedin} onChange={(e) => setBrand({ ...brand, socialLinkedin: e.target.value })} placeholder="LinkedIn URL (https://linkedin.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.socialYoutube} onChange={(e) => setBrand({ ...brand, socialYoutube: e.target.value })} placeholder="YouTube URL (https://youtube.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.socialTwitter} onChange={(e) => setBrand({ ...brand, socialTwitter: e.target.value })} placeholder="X / Twitter URL (https://x.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.socialWhatsapp} onChange={(e) => setBrand({ ...brand, socialWhatsapp: e.target.value })} placeholder="WhatsApp Link (https://wa.me/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.supportEmail} onChange={(e) => setBrand({ ...brand, supportEmail: e.target.value })} placeholder="Support Email (support@gurukulgateway.com)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.supportPhone} onChange={(e) => setBrand({ ...brand, supportPhone: e.target.value })} placeholder="Support Phone (+91 ...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.footerDesc} onChange={(e) => setBrand({ ...brand, footerDesc: e.target.value })} placeholder="Footer Brand Tagline" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={brand.footerCopyright} onChange={(e) => setBrand({ ...brand, footerCopyright: e.target.value })} placeholder="Footer Copyright Line" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Office Address Line 1 (Shown in Footer)</label>
                    <input value={brand.officeAddress1} onChange={(e) => setBrand({ ...brand, officeAddress1: e.target.value })} placeholder="4th Floor, Academic Arcade, Connaught Place" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Office Address Line 2 (City / Pincode)</label>
                    <input value={brand.officeAddress2} onChange={(e) => setBrand({ ...brand, officeAddress2: e.target.value })} placeholder="New Delhi — 110001, India" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Office Address Pin / Logo Icon URL <span className="font-normal text-slate-400">(optional custom PNG/SVG icon; leave blank for default map pin)</span></label>
                    <div className="flex items-center gap-2">
                      {brand.officeAddressIconUrl && (
                        <img src={brand.officeAddressIconUrl} alt="Address icon preview" className="h-7 w-7 rounded border border-slate-200 object-contain bg-slate-900 p-0.5 shrink-0" />
                      )}
                      <input value={brand.officeAddressIconUrl} onChange={(e) => setBrand({ ...brand, officeAddressIconUrl: e.target.value })} placeholder="https://... or /images/pin-icon.png (blank = default pin)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {section === 'seo' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold text-slate-900">Homepage SEO Title &amp; Meta Description</h2>
                  <button type="button" onClick={() => void persistReset({ seoTitle: DEFAULT_BRAND.seoTitle, seoDescription: DEFAULT_BRAND.seoDescription }, 'Homepage SEO')} className="text-xs text-rose-600 hover:underline cursor-pointer">
                    Reset SEO
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Homepage Title</label>
                      <span className="text-[11px] text-slate-400">{brand.seoTitle.length}/{LIMITS.seoTitle}</span>
                    </div>
                    <input maxLength={LIMITS.seoTitle} value={brand.seoTitle} onChange={(e) => setBrand({ ...brand, seoTitle: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <label>Homepage Meta Description</label>
                      <span className="text-[11px] text-slate-400">{brand.seoDescription.length}/{LIMITS.seoDescription}</span>
                    </div>
                    <textarea rows={3} maxLength={LIMITS.seoDescription} value={brand.seoDescription} onChange={(e) => setBrand({ ...brand, seoDescription: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </form>
    </div>
  )
}

export default function HomepageBrandPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading Site Settings...</div>}>
      <SiteStudioContent />
    </Suspense>
  )
}
