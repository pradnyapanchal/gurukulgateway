'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { api } from '@/lib/admin-api'

interface BrandConfig {
  logoUrl: string
  logoName: string
  faviconUrl: string
  heroBadge: string
  heroTitle: string
  heroSubtitle: string
  heroBannerUrl: string
  announcementBanner: string
  socialFacebook: string
  socialInstagram: string
  socialLinkedin: string
  socialYoutube: string
  socialTwitter: string
  socialWhatsapp: string
  supportEmail: string
  supportPhone: string
  footerDesc: string
  footerCopyright: string
}

const DEFAULT_BRAND: BrandConfig = {
  logoUrl: '',
  logoName: 'Gurukul Gateway',
  faviconUrl: '',
  heroBadge: 'A smarter way to choose a school',
  heroTitle: 'Find the right school. Shape a brighter future.',
  heroSubtitle: "Discover, compare, and choose the right school for your child's future with trusted information and smarter school search tools.",
  heroBannerUrl: '',
  announcementBanner: '',
  socialFacebook: '',
  socialInstagram: '',
  socialLinkedin: '',
  socialYoutube: '',
  socialTwitter: '',
  socialWhatsapp: '',
  supportEmail: '',
  supportPhone: '',
  footerDesc: '',
  footerCopyright: '',
}

const LIMITS = {
  logoName: 26,
  heroBadge: 45,
  heroTitle: 60,
  heroSubtitle: 180,
  announcementBanner: 120,
}

function HomepageBrandContent() {
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab')
  const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND)
  const [section, setSection] = useState<'brand' | 'social' | 'hero'>('brand')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (tabParam === 'brand' || tabParam === 'social' || tabParam === 'hero') {
      setSection(tabParam)
    }
  }, [tabParam])

  useEffect(() => {
    api<{ brand: BrandConfig }>('/super-admin/site-brand')
      .then((res) => setBrand({ ...DEFAULT_BRAND, ...(res.brand || {}) }))
      .catch(() => setErr('Could not load site settings.'))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMsg('')
    setErr('')
    try {
      const res = await api<{ brand: BrandConfig }>('/super-admin/site-brand', 'PUT', brand)
      setBrand({ ...DEFAULT_BRAND, ...(res.brand || {}) })
      setMsg('Site settings saved & applied live across Navbar, Favicon, Hero & Footer!')
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Site Settings — Brand, Favicon, Socials &amp; Hero Banners</h1>
          <p className="text-xs text-slate-500">
            Segregated site configuration with strict character limits so homepage banners and animations stay unobstructed.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          {[
            ['brand', '1. Brand, Logo & Favicon'],
            ['social', '2. Social Links & Contact'],
            ['hero', '3. Hero & Banners'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id as 'brand' | 'social' | 'hero')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                section === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">{msg}</div>}
      {err && <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">{err}</div>}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        {loading ? (
          <div className="text-xs text-slate-400">Loading settings...</div>
        ) : (
          <>
            {section === 'brand' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Image URL (blank = /gurukullogo.png)</label>
                  <input value={brand.logoUrl} onChange={(e) => setBrand({ ...brand, logoUrl: e.target.value })} placeholder="https://... or /gurukullogo.png" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Browser Favicon URL (.png / .ico / .svg, blank = /G.png)</label>
                  <input value={brand.faviconUrl} onChange={(e) => setBrand({ ...brand, faviconUrl: e.target.value })} placeholder="https://... or /G.png" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <label>Brand / Logo Name</label>
                    <span className="text-[11px] text-slate-400">{brand.logoName.length}/{LIMITS.logoName}</span>
                  </div>
                  <input maxLength={LIMITS.logoName} value={brand.logoName} onChange={(e) => setBrand({ ...brand, logoName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Brand Tagline / Description</label>
                  <input value={brand.footerDesc} onChange={(e) => setBrand({ ...brand, footerDesc: e.target.value })} placeholder="Better Schools. Brighter Futures." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
              </div>
            )}

            {section === 'social' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input value={brand.socialFacebook} onChange={(e) => setBrand({ ...brand, socialFacebook: e.target.value })} placeholder="Facebook URL (https://facebook.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={brand.socialInstagram} onChange={(e) => setBrand({ ...brand, socialInstagram: e.target.value })} placeholder="Instagram URL (https://instagram.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={brand.socialLinkedin} onChange={(e) => setBrand({ ...brand, socialLinkedin: e.target.value })} placeholder="LinkedIn URL (https://linkedin.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={brand.socialYoutube} onChange={(e) => setBrand({ ...brand, socialYoutube: e.target.value })} placeholder="YouTube URL (https://youtube.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={brand.socialTwitter} onChange={(e) => setBrand({ ...brand, socialTwitter: e.target.value })} placeholder="X / Twitter URL (https://x.com/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={brand.socialWhatsapp} onChange={(e) => setBrand({ ...brand, socialWhatsapp: e.target.value })} placeholder="WhatsApp Link (https://wa.me/...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={brand.supportEmail} onChange={(e) => setBrand({ ...brand, supportEmail: e.target.value })} placeholder="Support Email (support@gurukulgateway.com)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={brand.supportPhone} onChange={(e) => setBrand({ ...brand, supportPhone: e.target.value })} placeholder="Support Phone (+91 ...)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>
            )}

            {section === 'hero' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <input maxLength={LIMITS.heroTitle} value={brand.heroTitle} onChange={(e) => setBrand({ ...brand, heroTitle: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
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
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer">
                {saving ? 'Saving...' : 'Save Site Settings'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  )
}

export default function HomepageBrandPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading Site Settings...</div>}>
      <HomepageBrandContent />
    </Suspense>
  )
}
