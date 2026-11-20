'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export interface StudentThemeConfig {
  presetId: string
  accentColor: string
  backgroundColor: string
  cardColor: string
  fontColor: string
  inputBg: string
  inputBorder: string
  fontFamily: string
  sidebarBg?: string | undefined
}

export const GURUKUL_STUDENT_DEFAULT_THEME: StudentThemeConfig = {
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
    id: 'tuscan-brown',
    name: 'Tuscan Brown & Sandalwood',
    desc: 'Rich earthy sandalwood cream background with golden amber-brown accents.',
    accent: '#854d0e',
    bg: '#fdf8f6',
    card: '#ffffff',
    fontColor: '#382314',
    inputBg: '#fffbeb',
    inputBorder: '#fed7aa',
    tag: 'Tuscan Earth',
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
    desc: 'Cool sky blue modern surfaces with sleek academic steel accents.',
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
    name: 'Peach Coral & Ruby',
    desc: 'Noticeable peach coral porcelain background with coral and rose highlights.',
    accent: '#f43f5e',
    bg: '#fff1f2',
    card: '#ffffff',
    fontColor: '#4c0519',
    inputBg: '#fff1f2',
    inputBorder: '#fecdd3',
    tag: 'Peach Coral',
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

export const SWATCH_COLORS_24 = [
  { hex: '#2563eb', label: 'Royal Sapphire' },
  { hex: '#1d4ed8', label: 'Deep Blue' },
  { hex: '#0e1f4d', label: 'Gurukul Navy' },
  { hex: '#0284c7', label: 'Sky Blue' },
  { hex: '#06b6d4', label: 'Electric Cyan' },
  { hex: '#0d9488', label: 'Deep Teal' },
  { hex: '#059669', label: 'Emerald Green' },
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
  // Clean Slate & Modern Light
  { hex: '#ffffff', label: 'Pure White', desc: 'Crisp & Clean' },
  { hex: '#f8fafc', label: 'Soft Slate', desc: 'Default Slate-50' },
  { hex: '#f4f6fa', label: 'Executive Light', desc: 'Corporate Slate Fog' },
  { hex: '#f1f5f9', label: 'Cool Porcelain', desc: 'Cool Sky Tint' },
  { hex: '#f4f4f5', label: 'Zinc Minimalist', desc: 'Pure Zinc Monochrome' },
  { hex: '#fafafa', label: 'Neutral Pearl', desc: 'Soft Bright Pearl' },

  // Warm & Heritage Ivory / Sandalwood
  { hex: '#fef7e8', label: 'Heritage Ivory', desc: 'Warm Parchment Cream' },
  { hex: '#fefce8', label: 'Warm Ivory', desc: 'Heritage Cream' },
  { hex: '#fffbeb', label: 'Sandalwood Cream', desc: 'Warm Amber Cream' },
  { hex: '#fef3c7', label: 'Golden Linen', desc: 'Rich Golden Parchment' },
  { hex: '#fdf8f6', label: 'Tuscan Sandalwood', desc: 'Earthy Sandalwood' },
  { hex: '#faf0ea', label: 'Terracotta Mist', desc: 'Warm Terracotta' },
  { hex: '#fff7ed', label: 'Desert Ochre', desc: 'Subtle Desert Peach' },
  { hex: '#fbf8f3', label: 'Champagne Silk', desc: 'Sophisticated Cashmere' },

  // Pastel & Botanical Fresh
  { hex: '#f0f9ff', label: 'Ice Cerulean', desc: 'Crisp Glacial Sky' },
  { hex: '#e0f2fe', label: 'Sky Mist', desc: 'Fresh Oceanic Air' },
  { hex: '#eaf7ef', label: 'Botanical Mint', desc: 'Crisp Botanical Mint' },
  { hex: '#f0fdf4', label: 'Sage Mint', desc: 'Fresh Ivy League' },
  { hex: '#ecfdf5', label: 'Emerald Dew', desc: 'Pure Botanical Breeze' },
  { hex: '#f5eeff', label: 'Royal Lavender', desc: 'Delicate Lavender Pearl' },
  { hex: '#faf5ff', label: 'Lavender Pearl', desc: 'Soft Amethyst' },
  { hex: '#f5f3ff', label: 'Royal Lilac', desc: 'Refined Purple Mist' },
  { hex: '#fff1f2', label: 'Peach Coral', desc: 'Warm Rose-Coral' },
  { hex: '#ffe4e6', label: 'Rosy Porcelain', desc: 'Subtle Blush Porcelain' },
  { hex: '#f2f5f1', label: 'Muted Olive', desc: 'Calming Olive Herb' },

  // Deep Dark Executive
  { hex: '#080f21', label: 'Midnight Navy Studio', desc: 'Official Console Dark' },
  { hex: '#0b1329', label: 'Midnight Dark', desc: 'Executive Dark Studio' },
  { hex: '#0f172a', label: 'Obsidian Slate', desc: 'Dark Navy Slate-900' },
  { hex: '#18181b', label: 'Charcoal Onyx', desc: 'Pure Dark Zinc-900' },
  { hex: '#1a0f2e', label: 'Imperial Plum Night', desc: 'Rich Royal Amethyst' },
  { hex: '#061a14', label: 'Forest Pine Deep', desc: 'Academic Evergreen' },
  { hex: '#19120c', label: 'Dark Espresso', desc: 'Rich Roasted Coffee' },
]

export const SIDEBAR_TONE_SWATCHES = [
  { hex: '', label: 'Auto Theme Match', desc: 'Harmonizes automatically with your chosen theme' },
  { hex: '#131e33', label: 'Royal Navy', desc: 'Deep sapphire navy tone' },
  { hex: '#2b1c10', label: 'Warm Mahogany', desc: 'Rich sandalwood mahogany tone' },
  { hex: '#102d22', label: 'Forest Pine', desc: 'Academic Ivy League green tone' },
  { hex: '#24143a', label: 'Imperial Amethyst', desc: 'Regal executive purple tone' },
  { hex: '#35141c', label: 'Ruby Wine', desc: 'Deep rose coral wine tone' },
  { hex: '#122534', label: 'Ocean Steel', desc: 'Cool oceanic sky slate tone' },
  { hex: '#181b24', label: 'Charcoal Slate', desc: 'Balanced neutral dark tone' },
]

export const FONT_OPTIONS = [
  // Modern & Geometric Sans
  { id: 'Inter, sans-serif', name: 'Inter (Modern & Crisp)', family: 'Inter, sans-serif', sample: 'Modern, clean & highly legible', googleFont: 'Inter' },
  { id: 'Plus Jakarta Sans, sans-serif', name: 'Plus Jakarta Sans (Contemporary Geometric)', family: 'Plus Jakarta Sans, sans-serif', sample: 'Friendly, modern & elegant geometric balance', googleFont: 'Plus Jakarta Sans' },
  { id: "'DM Sans', sans-serif", name: 'DM Sans (High-End Swiss)', family: "'DM Sans', sans-serif", sample: 'Sophisticated modern corporate sans', googleFont: 'DM Sans' },
  { id: "'Roboto', sans-serif", name: 'Roboto (Engineered Clean)', family: "'Roboto', sans-serif", sample: 'Reliable, clean and structured geometry', googleFont: 'Roboto' },
  { id: "'Outfit', sans-serif", name: 'Outfit (Trendy & Display)', family: "'Outfit', sans-serif", sample: 'Modern, friendly curves with tech elegance', googleFont: 'Outfit' },
  { id: "'Poppins', sans-serif", name: 'Poppins (Bold Geometric)', family: "'Poppins', sans-serif", sample: 'Standout, dynamic, and friendly presence', googleFont: 'Poppins' },
  { id: "'Montserrat', sans-serif", name: 'Montserrat (Refined Urban)', family: "'Montserrat', sans-serif", sample: 'Architectural geometry and dignified weight', googleFont: 'Montserrat' },
  { id: "'Space Grotesk', sans-serif", name: 'Space Grotesk (Editorial Tech)', family: "'Space Grotesk', sans-serif", sample: 'Charismatic, retro-futuristic editorial sans', googleFont: 'Space Grotesk' },
  { id: "'Nunito', sans-serif", name: 'Nunito (Warm & Rounded)', family: "'Nunito', sans-serif", sample: 'Soft, approachable, and welcoming curves', googleFont: 'Nunito' },

  // Editorial, Academic & Classical Serifs
  { id: "'Source Serif 4', var(--font-source-serif), Georgia, serif", name: 'Source Serif 4 (Prestigious Academic)', family: "'Source Serif 4', var(--font-source-serif), Georgia, serif", sample: 'Classic institutional authority and academic excellence', googleFont: 'Source Serif 4' },
  { id: "'Playfair Display', Georgia, serif", name: 'Playfair Display (Luxury High-Contrast)', family: "'Playfair Display', Georgia, serif", sample: 'High-contrast luxury editorial title serif', googleFont: 'Playfair Display' },
  { id: "'Lora', Georgia, serif", name: 'Lora (Contemporary Literary)', family: "'Lora', Georgia, serif", sample: 'Harmonious calligraphic curves and literary warmth', googleFont: 'Lora' },
  { id: "'Merriweather', Georgia, serif", name: 'Merriweather (Distinguished Book)', family: "'Merriweather', Georgia, serif", sample: 'Effortless on-screen reading and clarity', googleFont: 'Merriweather' },
  { id: 'Georgia, serif', name: 'Classic Georgia (Traditional Heritage)', family: 'Georgia, serif', sample: 'Timeless institutional typography and history' },
  { id: "'Cinzel', Georgia, serif", name: 'Cinzel (Classical Roman Inscription)', family: "'Cinzel', Georgia, serif", sample: 'Monumental classical Roman proportions and regality', googleFont: 'Cinzel' },

  // Technical & System Fast
  { id: "'Fira Code', monospace", name: 'Fira Code (Monospace Technical)', family: "'Fira Code', monospace", sample: 'Precise monospace data clarity & code ligatures', googleFont: 'Fira Code' },
  { id: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif', name: 'System Native (Zero-Latency Fast)', family: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif', sample: 'Native OS font rendering with zero network delay' },
]

function ensureGoogleFontLoaded(fontName?: string) {
  if (typeof document === 'undefined' || !fontName) return
  const id = `gfont-${fontName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName)}:wght@400;500;600;700;800&display=swap`
  document.head.appendChild(link)
}

export default function StudentAppearancePage() {
  const router = useRouter()
  const [config, setConfig] = useState<StudentThemeConfig>(GURUKUL_STUDENT_DEFAULT_THEME)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  // Load saved theme on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('gurukul_student_theme_config')
      if (saved) {
        const parsed = JSON.parse(saved) as StudentThemeConfig
        setConfig(parsed)
      }
    } catch {}
  }, [])

  const applyConfig = (newConfig: StudentThemeConfig, msg = 'Theme updated and applied live') => {
    setConfig(newConfig)
    try {
      localStorage.setItem('gurukul_student_theme_config', JSON.stringify(newConfig))
      localStorage.setItem('gurukul_student_theme', newConfig.presetId)

      // Apply CSS variables live to document root
      const root = document.documentElement
      root.style.setProperty('--student-primary', newConfig.accentColor)
      root.style.setProperty('--student-bg', newConfig.backgroundColor)
      root.style.setProperty('--student-card', newConfig.cardColor)
      root.style.setProperty('--student-ink', newConfig.fontColor)
      root.style.setProperty('--student-input-bg', newConfig.inputBg)
      root.style.setProperty('--student-input-border', newConfig.inputBorder)
      root.style.setProperty('--student-font', newConfig.fontFamily)

      // Notify parent shell and other components live
      window.dispatchEvent(new Event('student-theme-changed'))
      window.dispatchEvent(new Event('storage'))
    } catch {}

    setSavedMsg(`✓ ${msg}! Applied instantly to your workspace.`)
    setTimeout(() => setSavedMsg(null), 4000)
  }

  const selectPreset = (preset: typeof THEME_PRESETS[0]) => {
    const updated: StudentThemeConfig = {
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
    applyConfig(GURUKUL_STUDENT_DEFAULT_THEME, 'Reset to Gurukul Classic Default')
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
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
                <span>Student &amp; Parent Design Studio</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              Appearance &amp; Theme Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Personalize your Student &amp; Parent portal with custom colorbars, brand palettes, font typography, background surfaces, and input field styling.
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
              href="/account"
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

      {/* Grid: Left Controls (Presets, Colorbar, Background, Font, Inputs) + Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 7 Cols */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Full-Spectrum Quick Colorbar (24 Swatches + Any Color Picker) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Full-Spectrum Colorbar</h2>
                <p className="text-xs text-slate-500">Pick any favorite color from the 24-palette bar or choose custom hex</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">24 Curated Swatches</span>
            </div>

            {/* Horizontal Colorbar with 24 Swatches */}
            <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/80">
              {SWATCH_COLORS_24.map((item) => {
                const isActive = config.accentColor.toLowerCase() === item.hex.toLowerCase()
                return (
                  <button
                    key={item.hex}
                    type="button"
                    onClick={() => {
                      applyConfig({ ...config, presetId: 'custom', accentColor: item.hex })
                    }}
                    style={{ backgroundColor: item.hex }}
                    title={`${item.label} (${item.hex})`}
                    className={`size-7 sm:size-8 rounded-lg shadow-2xs transition transform hover:scale-115 active:scale-95 cursor-pointer flex items-center justify-center border border-black/10 ${
                      isActive ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
                    }`}
                  >
                    {isActive && <span className="text-white text-xs font-bold drop-shadow-md">✓</span>}
                  </button>
                )
              })}

              {/* Any Custom Color Rainbow Picker */}
              <label
                title="Pick Any Custom Hex Color"
                className="size-7 sm:size-8 rounded-lg border-2 border-dashed border-slate-400 flex items-center justify-center cursor-pointer hover:border-slate-800 transition bg-white"
              >
                <input
                  type="color"
                  value={config.accentColor}
                  onChange={(e) => applyConfig({ ...config, presetId: 'custom', accentColor: e.target.value })}
                  className="sr-only"
                />
                <span className="text-xs font-bold text-slate-600">+</span>
              </label>
            </div>
          </div>

          {/* Section 2: 1-Click Quick Background Changer */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Quick Background Surface Changer</h2>
                <p className="text-xs text-slate-500">Instantly switch between clean white, soft cream, peach coral, sandalwood or dark tone</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">27 Surfaces</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
              {QUICK_BACKGROUND_SWATCHES.map((b) => {
                const isSelected = config.backgroundColor.toLowerCase() === b.hex.toLowerCase()
                return (
                  <button
                    key={b.hex}
                    type="button"
                    onClick={() => {
                      applyConfig({
                        ...config,
                        presetId: 'custom',
                        backgroundColor: b.hex,
                        fontColor: b.hex === '#0b1329' || b.hex === '#080f21' || b.hex === '#0f172a' || b.hex === '#18181b' ? '#f8fafc' : '#0e1f4d',
                        cardColor: b.hex === '#0b1329' || b.hex === '#080f21' || b.hex === '#0f172a' || b.hex === '#18181b' ? '#111c38' : '#ffffff',
                      })
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20 bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <span className="size-5 rounded-md border border-slate-300 shadow-2xs shrink-0" style={{ backgroundColor: b.hex }} />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#0e1f4d] truncate">{b.label}</p>
                      <p className="text-[9px] text-slate-400 truncate">{b.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Section 3: Quick Theme Presets */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Curated Theme Color Modes</h2>
                <p className="text-xs text-slate-500">Pick an enterprise preset crafted for admissions and school tracking</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">8 Modes</span>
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

          {/* Section 4: Fine-Tuned Custom Color Pickers */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Surface, Input Field &amp; Typography Customizer</h2>
              <p className="text-xs text-slate-500">Fine-tune background, typography ink, and input field aesthetics</p>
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

          {/* Section 5: Sidebar Theme & Dynamic Tone */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Sidebar Theme &amp; Tone</h2>
                <p className="text-xs text-slate-500">
                  Control the sidebar palette — automatically harmonized with your theme colors or set to a custom depth
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                {config.sidebarBg ? 'Custom Tone' : 'Auto Harmonized'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SIDEBAR_TONE_SWATCHES.map((s) => {
                const isSelected =
                  (!config.sidebarBg && s.hex === '') ||
                  config.sidebarBg?.toLowerCase() === s.hex.toLowerCase()
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      applyConfig(
                        {
                          ...config,
                          sidebarBg: s.hex ? s.hex : undefined,
                        },
                        s.hex ? `Sidebar tone set to ${s.label}` : 'Sidebar reset to auto theme matching'
                      )
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20 bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="size-5 rounded-md border border-white/20 shadow-2xs shrink-0 flex items-center justify-center text-[10px] text-white font-bold"
                        style={{
                          background: s.hex
                            ? s.hex
                            : `linear-gradient(135deg, ${config.accentColor}, #0e1f4d)`,
                        }}
                      >
                        {isSelected && '✓'}
                      </span>
                      <span className="text-[9.5px] font-semibold text-slate-400">
                        {s.hex ? s.hex : 'Auto'}
                      </span>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#0e1f4d] truncate">{s.label}</p>
                      <p className="text-[9px] text-slate-400 truncate">{s.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Custom Sidebar Color Picker */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-2">
                <span>Or pick any exact custom sidebar hex color:</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.sidebarBg || '#131e33'}
                  onChange={(e) => applyConfig({ ...config, sidebarBg: e.target.value })}
                  className="size-8 rounded-lg border border-slate-300 cursor-pointer p-0"
                />
                <input
                  type="text"
                  placeholder="e.g. #131e33"
                  value={config.sidebarBg || ''}
                  onChange={(e) => applyConfig({ ...config, sidebarBg: e.target.value || undefined })}
                  className="h-8 w-32 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono"
                />
                {config.sidebarBg && (
                  <button
                    type="button"
                    onClick={() =>
                      applyConfig({ ...config, sidebarBg: undefined }, 'Sidebar reset to auto theme matching')
                    }
                    className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                  >
                    Reset Auto
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section 6: Font Family Selection */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Typography Font Family</h2>
              <p className="text-xs text-slate-500">Choose the typeface used across your Student &amp; Parent workspace</p>
            </div>

            <div className="space-y-2">
              {FONT_OPTIONS.map((f) => {
                const isSelected = config.fontFamily === f.family
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      if (f.googleFont) ensureGoogleFontLoaded(f.googleFont)
                      applyConfig({ ...config, fontFamily: f.family }, `Typography font set to ${f.name}`)
                    }}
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

        {/* Right Column: 5 Cols - Live Interactive Component Sandbox */}
        <div className="lg:col-span-5 sticky top-20 space-y-5">
          <div
            className="rounded-2xl border shadow-lg p-5 sm:p-6 space-y-5 transition-all duration-200"
            style={{
              backgroundColor: config.cardColor,
              borderColor: config.inputBorder,
              color: config.fontColor,
              fontFamily: config.fontFamily,
            }}
          >
            <div className="border-b pb-3" style={{ borderColor: config.inputBorder }}>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: `${config.accentColor}18`, color: config.accentColor }}
              >
                <span className="size-1.5 rounded-full" style={{ backgroundColor: config.accentColor }} />
                <span>Live Interactive Sandbox</span>
              </span>
              <h3 className="mt-1 text-base sm:text-lg font-bold" style={{ color: config.fontColor }}>
                Student &amp; Parent Workspace Live Preview
              </h3>
              <p className="text-xs opacity-75">
                Every control updates your live dashboard surfaces in real time with 0 ms lag.
              </p>
            </div>

            {/* Application Tracker Simulation */}
            <div
              className="p-3.5 rounded-xl border shadow-2xs space-y-1"
              style={{ backgroundColor: config.backgroundColor, borderColor: config.inputBorder }}
            >
              <span className="text-[11px] font-semibold opacity-70">Applications &amp; Enquiries Tracker</span>
              <div className="flex items-baseline justify-between">
                <p className="text-2xl font-bold" style={{ color: config.fontColor }}>
                  4 Applications
                </p>
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded-md"
                  style={{ backgroundColor: `${config.accentColor}20`, color: config.accentColor }}
                >
                  Active Tracking
                </span>
              </div>
            </div>

            {/* Simulated School Search Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold" style={{ color: config.fontColor }}>
                Saved Schools &amp; Admission Shortlist
              </label>
              <input
                type="text"
                defaultValue="The Doon School, Dehradun (Class 7)"
                style={{
                  backgroundColor: config.inputBg,
                  borderColor: config.inputBorder,
                  color: config.fontColor,
                }}
                className="w-full h-9 rounded-xl border px-3 text-xs outline-none shadow-2xs"
              />
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              <button
                type="button"
                style={{ backgroundColor: config.accentColor }}
                className="w-full h-9 rounded-xl text-white text-xs font-bold shadow-xs hover:brightness-110 active:brightness-95 transition cursor-pointer"
              >
                Track Live Status
              </button>

              <button
                type="button"
                style={{
                  backgroundColor: config.cardColor,
                  borderColor: config.inputBorder,
                  color: config.fontColor,
                }}
                className="w-full h-9 rounded-xl border text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
              >
                Send School Enquiry
              </button>
            </div>

            {/* Status Badges */}
            <div className="pt-2 flex flex-wrap items-center gap-1.5 border-t" style={{ borderColor: config.inputBorder }}>
              <span className="rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                ✓ Offer Received
              </span>
              <span className="rounded-md bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 text-[10px] font-bold">
                ⏱ Test Scheduled
              </span>
              <span className="rounded-md bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 text-[10px] font-bold">
                ★ Shortlisted
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
