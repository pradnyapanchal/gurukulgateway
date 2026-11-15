'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export interface OwnerThemeConfig {
  presetId: string
  accentColor: string
  backgroundColor: string
  cardColor: string
  fontColor: string
  inputBg: string
  inputBorder: string
  fontFamily: string
}

export const GURUKUL_DEFAULT_THEME: OwnerThemeConfig = {
  presetId: 'gurukul-classic',
  accentColor: '#2563eb', // Royal Sapphire
  backgroundColor: '#f8fafc', // Soft Slate
  cardColor: '#ffffff',
  fontColor: '#0e1f4d', // Gurukul Navy
  inputBg: '#f8fafc',
  inputBorder: '#cbd5e1',
  fontFamily: 'Inter, sans-serif',
}

export const THEME_PRESETS: Array<{
  id: string
  name: string
  desc: string
  accent: string
  bg: string
  card: string
  fontColor: string
  inputBg: string
  inputBorder: string
  tag: string
}> = [
  {
    id: 'gurukul-classic',
    name: 'Gurukul Navy & Royal Blue',
    desc: 'Official Gurukul Gateway aesthetic: crisp white cards, deep navy ink, and royal sapphire blue highlights.',
    accent: '#2563eb',
    bg: '#f8fafc',
    card: '#ffffff',
    fontColor: '#0e1f4d',
    inputBg: '#f8fafc',
    inputBorder: '#cbd5e1',
    tag: 'Default Official',
  },
  {
    id: 'warm-amber',
    name: 'Gurukul Heritage & Gold',
    desc: 'Warm ivory background with rich golden amber accents and deep mahogany navy typography.',
    accent: '#d97706',
    bg: '#fefce8',
    card: '#ffffff',
    fontColor: '#1c1917',
    inputBg: '#fffbeb',
    inputBorder: '#fde68a',
    tag: 'Warm Heritage',
  },
  {
    id: 'emerald-ivy',
    name: 'Emerald Ivy League',
    desc: 'Prestigious academic green with clean white surface and refined slate typography.',
    accent: '#059669',
    bg: '#f0fdf4',
    card: '#ffffff',
    fontColor: '#064e3b',
    inputBg: '#f7fee7',
    inputBorder: '#a7f3d0',
    tag: 'Academic Elite',
  },
  {
    id: 'sky-slate',
    name: 'Cool Sky & Steel',
    desc: 'Cool sky blue enterprise surfaces with sleek modern steel accents.',
    accent: '#0284c7',
    bg: '#f0f9ff',
    card: '#ffffff',
    fontColor: '#0c4a6e',
    inputBg: '#f8fafc',
    inputBorder: '#bae6fd',
    tag: 'Modern Sky',
  },
  {
    id: 'regal-violet',
    name: 'Regal Violet & Amethyst',
    desc: 'Executive royal purple highlights with pristine white cards and midnight ink.',
    accent: '#7c3aed',
    bg: '#faf5ff',
    card: '#ffffff',
    fontColor: '#1e1b4b',
    inputBg: '#fdf4ff',
    inputBorder: '#ddd6fe',
    tag: 'Regal Executive',
  },
  {
    id: 'rose-wine',
    name: 'Crimson Rose & Ruby',
    desc: 'Sophisticated wine and blush tones for prominent school branding.',
    accent: '#e11d48',
    bg: '#fff1f2',
    card: '#ffffff',
    fontColor: '#4c0519',
    inputBg: '#fff1f2',
    inputBorder: '#fecdd3',
    tag: 'Rose Prestige',
  },
  {
    id: 'executive-dark',
    name: 'Midnight Navy Studio',
    desc: 'High-contrast executive dark workspace with electric blue accents and deep slate surfaces.',
    accent: '#38bdf8',
    bg: '#0b1329',
    card: '#111c38',
    fontColor: '#f8fafc',
    inputBg: '#1e293b',
    inputBorder: '#334155',
    tag: 'Dark Executive',
  },
]

export const SWATCH_COLORS = [
  '#2563eb', // Royal Blue
  '#1d4ed8', // Deep Sapphire
  '#0284c7', // Sky Blue
  '#0d9488', // Teal
  '#059669', // Emerald Green
  '#16a34a', // Fresh Green
  '#d97706', // Gurukul Amber
  '#ea580c', // Bright Orange
  '#dc2626', // Crimson Red
  '#e11d48', // Rose Ruby
  '#7c3aed', // Purple Violet
  '#4f46e5', // Deep Indigo
  '#0e1f4d', // Gurukul Navy
  '#334155', // Slate Grey
  '#0f172a', // Midnight Black
]

