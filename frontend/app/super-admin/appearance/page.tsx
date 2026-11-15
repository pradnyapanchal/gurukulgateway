'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { IconCheck } from '@/components/admin/icons'
import { api } from '@/lib/admin-api'

type ThemeOption = {
  id: string
  name: string
  desc: string
  bg: string
  card: string
  accent: string
  ink: string
  tag: string
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'executive-light',
    name: 'Executive Light',
    desc: 'Clean corporate white cards with pure slate-50 background and deep slate typography.',
    bg: '#f8fafc',
    card: '#ffffff',
    accent: '#2563eb',
    ink: '#0f172a',
    tag: 'Default Corporate',
  },
  {
    id: 'warm-indigo',
    name: 'Warm Ivory & Indigo',
    desc: 'Warm ivory background with crisp white cards and deep indigo highlights.',
    bg: '#f9fafb',
    card: '#ffffff',
    accent: '#4f46e5',
    ink: '#111827',
    tag: 'Warm Executive',
  },
  {
    id: 'slate-charcoal',
    name: 'Cool Sky Slate',
    desc: 'Cool slate light surfaces with sky blue enterprise accents.',
    bg: '#f1f5f9',
    card: '#ffffff',
    accent: '#0284c7',
    ink: '#0f172a',
    tag: 'Sky Modern',
  },
  {
    id: 'forest-slate',
    name: 'Fresh Sage & Emerald',
    desc: 'Crisp light sage and mint surfaces with emerald green accents.',
    bg: '#f0fdf4',
    card: '#ffffff',
    accent: '#059669',
    ink: '#064e3b',
    tag: 'Clean Sage',
  },
  {
    id: 'plum-amethyst',
    name: 'Soft Plum Amethyst',
    desc: 'Light lavender wash with crisp white cards and violet highlights.',
    bg: '#faf5ff',
    card: '#ffffff',
    accent: '#9333ea',
    ink: '#2e1065',
    tag: 'Soft Violet',
  },
  {
    id: 'navy-coral',
    name: 'Peach Coral Light',
    desc: 'Noticeable peach coral porcelain background with coral and rose highlights.',
    bg: '#fff1f2',
    card: '#ffffff',
    accent: '#f43f5e',
    ink: '#0f172a',
    tag: 'Peach Coral',
  },
  {
    id: 'tuscan-brown',
    name: 'Tuscan Brown & Sandalwood',
    desc: 'Rich earthy sandalwood cream background with golden amber-brown accents.',
    bg: '#fdf8f6',
    card: '#ffffff',
    accent: '#854d0e',
    ink: '#382314',
    tag: 'Tuscan Earth',
  },
  {
    id: 'executive-dark',
    name: 'Midnight Navy Studio',
    desc: 'Deep midnight navy console workspace with electric sapphire accents.',
    bg: '#0b1329',
    card: '#111c38',
    accent: '#38bdf8',
    ink: '#f8fafc',
    tag: 'Dark Executive',
  },
]

type AccentOption = {
  id: string
  name: string
  hex: string
}

const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'blue', name: 'Corporate Blue', hex: '#2563eb' },
  { id: 'coral', name: 'Peach Coral', hex: '#f43f5e' },
  { id: 'brown', name: 'Tuscan Brown', hex: '#854d0e' },
  { id: 'cyan', name: 'Electric Cyan', hex: '#06b6d4' },
  { id: 'pink', name: 'Magenta Pink', hex: '#ec4899' },
  { id: 'indigo', name: 'Deep Indigo', hex: '#4f46e5' },
  { id: 'emerald', name: 'Emerald Green', hex: '#059669' },
  { id: 'amber', name: 'Warm Amber', hex: '#d97706' },
  { id: 'slate', name: 'Neutral Slate', hex: '#475569' },
]

