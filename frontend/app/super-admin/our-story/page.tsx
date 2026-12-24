'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, PageHeader } from '@/components/admin/ui'
import {
  getOurStoryContent,
  saveOurStoryContent,
  DEFAULT_OUR_STORY,
  getAutomaticPlatformStats,
  type OurStoryContent,
} from '@/lib/site-settings-store'
import { api } from '@/lib/admin-api'
import {
  DEFAULT_HOMEPAGE_EDITORIAL,
  type HomepageEditorialConfig,
} from '@/lib/homepage-editorial-defaults'
import { pushPanelNotification } from '@/components/ui/NotificationBell'

const WALLPAPER_PRESETS = [
  {
    name: 'Modern University Campus',
    url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=2000&q=80',
    thumb: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Heritage Red Brick Academy',
    url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=2000&q=80',
    thumb: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Grand Campus Library Hall',
    url: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=2000&q=80',
    thumb: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Lush Green Residential School Lawn',
    url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=2000&q=80',
    thumb: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Historic European College Tower',
    url: 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=2000&q=80',
    thumb: 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Students & Courtyard Architecture',
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=2000&q=80',
    thumb: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=400&q=70',
  },
]

const ICON_PRESETS = ['🗺️', '🏫', '👨‍🏫', '🤝', '🎯', '📚', '⭐', '🛡️', '📋', '🏆', '💡', '🎓']

