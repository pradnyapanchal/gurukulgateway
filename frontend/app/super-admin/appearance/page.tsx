'use client'

import { useEffect, useState } from 'react'

import { IconCheck, IconPalette } from '@/components/admin/icons'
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

    desc: 'Clean porcelain background with peach coral and navy highlights.',

    bg: '#fff1f2',

    card: '#ffffff',

    accent: '#f43f5e',

    ink: '#0f172a',

    tag: 'Coral Slate',

  },

]



type AccentOption = {

  id: string

  name: string

  hex: string

}



const ACCENT_OPTIONS: AccentOption[] = [

  { id: 'blue', name: 'Corporate Blue', hex: '#2563eb' },

  { id: 'coral', name: 'Peach Coral', hex: '#ff6584' },

  { id: 'cyan', name: 'Electric Cyan', hex: '#06b6d4' },

  { id: 'pink', name: 'Magenta Pink', hex: '#ec4899' },

  { id: 'indigo', name: 'Deep Indigo', hex: '#4f46e5' },

  { id: 'emerald', name: 'Emerald Green', hex: '#059669' },

  { id: 'amber', name: 'Warm Amber', hex: '#d97706' },

  { id: 'slate', name: 'Neutral Slate', hex: '#475569' },

]



export default function AppearancePage() {
  const [currentTheme, setCurrentTheme] = useState('executive-light')
  const [currentAccent, setCurrentAccent] = useState('blue')
  const [saveNote, setSaveNote] = useState<string | null>(null)

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('gurukul_admin_theme')
      if (savedTheme) setCurrentTheme(savedTheme)
      const savedAccent = localStorage.getItem('gurukul_admin_accent')
      if (savedAccent) setCurrentAccent(savedAccent)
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
    try {
      localStorage.setItem('gurukul_admin_theme', themeId)
      window.dispatchEvent(new Event('admin-theme-changed'))
      document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', themeId))
    } catch {}
    api('/super-admin/account/preferences', 'PUT', { theme: themeId, accent: currentAccent })
      .then(() => notifySaved('Theme color saved permanently to account'))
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
      .then(() => notifySaved('Brand accent saved permanently to account'))
      .catch(() => null)
  }

  return (

    <div className="mx-auto max-w-[1200px] space-y-8">

      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-(--ad-line) pb-5">

        <div>

          <div className="flex items-center gap-2">

            <span className="grid h-8 w-8 place-items-center rounded-lg bg-(--ad-primary-soft) text-(--ad-primary)">

              <IconPalette className="h-4 w-4" />

            </span>

            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold tracking-tight text-(--ad-ink)">Appearance &amp; Design Studio</h1>
              {saveNote && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200 shadow-2xs">
                  <IconCheck className="h-3.5 w-3.5" /> {saveNote}
                </span>
              )}
            </div>

          </div>

          <p className="mt-1 text-xs text-(--ad-muted)">

            Customize color themes, accent palettes, and styling across the Super Admin portal.

          </p>

        </div>

      </div>



      {/* Theme Presets */}

      <section className="space-y-4">

        <div>

          <h2 className="text-sm font-semibold text-(--ad-ink)">Theme Color Modes</h2>

          <p className="text-xs text-(--ad-muted)">

            Choose the base atmosphere and surface tone for all administrative consoles.

          </p>

        </div>



        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">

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

                <div className="mb-3.5 flex h-14 w-full overflow-hidden rounded-lg border border-black/10 shadow-inner" style={{ backgroundColor: t.bg }}>

                  <div className="flex flex-1 items-center justify-center p-2" style={{ backgroundColor: t.card }}>

                    <div className="flex items-center gap-1.5">

                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: t.accent }} />

                      <span className="h-2 w-10 rounded-full" style={{ backgroundColor: t.accent, opacity: 0.3 }} />

                    </div>

                  </div>

                </div>



                <div className="flex items-center justify-between">

                  <p className={`text-sm font-bold transition ${isSelected ? 'text-(--ad-primary)' : 'text-(--ad-ink) group-hover:text-(--ad-primary)'}`}>{t.name}</p>

                  <span className="rounded-md border border-(--ad-line) bg-(--ad-bg) px-2 py-0.5 text-[0.65rem] font-semibold text-(--ad-muted) group-hover:text-(--ad-ink)">

                    {t.tag}

                  </span>

                </div>

                <p className="mt-1.5 text-xs text-(--ad-muted) group-hover:text-(--ad-ink)/80">{t.desc}</p>



                {isSelected && (

                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-(--ad-primary)">

                    <IconCheck className="h-3.5 w-3.5" /> Active theme

                  </span>

                )}

              </button>

            )

          })}

        </div>

      </section>



      {/* Choice Accent Colors */}

      <section className="space-y-4">

        <div>

          <h2 className="text-sm font-semibold text-(--ad-ink)">Brand Accent Colors</h2>

          <p className="text-xs text-(--ad-muted)">

            Customize the primary highlight color used for active tabs, action buttons, links, and badges.

          </p>

        </div>



        <div className="flex flex-wrap gap-3">

          {ACCENT_OPTIONS.map((a) => {

            const isSelected = currentAccent === a.id

            return (

              <button

                key={a.id}

                type="button"

                onClick={() => applyAccent(a.id)}

                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${

                  isSelected

                    ? 'border-(--ad-primary) bg-(--ad-primary) text-white font-semibold shadow-xs ring-2 ring-(--ad-primary)/30'

                    : 'border-(--ad-line) bg-(--ad-card) text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 active:bg-(--ad-primary-soft)/50 active:scale-[0.98]'

                }`}

              >

                <span className="h-4 w-4 rounded-full border border-black/15 shadow-xs" style={{ backgroundColor: a.hex }} />

                <span className="font-semibold">{a.name}</span>

                {isSelected && <IconCheck className="ml-1 h-3.5 w-3.5 text-white" />}

              </button>

            )

          })}

        </div>

      </section>



      {/* Live Interactive Preview Sandbox */}

      <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-4">

        <div>

          <h2 className="text-sm font-semibold text-(--ad-ink)">Live Component Preview</h2>

          <p className="text-xs text-(--ad-muted)">

            This preview immediately reflects your selected theme and accent choice in real time.

          </p>

        </div>



        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          {/* Sample KPI */}

          <div className="rounded-lg border border-(--ad-line) bg-(--ad-bg) p-4">

            <p className="text-xs font-medium text-(--ad-muted)">Total Schools</p>

            <p className="mt-1 text-2xl font-bold text-(--ad-ink)">1,666</p>

            <p className="mt-0.5 text-[0.7rem] text-(--ad-primary) font-medium">Pan-India footprint</p>

          </div>



          {/* Sample Buttons */}

          <div className="flex flex-col justify-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) p-4">

            <button type="button" className="rounded-lg bg-(--ad-primary) px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110 active:brightness-95 cursor-pointer">

              Primary Action Button

            </button>

            <button type="button" className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 active:bg-(--ad-primary-soft)/50 cursor-pointer">

              Secondary Button

            </button>

          </div>



          {/* Sample Badges */}

          <div className="flex flex-col justify-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) p-4">

            <p className="text-xs font-medium text-(--ad-muted)">Status Badges</p>

            <div className="flex items-center gap-2">

              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Approved</span>

              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Review Pending</span>

            </div>

          </div>

        </div>

      </section>

    </div>

  )

}