export const SWATCH_BAR_COLORS_24 = [
  { hex: '#2563eb', label: 'Royal Sapphire' },
  { hex: '#1d4ed8', label: 'Deep Blue' },
  { hex: '#0e1f4d', label: 'Gurukul Navy' },
  { hex: '#0284c7', label: 'Sky Blue' },
  { hex: '#06b6d4', label: 'Cyan Ocean' },
  { hex: '#0d9488', label: 'Teal Forest' },
  { hex: '#059669', label: 'Emerald Sage' },
  { hex: '#10b981', label: 'Fresh Mint' },
  { hex: '#84cc16', label: 'Lime Sage' },
  { hex: '#4d7c0f', label: 'Forest Olive' },
  { hex: '#d97706', label: 'Gurukul Amber' },
  { hex: '#f59e0b', label: 'Warm Sun' },
  { hex: '#ea580c', label: 'Tangerine' },
  { hex: '#f43f5e', label: 'Peach Coral' },
  { hex: '#dc2626', label: 'Hot Crimson' },
  { hex: '#e11d48', label: 'Rose Ruby' },
  { hex: '#d946ef', label: 'Electric Fuchsia' },
  { hex: '#ec4899', label: 'Blush Pink' },
  { hex: '#7c3aed', label: 'Regal Violet' },
  { hex: '#9333ea', label: 'Royal Purple' },
  { hex: '#4f46e5', label: 'Deep Indigo' },
  { hex: '#854d0e', label: 'Tuscan Brown' },
  { hex: '#b45309', label: 'Warm Sandalwood' },
  { hex: '#334155', label: 'Executive Slate' },
]

export const QUICK_BACKGROUND_SWATCHES = [
  { hex: '#ffffff', label: 'Pure White', desc: 'Crisp & Clean' },
  { hex: '#f8fafc', label: 'Soft Slate', desc: 'Default Slate-50' },
  { hex: '#f1f5f9', label: 'Cool Porcelain', desc: 'Cool Sky Tint' },
  { hex: '#fefce8', label: 'Warm Ivory', desc: 'Heritage Cream' },
  { hex: '#fff1f2', label: 'Peach Coral', desc: 'Warm Rose-Coral' },
  { hex: '#fdf8f6', label: 'Tuscan Sandalwood', desc: 'Earthy Sandalwood' },
  { hex: '#faf5ff', label: 'Lavender Pearl', desc: 'Soft Amethyst' },
  { hex: '#f0fdf4', label: 'Sage Mint', desc: 'Fresh Ivy League' },
  { hex: '#0b1329', label: 'Midnight Dark', desc: 'Executive Dark Studio' },
]

export const FONT_OPTIONS = [
  { id: 'Inter, sans-serif', name: 'Inter (Modern & Crisp)', family: 'Inter, sans-serif', sample: 'Clean, legible, and modern UI typeface' },
  { id: 'Plus Jakarta Sans, sans-serif', name: 'Plus Jakarta Sans (Contemporary Geometric)', family: 'Plus Jakarta Sans, sans-serif', sample: 'Refined geometric clarity and premium balance' },
  { id: 'var(--font-source-serif), Georgia, serif', name: 'Editorial Serif (Prestigious Heritage)', family: 'var(--font-source-serif), Georgia, serif', sample: 'Classic institutional authority and academic elegance' },
  { id: 'Georgia, serif', name: 'Classic Georgia (Traditional Book)', family: 'Georgia, serif', sample: 'Timeless literary and editorial typography' },
  { id: 'system-ui, -apple-system, sans-serif', name: 'System Native (Ultra Fast)', family: 'system-ui, -apple-system, sans-serif', sample: 'Native OS font rendering with zero network delay' },
]