export default function SuperAdminOurStoryPage() {
  const [tab, setTab] = useState<'homepage' | 'about'>('homepage')
  const [content, setContent] = useState<OurStoryContent>(DEFAULT_OUR_STORY)
  const [homeCfg, setHomeCfg] = useState<HomepageEditorialConfig>(DEFAULT_HOMEPAGE_EDITORIAL)
  const [homeSaving, setHomeSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setContent(getOurStoryContent())
    api<{ data?: HomepageEditorialConfig } | HomepageEditorialConfig>('/super-admin/homepage-editorial')
      .then((res) => {
        const d = (res && 'data' in res && res.data ? res.data : res) as HomepageEditorialConfig
        if (d && typeof d === 'object' && 'heading' in d) setHomeCfg(d)
      })
      .catch(() => null)
  }, [])

  const saveHomepageEditorial = async (e?: React.FormEvent, override?: HomepageEditorialConfig) => {
    if (e) e.preventDefault()
    setHomeSaving(true)
    const payload = override || homeCfg
    try {
      const res = await api<{ data?: HomepageEditorialConfig } | HomepageEditorialConfig>(
        '/super-admin/homepage-editorial',
        'PUT',
        payload
      )
      const d = (res && 'data' in res && res.data ? res.data : res) as HomepageEditorialConfig
      if (d && typeof d === 'object' && 'heading' in d) setHomeCfg(d)
      try {
        localStorage.setItem('gg_homepage_editorial_ts', String(Date.now()))
        new BroadcastChannel('gg_homepage_editorial_sync').postMessage({ updated: true })
      } catch {}
      pushPanelNotification('Homepage Story', 'Updated post-FAQ editorial section on /home', '/super-admin/our-story')
      notify('✓ Homepage Post-FAQ Story & Clarity section updated live on /home!')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save Homepage Story section.')
    } finally {
      setHomeSaving(false)
    }
  }

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveOurStoryContent(content)
    notify('✓ Our Story content & wallpaper updated live to /about!')
  }

  const handleReset = () => {
    if (confirm('Reset Our Story content & wallpaper to defaults?')) {
      setContent(DEFAULT_OUR_STORY)
      saveOurStoryContent(DEFAULT_OUR_STORY)
      notify('Reset to default content.')
    }
  }

  const handleUpdateStat = (index: number, field: 'value' | 'label' | 'note', val: string) => {
    const nextStats = [...content.stats]
    const cur = nextStats[index]
    if (!cur) return
    nextStats[index] = { ...cur, [field]: val }
    setContent({ ...content, stats: nextStats })
  }

  const handleAddStat = () => {
    setContent({
      ...content,
      stats: [...content.stats, { value: '100+', label: 'New Metric', note: 'Subtitle note' }],
    })
  }

  const handleRemoveStat = (index: number) => {
    if (content.stats.length <= 1) {
      alert('Must keep at least 1 stat.')
      return
    }
    setContent({
      ...content,
      stats: content.stats.filter((_, i) => i !== index),
    })
  }

  const handleUpdatePillar = (
    index: number,
    field: 'icon' | 'title' | 'desc' | 'href' | 'linkText',
    val: string
  ) => {
    const nextPillars = [...content.pillars]
    const cur = nextPillars[index]
    if (!cur) return
    nextPillars[index] = { ...cur, [field]: val }
    setContent({ ...content, pillars: nextPillars })
  }

  const handleAddPillar = () => {
    setContent({
      ...content,
      pillars: [
        ...content.pillars,
        {
          icon: '⭐',
          title: 'New Institutional Pillar',
          desc: 'Describe how GurukulGateway protects parents and delivers verified information.',
          href: '/top-schools',
          linkText: 'Explore More →',
        },
      ],
    })
  }

  const handleRemovePillar = (index: number) => {
    if (content.pillars.length <= 1) {
      alert('Must keep at least 1 pillar.')
      return
    }
    setContent({
      ...content,
      pillars: content.pillars.filter((_, i) => i !== index),
    })
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Our Story & Hero Wallpaper Manager"
          subtitle="Customize the hero wallpaper banner, typography, statistical counters, and institutional pillars on /about."
        />
        <div className="flex items-center gap-2">
          <Link
            href="/about"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs"
          >
            👁️ View Live /about ↗
          </Link>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
          >
            Reset
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 shadow-xs flex items-center justify-between animate-fade-in">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-emerald-700 hover:text-emerald-900">
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('homepage')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
            tab === 'homepage'
              ? 'bg-[#0e1f4d] text-white border-[#0e1f4d]'
              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
          }`}
        >
          Homepage Section (After FAQs)
        </button>
        <button
          type="button"
          onClick={() => setTab('about')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
            tab === 'about'
              ? 'bg-[#0e1f4d] text-white border-[#0e1f4d]'
              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
          }`}
        >
          About Page (/about Wallpaper &amp; Story)
        </button>
      </div>

      {tab === 'homepage' && (
        <form onSubmit={(e) => void saveHomepageEditorial(e)} className="space-y-6">
          <Card title="Homepage Post-FAQ Clarity & Boarding Guide Section">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={homeCfg.enabled}
                      onChange={(e) => setHomeCfg({ ...homeCfg, enabled: e.target.checked })}
                    />
                    Show Section on Homepage (Right After FAQs)
                  </label>
                  <select
                    value={homeCfg.themeMode}
                    onChange={(e) => setHomeCfg({ ...homeCfg, themeMode: e.target.value as 'light' | 'navy' })}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                  >
                    <option value="light">Theme: Light Crisp Slate + Navy Card</option>
                    <option value="navy">Theme: Deep Royal Navy</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/home#gurukul-clarity"
                    target="_blank"
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    👁️ Preview on /home ↗
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Reset Homepage Editorial section to default text?')) {
                        setHomeCfg(DEFAULT_HOMEPAGE_EDITORIAL)
                        void saveHomepageEditorial(undefined, DEFAULT_HOMEPAGE_EDITORIAL)
                      }
                    }}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 cursor-pointer"
                  >
                    Reset Default
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Eyebrow Badge</label>
                  <input
                    type="text"
                    value={homeCfg.eyebrow}
                    onChange={(e) => setHomeCfg({ ...homeCfg, eyebrow: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Main Heading</label>
                  <input
                    type="text"
                    value={homeCfg.heading}
                    onChange={(e) => setHomeCfg({ ...homeCfg, heading: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Main Story Paragraphs (separate paragraphs with a blank line)
                </label>
                <textarea
                  rows={6}
                  value={homeCfg.heroParagraphs.join('\n\n')}
                  onChange={(e) =>
                    setHomeCfg({
                      ...homeCfg,
                      heroParagraphs: e.target.value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Highlight Checklist Lines (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={homeCfg.taglineBullets.join('\n')}
                    onChange={(e) =>
                      setHomeCfg({
                        ...homeCfg,
                        taglineBullets: e.target.value.split('\n').map((l) => l.trim()).filter(Boolean),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-600">Primary CTA Label &amp; URL</label>
                  <input
                    type="text"
                    value={homeCfg.ctaText}
                    onChange={(e) => setHomeCfg({ ...homeCfg, ctaText: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={homeCfg.ctaHref}
                    onChange={(e) => setHomeCfg({ ...homeCfg, ctaHref: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-600">Secondary CTA Label &amp; URL</label>
                  <input
                    type="text"
                    value={homeCfg.secondaryCtaText}
                    onChange={(e) => setHomeCfg({ ...homeCfg, secondaryCtaText: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={homeCfg.secondaryCtaHref}
                    onChange={(e) => setHomeCfg({ ...homeCfg, secondaryCtaHref: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Content Pillar Cards ({homeCfg.pillars.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setHomeCfg({
                        ...homeCfg,
                        pillars: [
                          ...homeCfg.pillars,
                          { badge: 'New Guide', title: 'New Section Title', paragraphs: ['Write section details...'], highlights: [] },
                        ],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0e1f4d] text-white text-xs font-bold cursor-pointer"
                  >
                    + Add Pillar Card
                  </button>
                </div>

                {homeCfg.pillars.map((pil, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#0e1f4d]">Pillar #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setHomeCfg({ ...homeCfg, pillars: homeCfg.pillars.filter((_, i) => i !== idx) })}
                        className="text-xs text-rose-600 font-semibold hover:underline cursor-pointer"
                      >
                        Remove Card
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={pil.badge}
                        onChange={(e) => {
                          const next = [...homeCfg.pillars]
                          next[idx] = { ...pil, badge: e.target.value }
                          setHomeCfg({ ...homeCfg, pillars: next })
                        }}
                        placeholder="Badge label"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={pil.title}
                        onChange={(e) => {
                          const next = [...homeCfg.pillars]
                          next[idx] = { ...pil, title: e.target.value }
                          setHomeCfg({ ...homeCfg, pillars: next })
                        }}
                        placeholder="Card Heading"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
                      />
                    </div>
                    <textarea
                      rows={4}
                      value={pil.paragraphs.join('\n\n')}
                      onChange={(e) => {
                        const next = [...homeCfg.pillars]
                        next[idx] = { ...pil, paragraphs: e.target.value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) }
                        setHomeCfg({ ...homeCfg, pillars: next })
                      }}
                      placeholder="Card Paragraphs (blank line between paragraphs)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={pil.highlights.join('\n')}
                      onChange={(e) => {
                        const next = [...homeCfg.pillars]
                        next[idx] = { ...pil, highlights: e.target.value.split('\n').map((l) => l.trim()).filter(Boolean) }
                        setHomeCfg({ ...homeCfg, pillars: next })
                      }}
                      placeholder="Checklist Highlights (one per line)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="sticky bottom-4 z-30 flex items-center justify-between rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md">
            <div className="text-xs text-slate-500">
              Updates go live immediately after the FAQ section on <strong>/home</strong>.
            </div>
            <button
              type="submit"
              disabled={homeSaving}
              className="rounded-xl bg-[#0e1f4d] px-6 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#173a96] cursor-pointer disabled:opacity-60"
            >
              {homeSaving ? 'Publishing...' : 'Save & Publish to Homepage'}
            </button>
          </div>
        </form>
      )}

      {tab === 'about' && (
      <>
      {/* Live Hero Banner Preview */}
      <Card title="Live Wallpaper & Hero Banner Preview">
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            This is an accurate live preview of how the Hero section appears to visitors on the <strong>/about</strong> page:
          </p>
          <div
            className="relative overflow-hidden rounded-2xl bg-cover bg-center p-8 sm:p-12 text-white shadow-xl transition-all duration-300"
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(11, 31, 77, 0.88), rgba(10, 24, 61, 0.95)), url('${content.wallpaperUrl || DEFAULT_OUR_STORY.wallpaperUrl}')`,
            }}
          >
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:20px_20px]" />
            <div className="relative z-10 space-y-4 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200 backdrop-blur-xs">
                <span className="text-amber-400">★</span>
                {content.eyebrow}
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                {content.title}{' '}
                <span className="text-transparent bg-clip-text bg-linear-to-r from-amber-300 via-emerald-300 to-sky-300">
                  {content.titleHighlight}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
                {content.subtitle}
              </p>
              <div className="pt-2 flex flex-wrap gap-2.5">
                <span className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#0e1f4d] shadow-sm">
                  {content.primaryBtnText}
                </span>
                {Boolean(content.secondaryBtnText) && (
                  <span className="rounded-xl border border-white/60 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs">
                    {content.secondaryBtnText}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. Wallpaper Selection */}
        <Card title="1. Hero Wallpaper Selection">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Curated High-Res Campus Presets (Click to choose)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {WALLPAPER_PRESETS.map((preset) => {
                  const isSelected = content.wallpaperUrl === preset.url
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setContent({ ...content, wallpaperUrl: preset.url })}
                      className={`group relative overflow-hidden rounded-xl border-2 text-left transition-all ${
                        isSelected
                          ? 'border-[#3441d6] shadow-md ring-2 ring-blue-500/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className="h-24 w-full bg-cover bg-center transition-transform duration-200 group-hover:scale-105"
                        style={{ backgroundImage: `url('${preset.thumb}')` }}
                      />
                      <div className="p-2 bg-white flex items-center justify-between">
                        <p className="text-[11px] font-semibold text-slate-800 line-clamp-1">
                          {preset.name}
                        </p>
                        {isSelected && (
                          <span className="h-4 w-4 shrink-0 rounded-full bg-[#3441d6] text-white flex items-center justify-center text-[10px] font-bold">
                            ✓
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Or Custom Wallpaper Image URL / Upload File
                </label>
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#3441d6] hover:bg-[#2834b8] text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer transition shadow-xs">
                  <span>Upload Image (16:9 / 1920x1080)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const reader = new FileReader()
                      reader.onload = () => {
                        const img = new Image()
                        img.onload = () => {
                          const maxW = 1920
                          const maxH = 1080
                          const scale = Math.min(1, maxW / img.width, maxH / img.height)
                          const canvas = document.createElement('canvas')
                          canvas.width = Math.round(img.width * scale)
                          canvas.height = Math.round(img.height * scale)
                          const ctx = canvas.getContext('2d')
                          if (ctx) {
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
                            setContent((prev) => ({ ...prev, wallpaperUrl: canvas.toDataURL('image/jpeg', 0.85) }))
                          } else if (typeof reader.result === 'string') {
                            setContent((prev) => ({ ...prev, wallpaperUrl: reader.result as string }))
                          }
                        }
                        if (typeof reader.result === 'string') img.src = reader.result
                      }
                      reader.readAsDataURL(file)
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>
              <input
                type="url"
                value={content.wallpaperUrl}
                onChange={(e) => setContent({ ...content, wallpaperUrl: e.target.value })}
                placeholder="https://example.com/campus-wallpaper.jpg or upload an image above"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Recommended aspect ratio: 16:9 or 21:9 wide panoramic resolution (min 1920x1080px). Uploaded images are automatically optimized to fit.
              </p>
            </div>
          </div>
        </Card>

        {/* 2. Hero Headlines & Content */}
        <Card title="2. Hero Heading & Buttons">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Eyebrow Badge Text
              </label>
              <input
                type="text"
                value={content.eyebrow}
                onChange={(e) => setContent({ ...content, eyebrow: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Main Title (Prefix)
                </label>
                <input
                  type="text"
                  value={content.title}
                  onChange={(e) => setContent({ ...content, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Title Highlight (Gradient)
                </label>
                <input
                  type="text"
                  value={content.titleHighlight}
                  onChange={(e) => setContent({ ...content, titleHighlight: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Subtitle / Narrative Mission
              </label>
              <textarea
                rows={3}
                value={content.subtitle}
                onChange={(e) => setContent({ ...content, subtitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Primary Button (Amber)
                </label>
                <input
                  type="text"
                  value={content.primaryBtnText}
                  onChange={(e) => setContent({ ...content, primaryBtnText: e.target.value })}
                  placeholder="Button Label"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden"
                />
                <input
                  type="text"
                  value={content.primaryBtnHref}
                  onChange={(e) => setContent({ ...content, primaryBtnHref: e.target.value })}
                  placeholder="Target Link (e.g. /top-schools)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden font-mono"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Secondary Button (Glass)
                </label>
                <input
                  type="text"
                  value={content.secondaryBtnText}
                  onChange={(e) => setContent({ ...content, secondaryBtnText: e.target.value })}
                  placeholder="Button Label"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden"
                />
                <input
                  type="text"
                  value={content.secondaryBtnHref}
                  onChange={(e) => setContent({ ...content, secondaryBtnHref: e.target.value })}
                  placeholder="Target Link (e.g. /admissions/process)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#3441d6] focus:outline-hidden font-mono"
                />
              </div>
            </div>
          </div>
        </Card>

        {/* 3. Stats Counter Section */}
        <Card title="3. Institutional Metric Counters">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-500">
                  These numbers highlight institutional scale directly below the hero wallpaper.
                </p>
                <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                  Choose between live automatic metrics calculated from website data, or custom manual values.
                </p>
              </div>

              {/* Mode Toggle: Automatic vs Manual */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setContent({ ...content, statsMode: 'automatic' })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    content.statsMode !== 'manual'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>⚡ Automatic (Website Data)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContent({ ...content, statsMode: 'manual' })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    content.statsMode === 'manual'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>✏️ Manual (Custom Values)</span>
                </button>
              </div>
            </div>

            {/* AUTOMATIC MODE DISPLAY */}
            {content.statsMode !== 'manual' ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                  <div className="flex items-center gap-2 text-blue-900 font-bold text-xs">
                    <span>⚡ Live Computed Metrics from Website Database</span>
                  </div>
                  <p className="mt-1 text-xs text-blue-800">
                    In <strong>Automatic Mode</strong>, the statistics below are dynamically calculated from real website data: verified schools directory, pan-India state coverage, and parent admissions enquiries.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {getAutomaticPlatformStats().map((stat, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-linear-to-b from-white to-slate-50/60 p-4 shadow-2xs space-y-1.5"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                        Metric #{idx + 1} · Live Data
                      </span>
                      <p className="text-2xl font-extrabold text-[#0e1f4d]">{stat.value}</p>
                      <p className="text-xs font-bold text-slate-800">{stat.label}</p>
                      <p className="text-[11px] text-slate-500">{stat.note}</p>
                    </div>
                  ))}
                </div>

                <div className="text-right pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const autoStats = getAutomaticPlatformStats()
                      setContent({ ...content, statsMode: 'manual', stats: autoStats })
                    }}
                    className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    Want to customize these numbers? Switch to Manual Mode →
                  </button>
                </div>
              </div>
            ) : (
              /* MANUAL MODE DISPLAY */
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <span className="text-xs font-semibold text-amber-900">
                    ✏️ <strong>Manual Mode Active:</strong> You can edit any counter value, label, and note below.
                  </span>
                  <button
                    type="button"
                    onClick={handleAddStat}
                    className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#3441d6] hover:bg-blue-100 transition cursor-pointer"
                  >
                    + Add Metric
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {content.stats.map((stat, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2 relative"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Metric #{idx + 1} (Custom)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveStat(idx)}
                          className="text-xs text-slate-400 hover:text-rose-600 transition cursor-pointer"
                          title="Remove metric"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Value</label>
                          <input
                            type="text"
                            value={stat.value}
                            onChange={(e) => handleUpdateStat(idx, 'value', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0e1f4d]"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Label</label>
                          <input
                            type="text"
                            value={stat.label}
                            onChange={(e) => handleUpdateStat(idx, 'label', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Subtext Note</label>
                        <input
                          type="text"
                          value={stat.note}
                          onChange={(e) => handleUpdateStat(idx, 'note', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* 4. Pillars Section */}
        <Card title="4. Institutional Pillars Cards">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Core commitments and navigation pillars for parents exploring the platform.
              </p>
              <button
                type="button"
                onClick={handleAddPillar}
                className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#3441d6] hover:bg-blue-100 transition"
              >
                + Add Pillar
              </button>
            </div>

            <div className="space-y-3">
              {content.pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{pillar.icon}</span>
                      <span className="text-xs font-bold text-slate-800">Pillar #{idx + 1}: {pillar.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePillar(idx)}
                      className="text-xs text-slate-400 hover:text-rose-600 transition"
                    >
                      ✕ Remove
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">Icon Preset</label>
                      <div className="flex flex-wrap gap-1">
                        {ICON_PRESETS.map((ic) => (
                          <button
                            key={ic}
                            type="button"
                            onClick={() => handleUpdatePillar(idx, 'icon', ic)}
                            className={`h-7 w-7 rounded-lg border text-sm flex items-center justify-center ${
                              pillar.icon === ic
                                ? 'border-[#3441d6] bg-blue-50 font-bold'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {ic}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="sm:col-span-9">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">Title</label>
                      <input
                        type="text"
                        value={pillar.title}
                        onChange={(e) => handleUpdatePillar(idx, 'title', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={pillar.desc}
                      onChange={(e) => handleUpdatePillar(idx, 'desc', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">Action Link Text</label>
                      <input
                        type="text"
                        value={pillar.linkText}
                        onChange={(e) => handleUpdatePillar(idx, 'linkText', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">Link URL</label>
                      <input
                        type="text"
                        value={pillar.href}
                        onChange={(e) => handleUpdatePillar(idx, 'href', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-mono text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Floating / Sticky Save Bar */}
        <div className="sticky bottom-4 z-30 flex items-center justify-between rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md">
          <div className="text-xs text-slate-500">
            Changes are saved live to the visitor experience on <strong>/about</strong>.
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="rounded-xl bg-[#3441d6] px-6 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#2835b0]"
            >
              Save Changes Live
            </button>
          </div>
        </div>
      </form>
      </>
      )}
    </div>
  )
}
