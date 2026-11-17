'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { IconCheck, IconPalette } from '@/components/admin/icons'
import { api } from '@/lib/admin-api'
import { THEME_OPTIONS, getThemeById, applyThemeToDom } from '@/lib/admin-theme'

export interface AdminThemeConfig {
  presetId: string
  accentColor: string
  backgroundColor: string
  cardColor: string
  fontColor: string
  inputBg: string
  inputBorder: string
  fontFamily: string
}

export const GURUKUL_ADMIN_DEFAULT_THEME: AdminThemeConfig = {
  presetId: 'executive-light',
  accentColor: '#2563eb',
  backgroundColor: '#f4f6fa',
  cardColor: '#ffffff',
  fontColor: '#0f172a',
  inputBg: '#ffffff',
  inputBorder: '#cbd5e1',
  fontFamily: 'Inter, sans-serif',
}

// 24 Rich Accent Highlights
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

// Extended Background Categories & Swatches (30+ Shades)
export interface BackgroundSwatch {
  hex: string
  label: string
  desc: string
  group: 'Clean Slate' | 'Warm & Heritage' | 'Pastel & Botanical' | 'Deep Dark'
}

export const EXTENDED_BACKGROUND_SWATCHES: BackgroundSwatch[] = [
  // Clean Slate & Modern Light
  { hex: '#ffffff', label: 'Pure White', desc: 'Crisp & Clean minimal', group: 'Clean Slate' },
  { hex: '#f8fafc', label: 'Soft Slate-50', desc: 'Modern neutral slate', group: 'Clean Slate' },
  { hex: '#f4f6fa', label: 'Executive Light', desc: 'Corporate slate fog', group: 'Clean Slate' },
  { hex: '#f1f5f9', label: 'Cool Porcelain', desc: 'Cool sky-slate tint', group: 'Clean Slate' },
  { hex: '#e2e8f0', label: 'Muted Industrial', desc: 'High-contrast boundary', group: 'Clean Slate' },
  { hex: '#f4f4f5', label: 'Zinc Minimalist', desc: 'Pure zinc monochrome', group: 'Clean Slate' },
  { hex: '#fafafa', label: 'Neutral Pearl', desc: 'Soft bright pearl', group: 'Clean Slate' },
  { hex: '#f8f9fa', label: 'Cloud Whisper', desc: 'Gentle mist white', group: 'Clean Slate' },

  // Warm & Heritage Ivory / Sandalwood
  { hex: '#fef7e8', label: 'Heritage Ivory', desc: 'Warm parchment cream', group: 'Warm & Heritage' },
  { hex: '#fefce8', label: 'Warm Ivory Light', desc: 'Sunlit parchment', group: 'Warm & Heritage' },
  { hex: '#fffbeb', label: 'Sandalwood Cream', desc: 'Warm institutional amber', group: 'Warm & Heritage' },
  { hex: '#fef3c7', label: 'Golden Linen', desc: 'Rich golden parchment', group: 'Warm & Heritage' },
  { hex: '#fdf8f6', label: 'Tuscan Sandalwood', desc: 'Earthy sandalwood cream', group: 'Warm & Heritage' },
  { hex: '#faf0ea', label: 'Terracotta Mist', desc: 'Warm terracotta tint', group: 'Warm & Heritage' },
  { hex: '#fff7ed', label: 'Desert Ochre', desc: 'Subtle desert peach', group: 'Warm & Heritage' },
  { hex: '#fbf8f3', label: 'Champagne Silk', desc: 'Sophisticated cashmere', group: 'Warm & Heritage' },

  // Pastel & Botanical Fresh
  { hex: '#f0f9ff', label: 'Ice Cerulean', desc: 'Crisp glacial sky', group: 'Pastel & Botanical' },
  { hex: '#e0f2fe', label: 'Sky Mist', desc: 'Fresh oceanic air', group: 'Pastel & Botanical' },
  { hex: '#eaf7ef', label: 'Sage Botanical', desc: 'Crisp botanical mint', group: 'Pastel & Botanical' },
  { hex: '#f0fdf4', label: 'Sage Mint Light', desc: 'Fresh academic ivy', group: 'Pastel & Botanical' },
  { hex: '#ecfdf5', label: 'Emerald Dew', desc: 'Pure botanical breeze', group: 'Pastel & Botanical' },
  { hex: '#f5eeff', label: 'Royal Lavender', desc: 'Delicate lavender pearl', group: 'Pastel & Botanical' },
  { hex: '#faf5ff', label: 'Amethyst Pearl', desc: 'Soft violet porcelain', group: 'Pastel & Botanical' },
  { hex: '#f5f3ff', label: 'Royal Lilac', desc: 'Refined purple mist', group: 'Pastel & Botanical' },
  { hex: '#fff1f2', label: 'Peach Coral', desc: 'Lively peach coral tint', group: 'Pastel & Botanical' },
  { hex: '#ffe4e6', label: 'Rosy Porcelain', desc: 'Subtle blush porcelain', group: 'Pastel & Botanical' },
  { hex: '#f2f5f1', label: 'Muted Olive', desc: 'Calming olive herb', group: 'Pastel & Botanical' },

  // Deep Dark Executive
  { hex: '#080f21', label: 'Midnight Navy Studio', desc: 'Official console dark', group: 'Deep Dark' },
  { hex: '#0b1329', label: 'Executive Midnight', desc: 'Deep high-tech sapphire', group: 'Deep Dark' },
  { hex: '#0f172a', label: 'Obsidian Slate', desc: 'Dark navy slate-900', group: 'Deep Dark' },
  { hex: '#18181b', label: 'Charcoal Onyx', desc: 'Pure dark zinc-900', group: 'Deep Dark' },
  { hex: '#090d16', label: 'Cosmic Abyss', desc: 'Ultra-deep space black', group: 'Deep Dark' },
  { hex: '#1a0f2e', label: 'Imperial Plum Night', desc: 'Rich royal amethyst dark', group: 'Deep Dark' },
  { hex: '#061a14', label: 'Forest Pine Deep', desc: 'Academic evergreen dark', group: 'Deep Dark' },
  { hex: '#19120c', label: 'Dark Espresso', desc: 'Rich roasted coffee dark', group: 'Deep Dark' },
  { hex: '#1e293b', label: 'Graphite Steel', desc: 'Medium slate contrast', group: 'Deep Dark' },
]