export default function AppearancePage() {
  const router = useRouter()
  const [currentTheme, setCurrentTheme] = useState('executive-light')
  const [currentAccent, setCurrentAccent] = useState('blue')
  const [customBg, setCustomBg] = useState('#f8fafc')
  const [customCard, setCustomCard] = useState('#ffffff')
  const [customInk, setCustomInk] = useState('#0f172a')
  const [customLine, setCustomLine] = useState('#e2e8f0')
  const [currentFont, setCurrentFont] = useState('Inter, sans-serif')
  const [saveNote, setSaveNote] = useState<string | null>(null)

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('gurukul_admin_theme')
      if (savedTheme) setCurrentTheme(savedTheme)
      const savedAccent = localStorage.getItem('gurukul_admin_accent')
      if (savedAccent) setCurrentAccent(savedAccent)
      const savedFont = localStorage.getItem('gurukul_admin_font')
      if (savedFont) setCurrentFont(savedFont)
      const savedBg = localStorage.getItem('gurukul_admin_custom_bg')
      if (savedBg) setCustomBg(savedBg)
      const savedCard = localStorage.getItem('gurukul_admin_custom_card')
      if (savedCard) setCustomCard(savedCard)
      const savedInk = localStorage.getItem('gurukul_admin_custom_ink')
      if (savedInk) setCustomInk(savedInk)
      const savedLine = localStorage.getItem('gurukul_admin_custom_line')
      if (savedLine) setCustomLine(savedLine)
    } catch {}

    api<{ data: { theme: string; accent: string } }>('/super-admin/account/preferences')
      .then((r) => {
        if (r.data?.theme) {
          setCurrentTheme(r.data.theme)
          try {
            localStorage.setItem('gurukul_admin_theme', r.data.theme)
            document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', r.data.theme))
          } catch {}
        }
        if (r.data?.accent) {
          setCurrentAccent(r.data.accent)
          try {
            localStorage.setItem('gurukul_admin_accent', r.data.accent)
            document.querySelectorAll('[data-admin-accent]').forEach((el) => el.setAttribute('data-admin-accent', r.data.accent))
          } catch {}
        }
      })
      .catch(() => null)
  }, [])

  const notifySaved = (msg: string) => {
    setSaveNote(msg)
    setTimeout(() => setSaveNote(null), 3000)
  }

  const applyTheme = (themeId: string) => {
    setCurrentTheme(themeId)
    // Clear custom overrides when a preset is picked so the preset takes full effect
    try {
      localStorage.setItem('gurukul_admin_theme', themeId)
      localStorage.removeItem('gurukul_admin_custom_bg')
      localStorage.removeItem('gurukul_admin_custom_card')
      localStorage.removeItem('gurukul_admin_custom_ink')
      localStorage.removeItem('gurukul_admin_custom_line')

      const root = document.documentElement
      root.style.removeProperty('--ad-bg')
      root.style.removeProperty('--ad-card')
      root.style.removeProperty('--ad-ink')
      root.style.removeProperty('--ad-line')

      window.dispatchEvent(new Event('admin-theme-changed'))
      document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', themeId))
    } catch {}

    const matching = THEME_OPTIONS.find((t) => t.id === themeId)
    if (matching) {
      setCustomBg(matching.bg)
      setCustomCard(matching.card)
      setCustomInk(matching.ink)
    }

    api('/super-admin/account/preferences', 'PUT', { theme: themeId, accent: currentAccent })
      .then(() => notifySaved('Theme preset applied and saved'))
      .catch(() => null)
  }

  const applyAccent = (accentId: string) => {
    setCurrentAccent(accentId)
    try {
      localStorage.setItem('gurukul_admin_accent', accentId)
      window.dispatchEvent(new Event('admin-theme-changed'))
      document.querySelectorAll('[data-admin-accent]').forEach((el) => el.setAttribute('data-admin-accent', accentId))
    } catch {}
    api('/super-admin/account/preferences', 'PUT', { theme: currentTheme, accent: accentId })
      .then(() => notifySaved('Brand accent saved permanently'))
      .catch(() => null)
  }

  const applyQuickColorSwatch = (hex: string) => {
    try {
      document.documentElement.style.setProperty('--ad-primary', hex)
      document.documentElement.style.setProperty('--ad-primary-dark', hex)
      document.documentElement.style.setProperty('--ad-primary-soft', `${hex}22`)
      localStorage.setItem('gurukul_admin_custom_primary', hex)
      notifySaved(`Accent color set to ${hex}`)
    } catch {}
  }

  const applyCustomColor = (key: 'bg' | 'card' | 'ink' | 'line', value: string) => {
    const root = document.documentElement
    if (key === 'bg') {
      setCustomBg(value)
      root.style.setProperty('--ad-bg', value)
      try { localStorage.setItem('gurukul_admin_custom_bg', value) } catch {}
    } else if (key === 'card') {
      setCustomCard(value)
      root.style.setProperty('--ad-card', value)
      try { localStorage.setItem('gurukul_admin_custom_card', value) } catch {}
    } else if (key === 'ink') {
      setCustomInk(value)
      root.style.setProperty('--ad-ink', value)
      try { localStorage.setItem('gurukul_admin_custom_ink', value) } catch {}
    } else if (key === 'line') {
      setCustomLine(value)
      root.style.setProperty('--ad-line', value)
      try { localStorage.setItem('gurukul_admin_custom_line', value) } catch {}
    }
    notifySaved('Live style updated')
  }

  const applyFont = (fontFamily: string) => {
    setCurrentFont(fontFamily)
    try {
      document.documentElement.style.fontFamily = fontFamily
      localStorage.setItem('gurukul_admin_font', fontFamily)
      notifySaved('Font typography updated')
    } catch {}
  }

  const resetAllStyles = () => {
    try {
      localStorage.removeItem('gurukul_admin_custom_bg')
      localStorage.removeItem('gurukul_admin_custom_card')
      localStorage.removeItem('gurukul_admin_custom_ink')
      localStorage.removeItem('gurukul_admin_custom_line')
      localStorage.removeItem('gurukul_admin_custom_primary')
      localStorage.removeItem('gurukul_admin_font')

      const root = document.documentElement
      root.style.removeProperty('--ad-bg')
      root.style.removeProperty('--ad-card')
      root.style.removeProperty('--ad-ink')
      root.style.removeProperty('--ad-line')
      root.style.removeProperty('--ad-primary')
      root.style.removeProperty('--ad-primary-dark')
      root.style.removeProperty('--ad-primary-soft')
      root.style.fontFamily = 'Inter, sans-serif'
    } catch {}
    applyTheme('executive-light')
    applyAccent('blue')
    setCurrentFont('Inter, sans-serif')
    notifySaved('Reset to default Executive Light styling')
  }

  return (
    <div className="mx-auto w-full space-y-7 max-w-6xl pb-12">
      {/* Top Banner with Gurukul Inspiration Vibe & Back Button */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/40 p-5 sm:p-7 shadow-[0_20px_50px_-15px_rgba(14,31,77,0.08),0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/10 blur-2xl" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-32 w-32 rounded-full bg-amber-400/10 blur-xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
              >
                <span>← Back</span>
              </button>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-xs font-bold text-[#2563eb] shadow-2xs">
                <span className="size-2 rounded-full bg-[#2563eb] animate-pulse" />
                <span>Gurukul Super Admin Theme Studio</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              Appearance &amp; Theme Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Personalize colors, background tones, input field borders, typography fonts, and quick colorbars with zero latency.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={resetAllStyles}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
            >
              Reset to Defaults
            </button>
            <Link
              href="/super-admin"
              className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8] transition"
            >
              Back to Console →
            </Link>
          </div>
        </div>

        {saveNote && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
            <IconCheck className="size-3.5 text-emerald-600" />
            <span>{saveNote}</span>
          </div>
        )}
      </div>

      {/* Section 1: Full-Spectrum Quick Colorbar (24 Swatches + Any Color Picker) */}
      <section className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-(--ad-ink)">Full-Spectrum Colorbar</h2>
            <p className="text-xs text-(--ad-muted)">Click any color to immediately switch the primary action color or pick custom hex</p>
          </div>
          <span className="text-[11px] font-semibold text-(--ad-muted)">24 Curated Swatches</span>
        </div>

        {/* Compact Swatch Colorbar */}
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-(--ad-line) bg-(--ad-bg)">
          {SWATCH_BAR_COLORS_24.map((item) => (
            <button
              key={item.hex}
              type="button"
              onClick={() => applyQuickColorSwatch(item.hex)}
              style={{ backgroundColor: item.hex }}
              title={`${item.label} (${item.hex})`}
              className="size-7 sm:size-8 rounded-lg shadow-2xs transition transform hover:scale-115 active:scale-95 cursor-pointer flex items-center justify-center border border-black/10"
            />
          ))}

          {/* Any Custom Color Rainbow Picker */}
          <label
            title="Pick Any Custom Hex Color"
            className="size-7 sm:size-8 rounded-lg border-2 border-dashed border-slate-400 flex items-center justify-center cursor-pointer hover:border-slate-800 transition bg-white"
          >
            <input
              type="color"
              onChange={(e) => applyQuickColorSwatch(e.target.value)}
              className="sr-only"
            />
            <span className="text-xs font-bold text-slate-600">+</span>
          </label>
        </div>
      </section>

      {/* Section 2: 1-Click Quick Background Changer */}
      <section className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-(--ad-ink)">Quick Background Surface Changer</h2>
            <p className="text-xs text-(--ad-muted)">Instantly switch background tone across clean white, soft ivory, coral, sandalwood or dark</p>
          </div>
          <span className="text-[11px] font-semibold text-(--ad-muted)">9 Surfaces</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {QUICK_BACKGROUND_SWATCHES.map((b) => {
            const isSelected = customBg.toLowerCase() === b.hex.toLowerCase()
            return (
              <button
                key={b.hex}
                type="button"
                onClick={() => {
                  applyCustomColor('bg', b.hex)
                  if (b.hex === '#0b1329') {
                    applyCustomColor('ink', '#f8fafc')
                    applyCustomColor('card', '#111c38')
                  } else {
                    applyCustomColor('ink', '#0f172a')
                    applyCustomColor('card', '#ffffff')
                  }
                }}
                className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/25 bg-(--ad-primary-soft)/20 shadow-xs'
                    : 'border-(--ad-line) hover:border-(--ad-primary) hover:bg-(--ad-bg)'
                }`}
              >
                <span className="size-4.5 rounded-md border border-black/10 shadow-2xs shrink-0" style={{ backgroundColor: b.hex }} />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-(--ad-ink) truncate">{b.label}</p>
                  <p className="text-[9px] text-(--ad-muted) truncate">{b.desc}</p>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Section 3: Theme Color Presets */}
      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-(--ad-ink)">Theme Color Modes</h2>
          <p className="text-xs text-(--ad-muted)">
            Choose the base atmosphere and surface tone for all administrative consoles.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {THEME_OPTIONS.map((t) => {
            const isSelected = currentTheme === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTheme(t.id)}
                className={`group relative flex flex-col rounded-xl border p-4 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/40 shadow-md bg-(--ad-card)'
                    : 'border-(--ad-line) bg-(--ad-card) hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/20 hover:shadow-md active:bg-(--ad-primary-soft)/35 active:scale-[0.99] shadow-xs'
                }`}
              >
                {/* Visual Palette Swatches */}
                <div
                  className="mb-3 flex h-12 w-full overflow-hidden rounded-lg border border-black/10 shadow-inner"
                  style={{ backgroundColor: t.bg }}
                >
                  <div className="flex flex-1 items-center justify-center p-2" style={{ backgroundColor: t.card }}>
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: t.accent }} />
                      <span className="h-2 w-10 rounded-full" style={{ backgroundColor: t.accent, opacity: 0.3 }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <p className={`text-xs font-bold transition ${isSelected ? 'text-(--ad-primary)' : 'text-(--ad-ink) group-hover:text-(--ad-primary)'}`}>
                    {t.name}
                  </p>
                  <span className="rounded-md border border-(--ad-line) bg-(--ad-bg) px-1.5 py-0.5 text-[0.62rem] font-semibold text-(--ad-muted)">
                    {t.tag}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-(--ad-muted) line-clamp-2">{t.desc}</p>

                {isSelected && (
                  <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-(--ad-primary)">
                    <IconCheck className="h-3 w-3" /> Active mode
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* Section 4: Fine-Tuned Surface, Input Field & Font Pickers */}
      <section className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 space-y-4 shadow-2xs">
        <div>
          <h2 className="text-sm font-semibold text-(--ad-ink)">Surface, Input Field &amp; Typography Color Customizer</h2>
          <p className="text-xs text-(--ad-muted)">
            Fine-tune exact hex shades for background tone, font text ink, card surfaces, and input field borders.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Workspace Background */}
          <div className="p-3 rounded-xl border border-(--ad-line) bg-(--ad-bg) space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-(--ad-ink)">Background Tone</label>
              <span className="text-[11px] font-mono text-(--ad-muted)">{customBg}</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customBg.startsWith('#') ? customBg : '#f8fafc'}
                onChange={(e) => applyCustomColor('bg', e.target.value)}
                className="size-8 rounded-lg border border-(--ad-line) cursor-pointer p-0"
              />
              <input
                type="text"
                value={customBg}
                onChange={(e) => applyCustomColor('bg', e.target.value)}
                className="h-8 flex-1 rounded-lg border border-(--ad-line) bg-(--ad-card) px-2.5 text-xs font-mono text-(--ad-ink)"
              />
            </div>
          </div>

          {/* Typography Font Ink */}
          <div className="p-3 rounded-xl border border-(--ad-line) bg-(--ad-bg) space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-(--ad-ink)">Font / Text Color</label>
              <span className="text-[11px] font-mono text-(--ad-muted)">{customInk}</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customInk.startsWith('#') ? customInk : '#0f172a'}
                onChange={(e) => applyCustomColor('ink', e.target.value)}
                className="size-8 rounded-lg border border-(--ad-line) cursor-pointer p-0"
              />
              <input
                type="text"
                value={customInk}
                onChange={(e) => applyCustomColor('ink', e.target.value)}
                className="h-8 flex-1 rounded-lg border border-(--ad-line) bg-(--ad-card) px-2.5 text-xs font-mono text-(--ad-ink)"
              />
            </div>
          </div>

          {/* Card & Panel Surface */}
          <div className="p-3 rounded-xl border border-(--ad-line) bg-(--ad-bg) space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-(--ad-ink)">Card &amp; Panel Surface</label>
              <span className="text-[11px] font-mono text-(--ad-muted)">{customCard}</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customCard.startsWith('#') ? customCard : '#ffffff'}
                onChange={(e) => applyCustomColor('card', e.target.value)}
                className="size-8 rounded-lg border border-(--ad-line) cursor-pointer p-0"
              />
              <input
                type="text"
                value={customCard}
                onChange={(e) => applyCustomColor('card', e.target.value)}
                className="h-8 flex-1 rounded-lg border border-(--ad-line) bg-(--ad-card) px-2.5 text-xs font-mono text-(--ad-ink)"
              />
            </div>
          </div>

          {/* Input Field Border & Line */}
          <div className="p-3 rounded-xl border border-(--ad-line) bg-(--ad-bg) space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-(--ad-ink)">Input Border &amp; Lines</label>
              <span className="text-[11px] font-mono text-(--ad-muted)">{customLine}</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customLine.startsWith('#') ? customLine : '#e2e8f0'}
                onChange={(e) => applyCustomColor('line', e.target.value)}
                className="size-8 rounded-lg border border-(--ad-line) cursor-pointer p-0"
              />
              <input
                type="text"
                value={customLine}
                onChange={(e) => applyCustomColor('line', e.target.value)}
                className="h-8 flex-1 rounded-lg border border-(--ad-line) bg-(--ad-card) px-2.5 text-xs font-mono text-(--ad-ink)"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Typography Font Family Selection */}
      <section className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 space-y-3.5 shadow-2xs">
        <div>
          <h2 className="text-sm font-semibold text-(--ad-ink)">Typography Font Family</h2>
          <p className="text-xs text-(--ad-muted)">Choose the typeface rendered across the Super Admin portal</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {FONT_OPTIONS.map((f) => {
            const isSelected = currentFont === f.family
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => applyFont(f.family)}
                className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                  isSelected
                    ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/30 bg-(--ad-primary-soft)/25 shadow-xs'
                    : 'border-(--ad-line) bg-(--ad-bg) hover:border-(--ad-primary) hover:bg-(--ad-card)'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-(--ad-ink)" style={{ fontFamily: f.family }}>
                    {f.name}
                  </p>
                  <p className="text-[11px] text-(--ad-muted) truncate" style={{ fontFamily: f.family }}>
                    {f.sample}
                  </p>
                </div>
                {isSelected && (
                  <span className="size-5 rounded-full bg-(--ad-primary) text-white flex items-center justify-center text-xs font-bold shrink-0">
                    ✓
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* Section 6: Brand Accent Badges */}
      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-(--ad-ink)">Preset Accent Highlights</h2>
          <p className="text-xs text-(--ad-muted)">
            Quick accents for active tabs, action buttons, links, and badges.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {ACCENT_OPTIONS.map((a) => {
            const isSelected = currentAccent === a.id
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => applyAccent(a.id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  isSelected
                    ? 'border-(--ad-primary) bg-(--ad-primary) text-white font-semibold shadow-xs ring-2 ring-(--ad-primary)/30'
                    : 'border-(--ad-line) bg-(--ad-card) text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full border border-black/15 shadow-xs" style={{ backgroundColor: a.hex }} />
                <span>{a.name}</span>
                {isSelected && <IconCheck className="ml-0.5 h-3 w-3 text-white" />}
              </button>
            )
          })}
        </div>
      </section>

      {/* Section 7: Live Interactive Component Preview Sandbox */}
      <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-(--ad-ink)">Live Interactive Component Preview</h2>
          <p className="text-xs text-(--ad-muted)">
            Immediately reflects your selected theme, font, and custom colors in real time.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Sample KPI */}
          <div className="rounded-lg border border-(--ad-line) bg-(--ad-bg) p-4">
            <p className="text-xs font-medium text-(--ad-muted)">Total Schools</p>
            <p className="mt-1 text-2xl font-bold text-(--ad-ink)">1,666</p>
            <p className="mt-0.5 text-[0.7rem] text-(--ad-primary) font-medium">Pan-India footprint</p>
          </div>

          {/* Sample Interactive Input & Select */}
          <div className="flex flex-col justify-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) p-4">
            <label className="text-[11px] font-semibold text-(--ad-ink)">Input Field Preview</label>
            <input
              type="text"
              defaultValue="Admissions Lead Search"
              className="h-8 rounded-lg border border-(--ad-line) bg-(--ad-card) px-2.5 text-xs text-(--ad-ink) outline-none focus:border-(--ad-primary)"
            />
          </div>

          {/* Sample Buttons & Badges */}
          <div className="flex flex-col justify-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) p-4">
            <button
              type="button"
              className="rounded-lg bg-(--ad-primary) px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110 active:brightness-95 cursor-pointer"
            >
              Primary Action Button
            </button>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Active Paid</span>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Free Tier (5 Leads)</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