export const FONT_OPTIONS = [
  { id: 'Inter, sans-serif', name: 'Inter (Modern & Crisp)', family: 'Inter, sans-serif', sample: 'Modern, clean & highly legible' },
  { id: 'var(--font-source-serif), Georgia, serif', name: 'Editorial Serif (Prestigious Heritage)', family: 'var(--font-source-serif), Georgia, serif', sample: 'Classic, authoritative & academic' },
  { id: 'Plus Jakarta Sans, sans-serif', name: 'Plus Jakarta Sans (Contemporary Geometric)', family: 'Plus Jakarta Sans, sans-serif', sample: 'Friendly, modern & elegant' },
  { id: 'Georgia, serif', name: 'Classic Georgia (Traditional Book)', family: 'Georgia, serif', sample: 'Timeless institutional typography' },
  { id: 'system-ui, -apple-system, sans-serif', name: 'System Native (Ultra Fast)', family: 'system-ui, -apple-system, sans-serif', sample: 'Native OS font rendering' },
]

export default function OwnerAppearancePage() {
  const [config, setConfig] = useState<OwnerThemeConfig>(GURUKUL_DEFAULT_THEME)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  // Load saved theme on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('gurukul_owner_theme_config')
      if (saved) {
        const parsed = JSON.parse(saved) as OwnerThemeConfig
        setConfig(parsed)
      }
    } catch {}
  }, [])

  const applyConfig = (newConfig: OwnerThemeConfig, msg = 'Theme updated and applied live') => {
    setConfig(newConfig)
    try {
      localStorage.setItem('gurukul_owner_theme_config', JSON.stringify(newConfig))
      localStorage.setItem('gurukul_owner_theme', newConfig.presetId)

      // Apply CSS variables live to document
      const root = document.documentElement
      root.style.setProperty('--owner-primary', newConfig.accentColor)
      root.style.setProperty('--owner-bg', newConfig.backgroundColor)
      root.style.setProperty('--owner-card', newConfig.cardColor)
      root.style.setProperty('--owner-ink', newConfig.fontColor)
      root.style.setProperty('--owner-input-bg', newConfig.inputBg)
      root.style.setProperty('--owner-input-border', newConfig.inputBorder)
      root.style.setProperty('--owner-font', newConfig.fontFamily)

      // Notify other components/tabs
      window.dispatchEvent(new Event('owner-theme-changed'))
      window.dispatchEvent(new Event('storage'))
    } catch {}

    setSavedMsg(msg)
    setTimeout(() => setSavedMsg(null), 3500)
  }

  const selectPreset = (preset: typeof THEME_PRESETS[0]) => {
    const updated: OwnerThemeConfig = {
      presetId: preset.id,
      accentColor: preset.accent,
      backgroundColor: preset.bg,
      cardColor: preset.card,
      fontColor: preset.fontColor,
      inputBg: preset.inputBg,
      inputBorder: preset.inputBorder,
      fontFamily: config.fontFamily,
    }
    applyConfig(updated, `Switched to ${preset.name}`)
  }

  const resetToDefault = () => {
    applyConfig(GURUKUL_DEFAULT_THEME, 'Reset to Gurukul Classic Default')
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Banner with Gurukul Inspiration Vibe */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/40 p-5 sm:p-7 shadow-[0_20px_50px_-15px_rgba(14,31,77,0.08),0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/10 blur-2xl" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-32 w-32 rounded-full bg-amber-400/10 blur-xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-xs font-bold text-[#2563eb] shadow-2xs">
              <span className="size-2 rounded-full bg-[#2563eb] animate-pulse" />
              <span>Gurukul Gateway Design Studio</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              Appearance & Theme Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Personalize your School Owner portal with custom colorbars, brand palettes, font typography, background surfaces, and input field styling.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={resetToDefault}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
            >
              Reset to Default
            </button>
            <Link
              href="/owner/dashboard"
              className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8] transition"
            >
              Back to Dashboard →
            </Link>
          </div>
        </div>

        {savedMsg && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            <span>✓ {savedMsg}</span>
          </div>
        )}
      </div>

      {/* Grid: Left Controls (Presets, Colorbar, Font, Inputs) + Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 7 Cols */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Quick Theme Presets */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Theme Color Modes</h2>
                <p className="text-xs text-slate-500">Pick an enterprise preset crafted for school management</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">7 Modes</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {THEME_PRESETS.map((p) => {
                const isSelected = config.presetId === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={`relative text-left p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20 bg-blue-50/40 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0e1f4d] truncate">{p.name}</span>
                      {isSelected ? (
                        <span className="size-4 rounded-full bg-[#2563eb] text-white flex items-center justify-center text-[10px] font-bold">
                          ✓
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400 px-1.5 py-0.5 rounded-md bg-slate-100">
                          {p.tag}
                        </span>
                      )}
                    </div>

                    {/* Color palette preview strip */}
                    <div className="flex items-center gap-1.5">
                      <span className="size-4 rounded-md border border-slate-200 shadow-2xs" style={{ background: p.bg }} title="Background" />
                      <span className="size-4 rounded-md border border-slate-200 shadow-2xs" style={{ background: p.card }} title="Card Surface" />
                      <span className="size-4 rounded-md shadow-2xs" style={{ background: p.accent }} title="Brand Accent" />
                      <span className="size-4 rounded-md shadow-2xs" style={{ background: p.fontColor }} title="Font Color" />
                      <span className="size-4 rounded-md border border-slate-300 shadow-2xs" style={{ background: p.inputBg }} title="Input Field" />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Section 2: Interactive Colorbar Swatches */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Quick Colorbar Palettes</h2>
              <p className="text-xs text-slate-500">Tap any color to instantly change the brand primary accent</p>
            </div>

            {/* Horizontal Colorbar */}
            <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/80">
              {SWATCH_COLORS.map((hex) => {
                const isActive = config.accentColor.toLowerCase() === hex.toLowerCase()
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      applyConfig({ ...config, presetId: 'custom', accentColor: hex })
                    }}
                    style={{ backgroundColor: hex }}
                    title={hex}
                    className={`size-7 sm:size-8 rounded-lg shadow-2xs transition transform hover:scale-110 cursor-pointer flex items-center justify-center ${
                      isActive ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
                    }`}
                  >
                    {isActive && <span className="text-white text-xs font-bold drop-shadow-md">✓</span>}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Section 3: Fine-Tuned Custom Color Pickers (Background, Font, Input Fields) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Color Customizer for Surfaces & Inputs</h2>
              <p className="text-xs text-slate-500">Customize the background, typography ink, and input field aesthetics</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Brand Primary Accent */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Primary Brand Accent</label>
                  <span className="text-[11px] font-mono text-slate-500">{config.accentColor}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.accentColor}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', accentColor: e.target.value })}
                    className="size-8 rounded-lg border border-slate-300 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={config.accentColor}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', accentColor: e.target.value })}
                    className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Background Color */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Workspace Background</label>
                  <span className="text-[11px] font-mono text-slate-500">{config.backgroundColor}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.backgroundColor.startsWith('#') ? config.backgroundColor : '#f8fafc'}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', backgroundColor: e.target.value })}
                    className="size-8 rounded-lg border border-slate-300 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={config.backgroundColor}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', backgroundColor: e.target.value })}
                    className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Font / Text Ink Color */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Typography Font Color</label>
                  <span className="text-[11px] font-mono text-slate-500">{config.fontColor}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.fontColor.startsWith('#') ? config.fontColor : '#0e1f4d'}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', fontColor: e.target.value })}
                    className="size-8 rounded-lg border border-slate-300 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={config.fontColor}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', fontColor: e.target.value })}
                    className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Input Field Background */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Input Field Background</label>
                  <span className="text-[11px] font-mono text-slate-500">{config.inputBg}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.inputBg.startsWith('#') ? config.inputBg : '#f8fafc'}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', inputBg: e.target.value })}
                    className="size-8 rounded-lg border border-slate-300 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={config.inputBg}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', inputBg: e.target.value })}
                    className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Input Field Border */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Input Field Border Color</label>
                  <span className="text-[11px] font-mono text-slate-500">{config.inputBorder}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.inputBorder.startsWith('#') ? config.inputBorder : '#cbd5e1'}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', inputBorder: e.target.value })}
                    className="size-8 rounded-lg border border-slate-300 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={config.inputBorder}
                    onChange={(e) => applyConfig({ ...config, presetId: 'custom', inputBorder: e.target.value })}
                    className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Font Family Selection */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Typography Font Family</h2>
              <p className="text-xs text-slate-500">Choose the typeface used across your owner management workspace</p>
            </div>

            <div className="space-y-2">
              {FONT_OPTIONS.map((f) => {
                const isSelected = config.fontFamily === f.family
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => applyConfig({ ...config, fontFamily: f.family })}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                      isSelected
                        ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20 bg-blue-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900" style={{ fontFamily: f.family }}>
                        {f.name}
                      </p>
                      <p className="text-[11px] text-slate-500" style={{ fontFamily: f.family }}>
                        {f.sample}
                      </p>
                    </div>

                    {isSelected && (
                      <span className="size-5 rounded-full bg-[#2563eb] text-white flex items-center justify-center text-xs font-bold shrink-0">
                        ✓
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Preview */}
        <div className="lg:col-span-5 sticky top-20 space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live Real-Time Preview
            </span>
            <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-semibold">
              ● Synced Live
            </span>
          </div>

          {/* Interactive Preview Surface applying the chosen variables */}
          <div
            className="rounded-2xl md:rounded-3xl p-5 sm:p-6 border shadow-lg transition-all duration-200 relative overflow-hidden"
            style={{
              backgroundColor: config.backgroundColor,
              color: config.fontColor,
              fontFamily: config.fontFamily,
              borderColor: config.inputBorder,
            }}
          >
            {/* Ambient preview glow */}
            <div
              className="pointer-events-none absolute -inset-2 rounded-3xl blur-2xl opacity-40"
              style={{ background: `radial-gradient(circle, ${config.accentColor} 0%, transparent 70%)` }}
            />

            {/* Inner Preview Card */}
            <div
              className="relative z-10 rounded-2xl p-4 sm:p-5 border shadow-sm space-y-4"
              style={{
                backgroundColor: config.cardColor,
                borderColor: config.inputBorder,
              }}
            >
              {/* Header preview */}
              <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: config.inputBorder }}>
                <div>
                  <span
                    className="inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider mb-1"
                    style={{ backgroundColor: `${config.accentColor}18`, color: config.accentColor }}
                  >
                    Portal Preview
                  </span>
                  <h3 className="text-base sm:text-lg font-bold" style={{ color: config.fontColor }}>
                    Oakridge International
                  </h3>
                </div>
                <div
                  className="size-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-xs"
                  style={{ backgroundColor: config.accentColor }}
                >
                  GG
                </div>
              </div>

              {/* Sample form fields */}
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold mb-1" style={{ color: config.fontColor }}>
                    School Contact Email
                  </label>
                  <input
                    type="email"
                    readOnly
                    value="principal@oakridge.edu.in"
                    className="w-full h-8.5 rounded-xl px-3 text-xs outline-none transition"
                    style={{
                      backgroundColor: config.inputBg,
                      borderColor: config.inputBorder,
                      borderWidth: '1px',
                      color: config.fontColor,
                    }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1" style={{ color: config.fontColor }}>
                    Annual Tuition Fee (₹)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="₹ 1,80,000 / year"
                    className="w-full h-8.5 rounded-xl px-3 text-xs outline-none transition"
                    style={{
                      backgroundColor: config.inputBg,
                      borderColor: config.inputBorder,
                      borderWidth: '1px',
                      color: config.fontColor,
                    }}
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  className="flex-1 h-9 rounded-xl text-white text-xs font-bold shadow-xs transition hover:brightness-105 active:scale-95"
                  style={{ backgroundColor: config.accentColor }}
                >
                  Save Profile Changes →
                </button>
                <button
                  type="button"
                  className="h-9 px-3.5 rounded-xl text-xs font-semibold border transition"
                  style={{
                    borderColor: config.inputBorder,
                    color: config.fontColor,
                    backgroundColor: config.inputBg,
                  }}
                >
                  Cancel
                </button>
              </div>

              {/* Footer chip */}
              <div className="flex items-center justify-between text-[11px] pt-1 border-t" style={{ borderColor: config.inputBorder }}>
                <span className="opacity-70">Theme: {config.presetId}</span>
                <span className="font-semibold" style={{ color: config.accentColor }}>Active Preview</span>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-900 space-y-1">
            <p className="font-bold">💡 Live Workspace Sync</p>
            <p className="text-[11px] text-blue-800 leading-relaxed">
              Any changes made here are saved directly in your browser and automatically update the entire Owner Workspace, including the Dashboard, Leads inbox, and Profile.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
