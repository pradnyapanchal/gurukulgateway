'use client'

import { useEffect, useState } from 'react'

export interface StudentThemeConfig {
  presetId: string
  accentColor: string
  themeMode: 'light' | 'dark' | 'system'
  density: 'comfortable' | 'compact'
  fontSize: 'standard' | 'large'
}

export const THEME_PRESETS = [
  {
    id: 'gurukul-classic',
    name: 'Gurukul Navy & Royal Blue',
    desc: 'Official Gurukul Gateway aesthetic: crisp white cards, deep navy ink, and royal sapphire blue highlights.',
    accent: '#2563eb',
    previewBg: 'bg-slate-50',
    previewCard: 'bg-white border-slate-200',
    tag: 'Default Official',
  },
  {
    id: 'warm-amber',
    name: 'Gurukul Heritage & Gold',
    desc: 'Warm ivory background with rich golden amber accents and deep mahogany navy typography.',
    accent: '#d97706',
    previewBg: 'bg-amber-50/50',
    previewCard: 'bg-white border-amber-200',
    tag: 'Warm Heritage',
  },
  {
    id: 'emerald-ivy',
    name: 'Emerald Ivy League',
    desc: 'Prestigious botanical green palette inspired by premier residential and boarding school campuses.',
    accent: '#059669',
    previewBg: 'bg-emerald-50/40',
    previewCard: 'bg-white border-emerald-200',
    tag: 'Campus Green',
  },
  {
    id: 'royal-purple',
    name: 'Royal Amethyst & Violet',
    desc: 'Modern and vibrant purple theme with sleek borders, ideal for focused admissions tracking.',
    accent: '#7c3aed',
    previewBg: 'bg-purple-50/40',
    previewCard: 'bg-white border-purple-200',
    tag: 'Modern Violet',
  },
]

export default function StudentAppearancePage() {
  const [theme, setTheme] = useState<StudentThemeConfig>({
    presetId: 'gurukul-classic',
    accentColor: '#2563eb',
    themeMode: 'light',
    density: 'comfortable',
    fontSize: 'standard',
  })
  const [savedSuccess, setSavedSuccess] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('student_dashboard_theme')
      if (stored) {
        setTheme(JSON.parse(stored))
      }
    } catch {
      // ignore
    }
  }, [])

  const handleSelectPreset = (preset: typeof THEME_PRESETS[0]) => {
    setTheme((prev) => ({
      ...prev,
      presetId: preset.id,
      accentColor: preset.accent,
    }))
  }

  const handleSave = () => {
    try {
      localStorage.setItem('student_dashboard_theme', JSON.stringify(theme))
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 3000)
    } catch {
      alert('Could not save theme preference')
    }
  }

  const handleReset = () => {
    const defaultTheme: StudentThemeConfig = {
      presetId: 'gurukul-classic',
      accentColor: '#2563eb',
      themeMode: 'light',
      density: 'comfortable',
      fontSize: 'standard',
    }
    setTheme(defaultTheme)
    localStorage.removeItem('student_dashboard_theme')
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2000)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Appearance & Theme Settings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Customize colors, layout density, and readability in your Student & Parent Portal.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
          >
            Reset Default
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            Save Theme
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <span>✓</span>
          <span>Theme settings saved successfully to your browser preferences.</span>
        </div>
      )}

      {/* Preset Palette Selection */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Color Palettes & Presets</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {THEME_PRESETS.map((preset) => {
            const isSelected = theme.presetId === preset.id
            return (
              <div
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`relative rounded-2xl border-2 p-4 cursor-pointer transition ${
                  isSelected ? 'border-blue-600 bg-blue-50/20 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full shadow-xs" style={{ backgroundColor: preset.accent }} />
                    <span className="text-xs font-bold text-slate-900">{preset.name}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    {preset.tag}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">{preset.desc}</p>
                {isSelected && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-blue-600">
                    <span>✓ Active Preset</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Custom Accent Color & Display Mode */}
      <div className="grid sm:grid-cols-2 gap-6">
        {/* Theme Mode */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Display Mode</h3>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'light', label: 'Light', icon: '☀️' },
              { id: 'dark', label: 'Dark', icon: '🌙' },
              { id: 'system', label: 'System', icon: '💻' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setTheme((prev) => ({ ...prev, themeMode: mode.id as any }))}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition ${
                  theme.themeMode === mode.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="text-lg mb-1">{mode.icon}</span>
                <span>{mode.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Layout Density */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Layout Density</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'comfortable', label: 'Comfortable', desc: 'Spacious cards & generous margins' },
              { id: 'compact', label: 'Compact', desc: 'Higher information density' },
            ].map((den) => (
              <button
                key={den.id}
                type="button"
                onClick={() => setTheme((prev) => ({ ...prev, density: den.id as any }))}
                className={`flex flex-col text-left p-3.5 rounded-2xl border transition ${
                  theme.density === den.id
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="text-xs font-bold">{den.label}</span>
                <span className="text-[10px] text-slate-500 mt-0.5">{den.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Preview Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Preview</h3>
        <div className="rounded-2xl border border-slate-200 p-5 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl text-white font-bold flex items-center justify-center text-sm shadow-md"
              style={{ backgroundColor: theme.accentColor }}
            >
              G
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">The Doon School, Dehradun</p>
              <p className="text-xs text-slate-500">Admissions Application Status: Shortlisted</p>
            </div>
          </div>
          <button
            type="button"
            className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs"
            style={{ backgroundColor: theme.accentColor }}
          >
            View Details
          </button>
        </div>
      </div>
    </div>
  )
}