// Expanded Typography Font Options (17 Fonts)
export interface FontOption {
  id: string
  name: string
  family: string
  sample: string
  category: 'Modern Sans' | 'Geometric Sans' | 'Editorial Serif' | 'Classical & Literary' | 'Technical & Monospace'
  googleFont?: string
}

export const EXTENDED_FONT_OPTIONS: FontOption[] = [
  // Modern Sans
  { id: 'Inter, sans-serif', name: 'Inter (Modern & Crisp)', family: 'Inter, sans-serif', sample: 'Clean, legible, and modern UI typeface', category: 'Modern Sans', googleFont: 'Inter' },
  { id: 'Plus Jakarta Sans, sans-serif', name: 'Plus Jakarta Sans (Contemporary Geometric)', family: 'Plus Jakarta Sans, sans-serif', sample: 'Refined geometric clarity and premium balance', category: 'Modern Sans', googleFont: 'Plus Jakarta Sans' },
  { id: "'DM Sans', sans-serif", name: 'DM Sans (High-End Swiss)', family: "'DM Sans', sans-serif", sample: 'Sophisticated modern corporate sans', category: 'Modern Sans', googleFont: 'DM Sans' },
  { id: "'Roboto', sans-serif", name: 'Roboto (Engineered Clean)', family: "'Roboto', sans-serif", sample: 'Reliable, highly structured, clean geometry', category: 'Modern Sans', googleFont: 'Roboto' },

  // Geometric Sans
  { id: "'Outfit', sans-serif", name: 'Outfit (Trendy & Display)', family: "'Outfit', sans-serif", sample: 'Modern, friendly curves with tech elegance', category: 'Geometric Sans', googleFont: 'Outfit' },
  { id: "'Poppins', sans-serif", name: 'Poppins (Bold Geometric)', family: "'Poppins', sans-serif", sample: 'Dynamic, friendly, and standout presence', category: 'Geometric Sans', googleFont: 'Poppins' },
  { id: "'Montserrat', sans-serif", name: 'Montserrat (Refined Urban)', family: "'Montserrat', sans-serif", sample: 'Architectural geometry and dignified weight', category: 'Geometric Sans', googleFont: 'Montserrat' },
  { id: "'Space Grotesk', sans-serif", name: 'Space Grotesk (Editorial Tech)', family: "'Space Grotesk', sans-serif", sample: 'Charismatic, retro-futuristic editorial sans', category: 'Geometric Sans', googleFont: 'Space Grotesk' },
  { id: "'Nunito', sans-serif", name: 'Nunito (Warm & Rounded)', family: "'Nunito', sans-serif", sample: 'Soft, approachable, and welcoming curves', category: 'Geometric Sans', googleFont: 'Nunito' },

  // Editorial Serif
  { id: "'Source Serif 4', var(--font-source-serif), Georgia, serif", name: 'Source Serif 4 (Prestigious Academic)', family: "'Source Serif 4', var(--font-source-serif), Georgia, serif", sample: 'Classic institutional authority and academic excellence', category: 'Editorial Serif', googleFont: 'Source Serif 4' },
  { id: "'Playfair Display', Georgia, serif", name: 'Playfair Display (Luxury High-Contrast)', family: "'Playfair Display', Georgia, serif", sample: 'High-contrast luxury editorial title serif', category: 'Editorial Serif', googleFont: 'Playfair Display' },
  { id: "'Lora', Georgia, serif", name: 'Lora (Contemporary Literary)', family: "'Lora', Georgia, serif", sample: 'Harmonious calligraphic curves and literary warmth', category: 'Editorial Serif', googleFont: 'Lora' },

  // Classical & Literary
  { id: "'Merriweather', Georgia, serif", name: 'Merriweather (Distinguished Book)', family: "'Merriweather', Georgia, serif", sample: 'Designed specifically for effortless on-screen reading', category: 'Classical & Literary', googleFont: 'Merriweather' },
  { id: 'Georgia, serif', name: 'Classic Georgia (Traditional Heritage)', family: 'Georgia, serif', sample: 'Timeless institutional typography and history', category: 'Classical & Literary' },
  { id: "'Cinzel', Georgia, serif", name: 'Cinzel (Classical Roman Inscription)', family: "'Cinzel', Georgia, serif", sample: 'Monumental classical Roman proportions and regality', category: 'Classical & Literary', googleFont: 'Cinzel' },

  // Technical & Monospace / Native
  { id: "'Fira Code', monospace", name: 'Fira Code (Monospace Technical)', family: "'Fira Code', monospace", sample: 'Precise monospace data clarity & code ligatures', category: 'Technical & Monospace', googleFont: 'Fira Code' },
  { id: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif', name: 'System Native (Zero-Latency Fast)', family: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif', sample: 'Native OS font rendering with zero network delay', category: 'Technical & Monospace' },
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

export default function SuperAdminAppearancePage() {
  const router = useRouter()
  const [config, setConfig] = useState<AdminThemeConfig>(GURUKUL_ADMIN_DEFAULT_THEME)
  const [saveNote, setSaveNote] = useState<string | null>(null)

  // Dropdown Open States
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false)
  const [bgDropdownOpen, setBgDropdownOpen] = useState(false)
  const [accentDropdownOpen, setAccentDropdownOpen] = useState(false)
  const [fontDropdownOpen, setFontDropdownOpen] = useState(false)

  // Filters within dropdowns
  const [activeBgGroup, setActiveBgGroup] = useState<'All' | 'Clean Slate' | 'Warm & Heritage' | 'Pastel & Botanical' | 'Deep Dark'>('All')
  const [activeFontCat, setActiveFontCat] = useState<'All' | 'Modern Sans' | 'Geometric Sans' | 'Editorial Serif' | 'Classical & Literary' | 'Technical & Monospace'>('All')

  // Load saved theme on mount
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('gurukul_admin_theme')
      const savedAccent = localStorage.getItem('gurukul_admin_accent')
      const savedFont = localStorage.getItem('gurukul_admin_font')
      const customBg = localStorage.getItem('gurukul_admin_custom_bg')
      const customCard = localStorage.getItem('gurukul_admin_custom_card')
      const customInk = localStorage.getItem('gurukul_admin_custom_ink')

      setConfig((prev) => ({
        ...prev,
        presetId: savedTheme || prev.presetId,
        accentColor: savedAccent || prev.accentColor,
        fontFamily: savedFont || prev.fontFamily,
        backgroundColor: customBg || prev.backgroundColor,
        cardColor: customCard || prev.cardColor,
        fontColor: customInk || prev.fontColor,
      }))

      if (savedFont) {
        const matchingFont = EXTENDED_FONT_OPTIONS.find((f) => f.family === savedFont)
        if (matchingFont?.googleFont) ensureGoogleFontLoaded(matchingFont.googleFont)
        document.documentElement.style.fontFamily = savedFont
        document.documentElement.style.setProperty('--ad-font', savedFont)
      }
    } catch {}

    api<{ data: { theme: string; accent: string } }>('/super-admin/account/preferences')
      .then((r) => {
        if (r.data?.theme) {
          setConfig((prev) => ({ ...prev, presetId: r.data.theme }))
        }
        if (r.data?.accent) {
          setConfig((prev) => ({ ...prev, accentColor: r.data.accent }))
        }
      })
      .catch(() => null)
  }, [])

  const notifySaved = (msg: string) => {
    setSaveNote(msg)
    setTimeout(() => setSaveNote(null), 3500)
  }

  // Apply theme preset
  const applyPreset = (presetId: string) => {
    const matching = getThemeById(presetId)
    const isDark = matching.id === 'midnight-navy' || matching.id === 'cyber-neon' || matching.id === 'royal-plum' || matching.id === 'emerald-twilight'

    const nextConfig: AdminThemeConfig = {
      presetId: matching.id,
      accentColor: matching.accent,
      backgroundColor: matching.bg,
      cardColor: matching.card,
      fontColor: matching.ink,
      inputBg: isDark ? '#1e293b' : '#ffffff',
      inputBorder: matching.line,
      fontFamily: config.fontFamily,
    }

    setConfig(nextConfig)
    setThemeDropdownOpen(false)

    try {
      localStorage.setItem('gurukul_admin_theme', matching.id)
      localStorage.setItem('gurukul_admin_accent', matching.accent)
      localStorage.setItem('gurukul_admin_custom_bg', matching.bg)
      localStorage.setItem('gurukul_admin_custom_card', matching.card)
      localStorage.setItem('gurukul_admin_custom_ink', matching.ink)
      localStorage.setItem('gurukul_admin_custom_line', matching.line)
      localStorage.setItem('gurukul_admin_custom_primary', matching.accent)

      applyThemeToDom(matching, {
        bg: matching.bg,
        card: matching.card,
        ink: matching.ink,
        line: matching.line,
        primary: matching.accent,
      })
      window.dispatchEvent(new Event('admin-theme-changed'))
    } catch {}

    notifySaved(`✓ ${matching.name} theme preset applied successfully!`)

    api('/super-admin/account/preferences', 'PUT', { theme: matching.id, accent: matching.accent })
      .catch(() => null)
  }

  // Apply specific background color
  const applyBackgroundColor = (hex: string) => {
    const isDark = isColorDark(hex)
    const nextConfig: AdminThemeConfig = {
      ...config,
      backgroundColor: hex,
      cardColor: isDark ? (hex === '#080f21' ? '#101c38' : '#141d33') : '#ffffff',
      fontColor: isDark ? '#f8fafc' : '#0f172a',
      inputBg: isDark ? '#1e293b' : '#ffffff',
      inputBorder: isDark ? '#2e3d5c' : '#cbd5e1',
    }

    setConfig(nextConfig)

    try {
      localStorage.setItem('gurukul_admin_custom_bg', hex)
      localStorage.setItem('gurukul_admin_custom_card', nextConfig.cardColor)
      localStorage.setItem('gurukul_admin_custom_ink', nextConfig.fontColor)
      localStorage.setItem('gurukul_admin_custom_line', nextConfig.inputBorder)

      const root = document.documentElement
      root.style.setProperty('--ad-bg', hex)
      root.style.setProperty('--ad-card', nextConfig.cardColor)
      root.style.setProperty('--ad-ink', nextConfig.fontColor)
      root.style.setProperty('--ad-line', nextConfig.inputBorder)
      window.dispatchEvent(new Event('admin-theme-changed'))
    } catch {}

    notifySaved(`✓ Background color updated to ${hex}`)
  }

  // Apply accent color
  const applyAccentColor = (hex: string) => {
    setConfig((prev) => ({ ...prev, accentColor: hex }))

    try {
      localStorage.setItem('gurukul_admin_accent', hex)
      localStorage.setItem('gurukul_admin_custom_primary', hex)
      const root = document.documentElement
      root.style.setProperty('--ad-primary', hex)
      root.style.setProperty('--ad-primary-dark', hex)
      window.dispatchEvent(new Event('admin-theme-changed'))
    } catch {}

    notifySaved(`✓ Brand accent updated to ${hex}`)

    api('/super-admin/account/preferences', 'PUT', { theme: config.presetId, accent: hex })
      .catch(() => null)
  }

  // Apply Font Family
  const applyFont = (fontOption: FontOption) => {
    if (fontOption.googleFont) {
      ensureGoogleFontLoaded(fontOption.googleFont)
    }

    setConfig((prev) => ({ ...prev, fontFamily: fontOption.family }))
    setFontDropdownOpen(false)

    try {
      const root = document.documentElement
      root.style.fontFamily = fontOption.family
      root.style.setProperty('--ad-font', fontOption.family)
      if (document.body) {
        document.body.style.fontFamily = fontOption.family
      }
      localStorage.setItem('gurukul_admin_font', fontOption.family)
      window.dispatchEvent(new Event('admin-theme-changed'))
      notifySaved(`✓ Font typography updated to ${fontOption.name}`)
    } catch {}
  }

  // Reset to Defaults
  const resetAllStyles = () => {
    try {
      localStorage.removeItem('gurukul_admin_custom_bg')
      localStorage.removeItem('gurukul_admin_custom_card')
      localStorage.removeItem('gurukul_admin_custom_ink')
      localStorage.removeItem('gurukul_admin_custom_line')
      localStorage.removeItem('gurukul_admin_custom_primary')
      localStorage.removeItem('gurukul_admin_font')
      localStorage.setItem('gurukul_admin_theme', 'executive-light')
      localStorage.setItem('gurukul_admin_accent', '#2563eb')

      const root = document.documentElement
      root.style.removeProperty('--ad-bg')
      root.style.removeProperty('--ad-card')
      root.style.removeProperty('--ad-ink')
      root.style.removeProperty('--ad-line')
      root.style.removeProperty('--ad-primary')
      root.style.removeProperty('--ad-primary-dark')
      root.style.removeProperty('--ad-primary-soft')
      root.style.removeProperty('--ad-font')
      root.style.fontFamily = 'Inter, sans-serif'
      if (document.body) document.body.style.fontFamily = 'Inter, sans-serif'
    } catch {}

    const defaultTheme = getThemeById('executive-light')
    applyThemeToDom(defaultTheme)
    setConfig(GURUKUL_ADMIN_DEFAULT_THEME)
    window.dispatchEvent(new Event('admin-theme-changed'))
    notifySaved('✓ Reset to default Executive Light styling')
  }

  function isColorDark(hex: string): boolean {
    const clean = hex.replace('#', '')
    if (clean.length !== 6) return false
    const r = parseInt(clean.substring(0, 2), 16)
    const g = parseInt(clean.substring(2, 4), 16)
    const b = parseInt(clean.substring(4, 6), 16)
    const yiq = (r * 299 + g * 587 + b * 114) / 1000
    return yiq < 128
  }

  const activeThemeObj = useMemo(() => {
    return getThemeById(config.presetId)
  }, [config.presetId])

  const activeFontObj = useMemo(() => {
    return EXTENDED_FONT_OPTIONS.find((f) => f.family === config.fontFamily) || EXTENDED_FONT_OPTIONS[0]
  }, [config.fontFamily])

  const filteredBgSwatches = useMemo(() => {
    if (activeBgGroup === 'All') return EXTENDED_BACKGROUND_SWATCHES
    return EXTENDED_BACKGROUND_SWATCHES.filter((b) => b.group === activeBgGroup)
  }, [activeBgGroup])

  const filteredFonts = useMemo(() => {
    if (activeFontCat === 'All') return EXTENDED_FONT_OPTIONS
    return EXTENDED_FONT_OPTIONS.filter((f) => f.category === activeFontCat)
  }, [activeFontCat])

  return (
    <div className="mx-auto w-full space-y-6 max-w-6xl pb-16">
      {/* Top Banner with Studio Vibe & Actions */}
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
                <IconPalette className="size-3.5 text-[#2563eb]" />
                <span>Super Admin Appearance &amp; Theme Studio</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              Appearance &amp; Theme Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Use the dropdown controls below to select from 20+ curated theme modes, 30+ background shades, brand accent highlights, and 17 typography font families.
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

      {/* 4 Interactive Dropdown Selector Bars */}
      <div className="space-y-4">
        {/* DROPDOWN 1: Curated Theme Color Modes (20+ Modes) */}
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) shadow-2xs transition">
          <button
            type="button"
            onClick={() => setThemeDropdownOpen((prev) => !prev)}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="size-9 rounded-xl flex items-center justify-center bg-(--ad-primary-soft) text-(--ad-primary) font-bold text-sm shrink-0">
                1
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-(--ad-ink)">
                    Curated Theme Color Modes
                  </h2>
                  <span className="rounded-full bg-(--ad-primary-soft) text-(--ad-primary) px-2 py-0.5 text-[10px] font-bold">
                    {THEME_OPTIONS.length} Modes
                  </span>
                </div>
                <p className="text-xs text-(--ad-muted) truncate mt-0.5">
                  Currently active: <strong className="text-(--ad-ink)">{activeThemeObj?.name || 'Executive Light'}</strong> ({activeThemeObj?.tag})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {/* Swatch mini preview of active theme */}
              <div className="hidden sm:flex items-center h-6 w-16 rounded-md border border-black/10 overflow-hidden shadow-2xs">
                <span className="h-full w-1/4" style={{ backgroundColor: activeThemeObj?.bg }} title="Background" />
                <span className="h-full w-1/4" style={{ backgroundColor: activeThemeObj?.card }} title="Card Surface" />
                <span className="h-full w-1/4" style={{ backgroundColor: activeThemeObj?.accent }} title="Accent" />
                <span className="h-full w-1/4" style={{ backgroundColor: activeThemeObj?.ink }} title="Ink" />
              </div>
              <span className="text-xs font-bold text-(--ad-muted)">
                {themeDropdownOpen ? '▲ Close' : '▼ Select Theme'}
              </span>
            </div>
          </button>

          {/* Collapsible Dropdown Content: 20+ Themes List */}
          {themeDropdownOpen && (
            <div className="border-t border-(--ad-line) p-4 sm:p-5 bg-(--ad-bg)/40 space-y-3 animate-in fade-in duration-150">
              <p className="text-xs text-(--ad-muted)">
                Choose any preset to instantly apply background tone, card contrast, sidebar gradients, and brand highlights across all Super Admin views:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                {THEME_OPTIONS.map((t) => {
                  const isSelected = config.presetId === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyPreset(t.id)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/30 bg-(--ad-card) shadow-md'
                          : 'border-(--ad-line) bg-(--ad-card) hover:border-(--ad-primary)/60 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-(--ad-ink) truncate">{t.name}</span>
                        {isSelected ? (
                          <span className="size-4.5 rounded-full bg-(--ad-primary) text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                            ✓
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-(--ad-muted) px-1.5 py-0.5 rounded bg-(--ad-line)/40 shrink-0">
                            {t.tag}
                          </span>
                        )}
                      </div>

                      {/* 4-color strip */}
                      <div className="flex items-center h-4 w-full rounded-md border border-black/10 overflow-hidden shadow-2xs">
                        <span className="h-full w-1/4" style={{ backgroundColor: t.bg }} title="Background" />
                        <span className="h-full w-1/4" style={{ backgroundColor: t.card }} title="Card Surface" />
                        <span className="h-full w-1/4" style={{ backgroundColor: t.accent }} title="Brand Accent" />
                        <span className="h-full w-1/4" style={{ backgroundColor: t.ink }} title="Text Ink" />
                      </div>

                      <p className="text-[10px] text-(--ad-muted) line-clamp-1">{t.desc}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* DROPDOWN 2: Background Tone Palette (30+ Shades) */}
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) shadow-2xs transition">
          <button
            type="button"
            onClick={() => setBgDropdownOpen((prev) => !prev)}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="size-9 rounded-xl flex items-center justify-center bg-(--ad-primary-soft) text-(--ad-primary) font-bold text-sm shrink-0">
                2
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-(--ad-ink)">
                    Background Colors Palette
                  </h2>
                  <span className="rounded-full bg-(--ad-primary-soft) text-(--ad-primary) px-2 py-0.5 text-[10px] font-bold">
                    30+ Shades
                  </span>
                </div>
                <p className="text-xs text-(--ad-muted) truncate mt-0.5">
                  Currently active: <strong className="text-(--ad-ink)">{config.backgroundColor}</strong> (Warm, Slate, Pastel &amp; Dark tones)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                className="size-6 rounded-md border border-black/15 shadow-2xs shrink-0"
                style={{ backgroundColor: config.backgroundColor }}
              />
              <span className="text-xs font-bold text-(--ad-muted)">
                {bgDropdownOpen ? '▲ Close' : '▼ Select Color'}
              </span>
            </div>
          </button>

          {bgDropdownOpen && (
            <div className="border-t border-(--ad-line) p-4 sm:p-5 bg-(--ad-bg)/40 space-y-3.5 animate-in fade-in duration-150">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'Clean Slate', 'Warm & Heritage', 'Pastel & Botanical', 'Deep Dark'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveBgGroup(cat)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        activeBgGroup === cat
                          ? 'bg-(--ad-primary) text-white shadow-xs'
                          : 'bg-(--ad-card) text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-line)/40'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Custom Hex Background Picker */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-(--ad-muted)">Custom:</span>
                  <input
                    type="color"
                    value={config.backgroundColor}
                    onChange={(e) => applyBackgroundColor(e.target.value)}
                    className="h-6 w-7 rounded cursor-pointer border border-(--ad-line) bg-transparent"
                  />
                  <input
                    type="text"
                    value={config.backgroundColor}
                    onChange={(e) => applyBackgroundColor(e.target.value)}
                    className="h-6 w-20 rounded border border-(--ad-line) bg-(--ad-card) px-1.5 text-xs font-mono text-(--ad-ink) outline-none"
                  />
                </div>
              </div>

              {/* Swatches Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 max-h-[300px] overflow-y-auto pr-1">
                {filteredBgSwatches.map((b) => {
                  const isSelected = config.backgroundColor.toLowerCase() === b.hex.toLowerCase()
                  const isDark = isColorDark(b.hex)
                  return (
                    <button
                      key={b.hex}
                      type="button"
                      onClick={() => applyBackgroundColor(b.hex)}
                      className={`p-2 rounded-xl border text-left transition cursor-pointer flex flex-col items-center gap-1.5 ${
                        isSelected
                          ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/40 bg-(--ad-card) shadow-sm'
                          : 'border-(--ad-line) bg-(--ad-card) hover:border-(--ad-primary)/60'
                      }`}
                    >
                      <span
                        className="h-8 w-full rounded-lg border border-black/10 shadow-2xs flex items-center justify-center"
                        style={{ backgroundColor: b.hex }}
                      >
                        {isSelected && (
                          <span className={`text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>✓</span>
                        )}
                      </span>
                      <span className="text-[10px] font-bold text-(--ad-ink) truncate text-center w-full">{b.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* DROPDOWN 3: Brand Accent Highlights (24 Swatches) */}
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) shadow-2xs transition">
          <button
            type="button"
            onClick={() => setAccentDropdownOpen((prev) => !prev)}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="size-9 rounded-xl flex items-center justify-center bg-(--ad-primary-soft) text-(--ad-primary) font-bold text-sm shrink-0">
                3
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-(--ad-ink)">
                    Brand Accent Highlights
                  </h2>
                  <span className="rounded-full bg-(--ad-primary-soft) text-(--ad-primary) px-2 py-0.5 text-[10px] font-bold">
                    24 Swatches
                  </span>
                </div>
                <p className="text-xs text-(--ad-muted) truncate mt-0.5">
                  Currently active: <strong className="text-(--ad-ink)">{config.accentColor}</strong> (Primary buttons, tabs, highlights)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                className="size-6 rounded-full border border-black/15 shadow-2xs shrink-0"
                style={{ backgroundColor: config.accentColor }}
              />
              <span className="text-xs font-bold text-(--ad-muted)">
                {accentDropdownOpen ? '▲ Close' : '▼ Select Accent'}
              </span>
            </div>
          </button>

          {accentDropdownOpen && (
            <div className="border-t border-(--ad-line) p-4 sm:p-5 bg-(--ad-bg)/40 space-y-3.5 animate-in fade-in duration-150">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                <p className="text-xs text-(--ad-muted)">
                  Pick a high-impact accent color for primary action buttons, active navigation indicators, and focus rings:
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-(--ad-muted)">Custom:</span>
                  <input
                    type="color"
                    value={config.accentColor}
                    onChange={(e) => applyAccentColor(e.target.value)}
                    className="h-6 w-7 rounded cursor-pointer border border-(--ad-line) bg-transparent"
                  />
                  <input
                    type="text"
                    value={config.accentColor}
                    onChange={(e) => applyAccentColor(e.target.value)}
                    className="h-6 w-20 rounded border border-(--ad-line) bg-(--ad-card) px-1.5 text-xs font-mono text-(--ad-ink) outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                {SWATCH_COLORS_24.map((s) => {
                  const isSelected = config.accentColor.toLowerCase() === s.hex.toLowerCase()
                  return (
                    <button
                      key={s.hex}
                      type="button"
                      onClick={() => applyAccentColor(s.hex)}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-left transition cursor-pointer ${
                        isSelected
                          ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/40 bg-(--ad-card)'
                          : 'border-(--ad-line) bg-(--ad-card) hover:border-(--ad-primary)/60'
                      }`}
                    >
                      <span className="size-4.5 rounded-full border border-black/15 shadow-2xs shrink-0" style={{ backgroundColor: s.hex }} />
                      <span className="text-[11px] font-bold text-(--ad-ink) truncate">{s.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* DROPDOWN 4: Typography Font Families (17 Fonts) */}
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) shadow-2xs transition">
          <button
            type="button"
            onClick={() => setFontDropdownOpen((prev) => !prev)}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="size-9 rounded-xl flex items-center justify-center bg-(--ad-primary-soft) text-(--ad-primary) font-bold text-sm shrink-0">
                4
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-(--ad-ink)">
                    Typography Font Families
                  </h2>
                  <span className="rounded-full bg-(--ad-primary-soft) text-(--ad-primary) px-2 py-0.5 text-[10px] font-bold">
                    17 Typefaces
                  </span>
                </div>
                <p className="text-xs text-(--ad-muted) truncate mt-0.5">
                  Currently active: <strong className="text-(--ad-ink)" style={{ fontFamily: config.fontFamily }}>{activeFontObj?.name || 'Inter (Modern & Crisp)'}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-(--ad-line)/30 text-(--ad-ink)" style={{ fontFamily: config.fontFamily }}>
                Aa Bb Gg
              </span>
              <span className="text-xs font-bold text-(--ad-muted)">
                {fontDropdownOpen ? '▲ Close' : '▼ Select Font'}
              </span>
            </div>
          </button>

          {fontDropdownOpen && (
            <div className="border-t border-(--ad-line) p-4 sm:p-5 bg-(--ad-bg)/40 space-y-3.5 animate-in fade-in duration-150">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'Modern Sans', 'Geometric Sans', 'Editorial Serif', 'Classical & Literary', 'Technical & Monospace'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveFontCat(cat)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        activeFontCat === cat
                          ? 'bg-(--ad-primary) text-white shadow-xs'
                          : 'bg-(--ad-card) text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-line)/40'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-(--ad-muted)">Dynamically loaded via Google Fonts CDN</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {filteredFonts.map((f) => {
                  const isSelected = config.fontFamily === f.family
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => applyFont(f)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                        isSelected
                          ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/40 bg-(--ad-card) shadow-sm'
                          : 'border-(--ad-line) bg-(--ad-card) hover:border-(--ad-primary)/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-(--ad-ink)" style={{ fontFamily: f.family }}>
                          {f.name}
                        </p>
                        <p className="text-[11px] text-(--ad-muted) truncate mt-0.5" style={{ fontFamily: f.family }}>
                          {f.sample}
                        </p>
                        <span className="inline-block mt-1 rounded bg-(--ad-line)/40 px-1.5 py-0.2 text-[9px] font-semibold text-(--ad-muted)">
                          {f.category}
                        </span>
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
            </div>
          )}
        </div>
      </div>

      {/* Live Interactive Component Preview Sandbox */}
      <section className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 sm:p-6 shadow-sm space-y-4">
        <div className="border-b border-(--ad-line) pb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-(--ad-ink)">
              Live Interactive Component Preview
            </h2>
            <p className="text-xs text-(--ad-muted)">
              Instantly reflects selected theme, background ({config.backgroundColor}), card surfaces, and font ({config.fontFamily}).
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
            Live Preview Synchronized
          </span>
        </div>

        {/* Live Stage */}
        <div
          className="rounded-2xl border border-(--ad-line) p-5 sm:p-6 transition-all duration-300"
          style={{
            backgroundColor: config.backgroundColor,
            fontFamily: config.fontFamily,
          }}
        >
          {/* Header Preview */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: config.inputBorder }}>
            <div className="flex items-center gap-3">
              <span
                className="size-8 rounded-xl flex items-center justify-center text-white text-xs font-extrabold shadow-sm"
                style={{ backgroundColor: config.accentColor }}
              >
                GG
              </span>
              <div>
                <h3 className="text-sm font-extrabold" style={{ color: config.fontColor }}>
                  Gurukul Gateway Console
                </h3>
                <p className="text-[11px] opacity-70" style={{ color: config.fontColor }}>
                  Super Admin Management Portal
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg px-2.5 py-1 text-xs font-bold text-white shadow-2xs" style={{ backgroundColor: config.accentColor }}>
                Verified Admin
              </span>
            </div>
          </div>

          {/* Cards & KPIs Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4">
            <div
              className="rounded-xl border p-4 shadow-2xs"
              style={{
                backgroundColor: config.cardColor,
                borderColor: config.inputBorder,
              }}
            >
              <p className="text-xs font-medium opacity-70" style={{ color: config.fontColor }}>Total Schools</p>
              <p className="mt-1 text-2xl font-extrabold" style={{ color: config.fontColor }}>1,666</p>
              <p className="mt-0.5 text-[11px] font-semibold" style={{ color: config.accentColor }}>+42 approved this week</p>
            </div>

            <div
              className="rounded-xl border p-4 shadow-2xs"
              style={{
                backgroundColor: config.cardColor,
                borderColor: config.inputBorder,
              }}
            >
              <p className="text-xs font-medium opacity-70" style={{ color: config.fontColor }}>Pending Approvals</p>
              <p className="mt-1 text-2xl font-extrabold" style={{ color: config.fontColor }}>24</p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="rounded bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5">High Priority</span>
              </div>
            </div>

            <div
              className="rounded-xl border p-4 shadow-2xs space-y-2.5"
              style={{
                backgroundColor: config.cardColor,
                borderColor: config.inputBorder,
              }}
            >
              <label className="text-xs font-semibold block" style={{ color: config.fontColor }}>
                Quick Search Leads
              </label>
              <input
                type="text"
                defaultValue="Parent enquiry..."
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                style={{
                  backgroundColor: config.inputBg,
                  borderColor: config.inputBorder,
                  color: config.fontColor,
                }}
              />
              <button
                type="button"
                className="w-full rounded-lg py-1.5 text-xs font-bold text-white shadow-2xs hover:brightness-110 transition cursor-pointer"
                style={{ backgroundColor: config.accentColor }}
              >
                Search Database
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
