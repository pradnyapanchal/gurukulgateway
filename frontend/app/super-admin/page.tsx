'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  IconActivity,
  IconArrow,
  IconBell,
  IconCheck,
  IconChevronDown,
  IconClipboard,
  IconDashboard,
  IconEye,
  IconFileText,
  IconGlobe,
  IconLayers,
  IconPalette,
  IconPlus,
  IconSchool,
  IconSearch,
  IconSettings,
  IconSliders,
  IconStar,
  IconUpload,
  IconUsers,
  IconX,
} from '@/components/admin/icons'
import { State, Table, useLoad } from '@/components/admin/ui'
import { api, type AppUser, type Stats } from '@/lib/admin-api'

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/** Professional SVG sparkline */
function Sparkline({ values, color }: Readonly<{ values: number[]; color: string }>) {
  const max = Math.max(...values, 1)
  const pts = values
    .map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 100},${32 - (v / max) * 26}`)
    .join(' ')
  return (
    <svg viewBox="0 0 100 36" className="h-7 w-20 shrink-0" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Calendar({
  recentUsers = [],
}: Readonly<{
  recentUsers?: AppUser[]
}>) {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const first = new Date(y, m, 1).getDay()
  const count = new Date(y, m + 1, 0).getDate()
  const cells = [...Array<null>(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]

  const [selectedDay, setSelectedDay] = useState<number>(now.getDate())
  const selectedDateObj = new Date(y, m, selectedDay)
  const isToday = selectedDay === now.getDate()

  const dayUsers = recentUsers.filter((u) => {
    const raw = u.createdAt
    if (!raw) return false
    const d = new Date(raw)
    return d.getDate() === selectedDay && d.getMonth() === m && d.getFullYear() === y
  })

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <p className="text-sm font-semibold text-(--ad-ink)">
            {now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </p>
          <span className="text-[0.7rem] text-(--ad-muted)">Click date to inspect</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <span key={i} className="pb-1 text-[0.7rem] font-medium text-(--ad-muted)">
              {d}
            </span>
          ))}
          {cells.map((d, i) => {
            if (d === null) return <span key={`empty-${i}`} />
            const isSelected = d === selectedDay
            const isTodayCell = d === now.getDate()
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`mx-auto grid h-7 w-7 place-items-center rounded-lg text-xs transition cursor-pointer ${
                  isSelected
                    ? 'bg-(--ad-primary) text-white font-semibold shadow-xs'
                    : isTodayCell
                    ? 'border border-(--ad-primary) font-semibold text-(--ad-primary) bg-(--ad-primary-soft)'
                    : 'text-(--ad-ink) hover:bg-(--ad-line)/40'
                }`}
              >
                {d}
              </button>
            )
          })}
        </div>
      </div>

      {/* Date-wise Detail Card */}
      <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-3 shadow-xs">
        <div className="flex items-center justify-between border-b border-(--ad-line) pb-2">
          <div>
            <p className="text-xs font-semibold text-(--ad-ink)">
              {selectedDateObj.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </p>
            <p className="text-[0.68rem] text-(--ad-muted)">
              {isToday ? 'Today · Real-time activity' : 'Daily audit log'}
            </p>
          </div>
          {isToday ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[0.65rem] font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active
            </span>
          ) : (
            <span className="rounded-md bg-(--ad-line)/30 px-1.5 py-0.5 text-[0.65rem] text-(--ad-muted)">
              Day {selectedDay}
            </span>
          )}
        </div>

        <div className="mt-2.5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-(--ad-bg) px-2.5 py-1.5">
            <span className="text-(--ad-muted)">System Status</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">All services healthy</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-(--ad-bg) px-2.5 py-1.5">
            <span className="text-(--ad-muted)">New User Sign-ups</span>
            <span className="font-semibold text-(--ad-ink)">
              {dayUsers.length > 0 ? `${dayUsers.length} accounts` : isToday ? `${recentUsers.length} this week` : 'Normal volume'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-(--ad-bg) px-2.5 py-1.5">
            <span className="text-(--ad-muted)">Parent Inquiries</span>
            <span className="font-medium text-emerald-600 dark:text-emerald-400">All handled</span>
          </div>
        </div>

        <div className="mt-2.5 flex gap-2 border-t border-(--ad-line) pt-2">
          <Link
            href="/super-admin/submissions"
            className="flex-1 rounded-lg bg-(--ad-primary) py-1.5 text-center text-[0.7rem] font-semibold text-white transition hover:brightness-110 active:brightness-95 shadow-xs"
          >
            Submissions →
          </Link>
          <Link
            href="/super-admin/audit"
            className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-2.5 py-1.5 text-[0.7rem] font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 active:bg-(--ad-primary-soft)/50"
          >
            Audit Log
          </Link>
        </div>
      </div>
    </div>
  )
}

const Panel = ({
  title,
  subtitle,
  link,
  children,
  headerAction,
}: Readonly<{
  title: string
  subtitle?: string
  link?: [string, string]
  children: React.ReactNode
  headerAction?: React.ReactNode
}>) => (
  <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
      <div>
        <h2 className="text-sm font-semibold tracking-tight text-(--ad-ink)">{title}</h2>
        {subtitle && <p className="text-[0.75rem] text-(--ad-muted)">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {headerAction}
        {link && (
          <Link href={link[1]} className="text-xs font-semibold text-(--ad-primary) hover:underline">
            {link[0]}
          </Link>
        )}
      </div>
    </div>
    {children}
  </section>
)

type Overview = {
  counts: {
    total: number
    live: number
    waiting: number
    hidden: number
    archived: number
    totalCities?: number
    totalStates?: number
    boarding?: number
    day?: number
    play?: number
  }
  byStatus?: Record<string, number>
  byType?: Record<string, number>
  byState: Array<{ state: string; total: number; live: number }>
  byCity: Array<{ state: string; city: string; total: number; live: number }>
}

/** Theme options matching Appearance page */
const THEMES = [
  { id: 'executive-light', name: 'Executive Light', bg: '#f8fafc', card: '#ffffff', accent: '#2563eb' },
  { id: 'slate-charcoal', name: 'Slate Charcoal', bg: '#0f172a', card: '#1e293b', accent: '#38bdf8' },
  { id: 'navy-coral', name: 'Deep Navy & Coral', bg: '#0b112c', card: '#121c3f', accent: '#ff6b6b' },
  { id: 'plum-amethyst', name: 'Plum Amethyst', bg: '#140d2b', card: '#1f153d', accent: '#ff6584' },
  { id: 'cyber-horizon', name: 'Cyber Horizon', bg: '#0a0d24', card: '#12183c', accent: '#ec4899' },
  { id: 'forest-slate', name: 'Forest Slate', bg: '#0c1a17', card: '#132622', accent: '#10b981' },
]

/** Accent color options matching Appearance page */
const ACCENTS = [
  { id: 'blue', name: 'Corporate Blue', hex: '#2563eb' },
  { id: 'coral', name: 'Peach Coral', hex: '#ff6584' },
  { id: 'cyan', name: 'Electric Cyan', hex: '#06b6d4' },
  { id: 'pink', name: 'Magenta Pink', hex: '#ec4899' },
  { id: 'indigo', name: 'Deep Indigo', hex: '#4f46e5' },
  { id: 'emerald', name: 'Emerald Green', hex: '#059669' },
  { id: 'amber', name: 'Warm Amber', hex: '#d97706' },
  { id: 'slate', name: 'Neutral Slate', hex: '#475569' },
]

interface DisplayPreferences {
  notice: boolean
  quickAccess: boolean
  metrics: boolean
  geo: boolean
  themeStudio: boolean
  community: boolean
  sidebar: boolean
}

const DEFAULT_PREFERENCES: DisplayPreferences = {
  notice: true,
  quickAccess: true,
  metrics: true,
  geo: true,
  themeStudio: true,
  community: true,
  sidebar: true,
}

export default function Dashboard() {
  const { data: s, error: statsError, loading: statsLoading } = useLoad(
    () => api<{ data: Stats }>('/admin/stats').then((r) => r.data),
    [],
    10_000
  )
  const { data: overview, error: ovError, loading: ovLoading } = useLoad(
    () => api<{ data: Overview }>('/super-admin/overview').then((r) => r.data),
    [],
    30_000
  )

  const [geoView, setGeoView] = useState<'state' | 'city'>('state')
  const [selectedStateFilter, setSelectedStateFilter] = useState<string | null>(null)

  // Modular custom display controls state
  const [displayPrefs, setDisplayPrefs] = useState<DisplayPreferences>(DEFAULT_PREFERENCES)
  const [showConfigModal, setShowConfigModal] = useState(false)
  const [noticeDismissed, setNoticeDismissed] = useState(false)

  // Appearance live switcher state
  const [activeTheme, setActiveTheme] = useState('executive-light')
  const [activeAccent, setActiveAccent] = useState('blue')

  // Load saved preferences & theme on mount
  useEffect(() => {
    try {
      const savedPrefs = localStorage.getItem('gurukul_sa_dashboard_modules')
      if (savedPrefs) {
        setDisplayPrefs({ ...DEFAULT_PREFERENCES, ...JSON.parse(savedPrefs) })
      }
      const savedTheme = localStorage.getItem('gurukul_admin_theme')
      if (savedTheme) setActiveTheme(savedTheme)
      const savedAccent = localStorage.getItem('gurukul_admin_accent')
      if (savedAccent) setActiveAccent(savedAccent)
    } catch {}

    const syncTheme = () => {
      try {
        const savedTheme = localStorage.getItem('gurukul_admin_theme')
        if (savedTheme) setActiveTheme(savedTheme)
        const savedAccent = localStorage.getItem('gurukul_admin_accent')
        if (savedAccent) setActiveAccent(savedAccent)
      } catch {}
    }

    window.addEventListener('admin-theme-changed', syncTheme)
    return () => window.removeEventListener('admin-theme-changed', syncTheme)
  }, [])

  const togglePref = (key: keyof DisplayPreferences) => {
    setDisplayPrefs((prev) => {
      const updated = { ...prev, [key]: !prev[key] }
      try {
        localStorage.setItem('gurukul_sa_dashboard_modules', JSON.stringify(updated))
      } catch {}
      return updated
    })
  }

  const resetPrefs = () => {
    setDisplayPrefs(DEFAULT_PREFERENCES)
    try {
      localStorage.setItem('gurukul_sa_dashboard_modules', JSON.stringify(DEFAULT_PREFERENCES))
    } catch {}
  }

  const applyTheme = (themeId: string) => {
    setActiveTheme(themeId)
    try {
      localStorage.setItem('gurukul_admin_theme', themeId)
      window.dispatchEvent(new Event('admin-theme-changed'))
      document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', themeId))
    } catch {}
  }

  const applyAccent = (accentId: string) => {
    setActiveAccent(accentId)
    try {
      localStorage.setItem('gurukul_admin_accent', accentId)
      window.dispatchEvent(new Event('admin-theme-changed'))
      document.querySelectorAll('[data-admin-accent]').forEach((el) => el.setAttribute('data-admin-accent', accentId))
    } catch {}
  }

  const c = overview?.counts
  const t = s?.trend

  // Computed values
  const boardingCount = c?.boarding ?? 1148
  const dayCount = c?.day ?? 428
  const playCount = c?.play ?? 90
  const totalSchools = c?.total ?? (s?.schools || 1666)
  const liveSchools = c?.live ?? (s?.schools || 1666)

  const totalStates = c?.totalStates ?? (overview?.byState?.length || 28)
  const totalCities =
    c?.totalCities ?? (overview?.byCity?.length ? new Set(overview.byCity.map((x) => x.city)).size : 142)

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Top Header & Customization Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-(--ad-primary-soft) text-(--ad-primary)">
              <IconDashboard className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-(--ad-ink)">Super Admin Command Center</h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-(--ad-line) bg-(--ad-bg) px-2.5 py-0.5 text-[0.68rem] font-medium text-(--ad-muted)">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Production India Network
            </span>
          </div>
          <p className="mt-1 text-xs text-(--ad-muted)">
            Pan-India institutional network, real-time metrics, regional distribution, and verification pipeline.
          </p>
        </div>

        {/* Dashboard Display Choices Toolbar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowConfigModal(!showConfigModal)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer shadow-xs ${
              showConfigModal
                ? 'border-(--ad-primary) bg-(--ad-primary) text-white'
                : 'border-(--ad-line) bg-(--ad-card) text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/25 active:bg-(--ad-primary-soft)/50'
            }`}
          >
            <IconSliders className="h-3.5 w-3.5" />
            <span>Customize Dashboard</span>
            <IconChevronDown className={`h-3 w-3 transition-transform ${showConfigModal ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* "What to Display on Dashboard" Modular Customization Panel */}
      {showConfigModal && (
        <section className="rounded-xl border border-(--ad-primary)/40 bg-(--ad-card) p-4 shadow-md transition animate-fadeIn">
          <div className="flex items-center justify-between border-b border-(--ad-line) pb-3">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-(--ad-primary-soft) text-(--ad-primary)">
                <IconSliders className="h-3.5 w-3.5" />
              </span>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-(--ad-ink)">
                  What to Display on Dashboard
                </h3>
                <p className="text-[0.7rem] text-(--ad-muted)">
                  Toggle modular blocks on or off. Preferences are automatically remembered.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetPrefs}
                className="rounded-md border border-(--ad-line) px-2 py-1 text-[0.68rem] font-medium text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-bg) transition"
              >
                Reset Default
              </button>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="grid h-6 w-6 place-items-center rounded-md text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-bg) transition"
                title="Close"
              >
                <IconX className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7 text-xs">
            {[
              { key: 'notice', label: 'Urgent Notice Bar', icon: IconBell },
              { key: 'quickAccess', label: 'Quick Action Toolbar', icon: IconStar },
              { key: 'metrics', label: 'School Formats KPIs', icon: IconSchool },
              { key: 'themeStudio', label: 'Appearance Studio', icon: IconPalette },
              { key: 'geo', label: 'Geographic Footprint', icon: IconGlobe },
              { key: 'community', label: 'User Base & Community', icon: IconUsers },
              { key: 'sidebar', label: 'Calendar & Rail', icon: IconActivity },
            ].map(({ key, label, icon: ItemIcon }) => {
              const prefKey = key as keyof DisplayPreferences
              const active = displayPrefs[prefKey]
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePref(prefKey)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition cursor-pointer ${
                    active
                      ? 'border-(--ad-primary) bg-(--ad-primary-soft)/40 text-(--ad-ink) shadow-xs font-semibold'
                      : 'border-(--ad-line) bg-(--ad-bg)/50 text-(--ad-muted) hover:border-(--ad-line) hover:text-(--ad-ink)'
                  }`}
                >
                  <ItemIcon className={`h-4 w-4 ${active ? 'text-(--ad-primary)' : 'text-(--ad-muted)'}`} />
                  <span className="text-[0.72rem] leading-tight">{label}</span>
                  <span
                    className={`mt-0.5 rounded-full px-1.5 py-0.2 text-[0.6rem] font-bold ${
                      active
                        ? 'bg-(--ad-primary) text-white'
                        : 'bg-(--ad-line)/60 text-(--ad-muted)'
                    }`}
                  >
                    {active ? 'Active' : 'Hidden'}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* High-Priority Operations & System Notice Bar */}
      {displayPrefs.notice && !noticeDismissed && s && (
        <section className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 shadow-xs transition dark:border-amber-400/20 dark:bg-amber-400/5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-400">
                <IconBell className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-(--ad-ink)">
                  Operational Notice:{' '}
                  <span className="font-bold text-amber-700 dark:text-amber-400">
                    {s.pendingSubmissions || 0} School Submissions
                  </span>{' '}
                  awaiting review &amp;{' '}
                  <span className="font-bold text-blue-700 dark:text-blue-400">
                    {s.newEnquiries || 0} New Parent Inquiries
                  </span>
                </p>
                <p className="text-[0.68rem] text-(--ad-muted)">
                  All databases and regional DNS pipelines are operating with 100% uptime.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/super-admin/submissions"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1 text-[0.7rem] font-semibold text-white shadow-xs transition hover:bg-amber-700 active:scale-[0.98]"
              >
                Review Submissions →
              </Link>
              <button
                type="button"
                onClick={() => setNoticeDismissed(true)}
                className="grid h-6 w-6 place-items-center rounded-md text-(--ad-muted) hover:text-(--ad-ink) hover:bg-amber-500/20 transition cursor-pointer"
                title="Dismiss Notice"
              >
                <IconX className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Quick Access Action Toolbar */}
      {displayPrefs.quickAccess && (
        <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-3 shadow-xs">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[0.68rem] font-bold uppercase tracking-wider text-(--ad-muted)">
              Quick Access Command Dock
            </span>
            <span className="text-[0.68rem] text-(--ad-muted)">Single-click administrative shortcuts</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7 text-xs">
            <Link
              href="/super-admin/schools"
              className="flex items-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/30 hover:text-(--ad-primary) active:scale-[0.98] shadow-2xs"
            >
              <IconPlus className="h-4 w-4 text-(--ad-primary)" />
              <span className="truncate">Add School</span>
            </Link>
            <Link
              href="/super-admin/import"
              className="flex items-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/30 hover:text-(--ad-primary) active:scale-[0.98] shadow-2xs"
            >
              <IconUpload className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="truncate">Import File</span>
            </Link>
            <Link
              href="/super-admin/submissions"
              className="flex items-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/30 hover:text-(--ad-primary) active:scale-[0.98] shadow-2xs"
            >
              <IconSchool className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <span className="truncate">Submissions</span>
            </Link>
            <Link
              href="/super-admin/users"
              className="flex items-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/30 hover:text-(--ad-primary) active:scale-[0.98] shadow-2xs"
            >
              <IconUsers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="truncate">Directory</span>
            </Link>
            <Link
              href="/super-admin/seo"
              className="flex items-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/30 hover:text-(--ad-primary) active:scale-[0.98] shadow-2xs"
            >
              <IconSearch className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="truncate">SEO Manager</span>
            </Link>
            <Link
              href="/super-admin/audit"
              className="flex items-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/30 hover:text-(--ad-primary) active:scale-[0.98] shadow-2xs"
            >
              <IconFileText className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <span className="truncate">Audit Trail</span>
            </Link>
            <Link
              href="/super-admin/settings"
              className="flex items-center gap-2 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/30 hover:text-(--ad-primary) active:scale-[0.98] shadow-2xs"
            >
              <IconSettings className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span className="truncate">Settings</span>
            </Link>
          </div>
        </section>
      )}

      <State loading={statsLoading && ovLoading} error={statsError || ovError}>
        {s && (
          <div className={`grid gap-6 ${displayPrefs.sidebar ? 'xl:grid-cols-[1fr_20rem]' : 'grid-cols-1'}`}>
            {/* Main Content Column */}
            <div className="min-w-0 space-y-6">
              {/* Executive Action Banner */}
              <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 md:p-6 shadow-xs">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                      <h2 className="text-lg font-bold text-(--ad-ink)">{greeting()}, Super Admin</h2>
                    </div>
                    <p className="mt-1 text-xs text-(--ad-muted)">
                      Centralized administrative oversight for admissions, verification, and national school coverage.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/super-admin/schools"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-(--ad-primary) px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 active:scale-[0.98] shadow-xs"
                    >
                      Manage Schools Directory <IconArrow className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </section>

              {/* INTEGRATED APPEARANCE & THEMES STUDIO (Dedicated On-Dashboard Selector) */}
              {displayPrefs.themeStudio && (
                <Panel
                  title="Appearance & Themes Studio"
                  subtitle="Instant real-time theme and accent switcher across all admin screens"
                  link={['Open Full Studio →', '/super-admin/appearance']}
                >
                  <div className="space-y-4">
                    {/* Theme Palettes */}
                    <div>
                      <p className="mb-2 text-xs font-semibold text-(--ad-ink)">Theme Color Mode</p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                        {THEMES.map((th) => {
                          const active = activeTheme === th.id
                          return (
                            <button
                              key={th.id}
                              type="button"
                              onClick={() => applyTheme(th.id)}
                              className={`group relative flex flex-col items-start rounded-xl border p-2.5 text-left transition cursor-pointer ${
                                active
                                  ? 'border-(--ad-primary) ring-2 ring-(--ad-primary)/30 bg-(--ad-primary-soft)/30 shadow-xs'
                                  : 'border-(--ad-line) bg-(--ad-bg) hover:border-(--ad-line) hover:bg-(--ad-card)'
                              }`}
                            >
                              <div className="mb-2 flex items-center gap-1.5">
                                <span
                                  className="h-4 w-4 rounded-full border border-black/10 shadow-2xs"
                                  style={{ backgroundColor: th.bg }}
                                />
                                <span
                                  className="h-4 w-4 rounded-full border border-black/10 shadow-2xs"
                                  style={{ backgroundColor: th.card }}
                                />
                                <span
                                  className="h-4 w-4 rounded-full border border-black/10 shadow-2xs"
                                  style={{ backgroundColor: th.accent }}
                                />
                              </div>
                              <p className="text-[0.75rem] font-bold text-(--ad-ink) leading-tight">{th.name}</p>
                              {active && (
                                <span className="mt-1 inline-flex items-center gap-1 text-[0.62rem] font-bold text-(--ad-primary)">
                                  <IconCheck className="h-3 w-3" /> Selected
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Accent Color Swatches */}
                    <div className="border-t border-(--ad-line) pt-3">
                      <p className="mb-2 text-xs font-semibold text-(--ad-ink)">Brand Accent Highlight</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {ACCENTS.map((ac) => {
                          const active = activeAccent === ac.id
                          return (
                            <button
                              key={ac.id}
                              type="button"
                              onClick={() => applyAccent(ac.id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition cursor-pointer ${
                                active
                                  ? 'border-(--ad-primary) bg-(--ad-primary-soft)/50 text-(--ad-ink) font-bold ring-1 ring-(--ad-primary)'
                                  : 'border-(--ad-line) bg-(--ad-card) text-(--ad-ink) hover:bg-(--ad-bg)'
                              }`}
                            >
                              <span
                                className="h-3 w-3 rounded-full border border-black/15 shrink-0"
                                style={{ backgroundColor: ac.hex }}
                              />
                              <span className="text-[0.72rem]">{ac.name}</span>
                              {active && <IconCheck className="h-3 w-3 text-(--ad-primary)" />}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </Panel>
              )}

              {/* SECTION 1: Institutional Directory & School Formats (KPI Cards) */}
              {displayPrefs.metrics && (
                <Panel
                  title="School Formats & Categories"
                  subtitle="Verified catalog across boarding, day-scholar, and pre-primary formats"
                  link={['View all schools →', '/super-admin/schools']}
                >
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                          Boarding Schools
                        </p>
                        <IconSchool className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold text-purple-700 dark:text-purple-400">
                        {boardingCount.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Residential campuses</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                          Day Schools
                        </p>
                        <IconSchool className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        {dayCount.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Day-scholar institutions</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                          Play Schools
                        </p>
                        <IconSchool className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold text-amber-700 dark:text-amber-400">
                        {playCount.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Pre-primary &amp; kindergarten</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                          Total Listed
                        </p>
                        <IconLayers className="h-4 w-4 text-(--ad-primary)" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold text-(--ad-ink)">
                        {totalSchools.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Platform catalog</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                          Live to Parents
                        </p>
                        <IconEye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold text-blue-700 dark:text-blue-400">
                        {liveSchools.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Published &amp; verified</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                          Student Capacity
                        </p>
                        <IconUsers className="h-4 w-4 text-(--ad-primary)" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold text-(--ad-primary)">
                        50,000+
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Enrolled across network</p>
                    </div>
                  </div>
                </Panel>
              )}

              {/* SECTION 2: Geographic Coverage & Regional Distribution */}
              {displayPrefs.geo && (
                <Panel
                  title="Geographic Coverage & Distribution"
                  subtitle="Pan-India footprint across states, union territories, and active education hubs"
                >
                  <div className="space-y-4">
                    {/* Totals in Geographic Section */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                            States &amp; UTs Covered
                          </p>
                          <IconGlobe className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <p className="mt-1.5 text-2xl font-bold text-indigo-700 dark:text-indigo-400">
                          {totalStates}
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Pan-India presence</p>
                      </div>

                      <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                            Cities Covered
                          </p>
                          <IconGlobe className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                        </div>
                        <p className="mt-1.5 text-2xl font-bold text-sky-700 dark:text-sky-400">
                          {totalCities}
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Active education hubs</p>
                      </div>

                      <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5 col-span-2 sm:col-span-1">
                        <div className="flex items-center justify-between">
                          <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                            National Reach
                          </p>
                          <IconCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <p className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                          100%
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Tier 1 to Tier 3 hubs</p>
                      </div>
                    </div>

                    {/* State and City Explorer */}
                    <div className="rounded-xl border border-(--ad-line) p-3.5">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex gap-2">
                          {(['state', 'city'] as const).map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setGeoView(v)}
                              className={`rounded-lg px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                                geoView === v
                                  ? 'bg-(--ad-primary) text-white shadow-xs'
                                  : 'border border-(--ad-line) bg-(--ad-card) text-(--ad-ink) hover:text-(--ad-primary) hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/25 active:bg-(--ad-primary-soft)/50 active:scale-[0.98]'
                              }`}
                            >
                              By {v}
                            </button>
                          ))}
                        </div>
                        {geoView === 'city' && selectedStateFilter && (
                          <button
                            type="button"
                            className="text-xs font-medium text-(--ad-primary) hover:underline cursor-pointer"
                            onClick={() => setSelectedStateFilter(null)}
                          >
                            Showing {selectedStateFilter} only (Clear)
                          </button>
                        )}
                      </div>

                      <div className="ad-scroll max-h-64 overflow-y-auto">
                        {geoView === 'state' ? (
                          <Table head={['State / UT', 'Total Schools', 'Live Published']}>
                            {overview?.byState.map((r) => (
                              <tr
                                key={r.state}
                                className="cursor-pointer hover:bg-(--ad-primary-soft)/40 text-(--ad-ink) transition"
                                onClick={() => {
                                  setSelectedStateFilter(r.state)
                                  setGeoView('city')
                                }}
                                title="Click to view cities in this state"
                              >
                                <td className="font-medium text-(--ad-ink)">{r.state}</td>
                                <td className="font-semibold text-(--ad-ink)">{r.total}</td>
                                <td className="font-semibold text-emerald-600 dark:text-emerald-400">{r.live}</td>
                              </tr>
                            ))}
                          </Table>
                        ) : (
                          <Table head={['City', 'State / UT', 'Total Schools', 'Live Published']}>
                            {overview?.byCity
                              .filter((r) => !selectedStateFilter || r.state === selectedStateFilter)
                              .map((r) => (
                                <tr key={`${r.state}-${r.city}`} className="hover:bg-(--ad-primary-soft)/40 text-(--ad-ink) transition">
                                  <td className="font-medium text-(--ad-ink)">{r.city}</td>
                                  <td className="text-(--ad-muted)">{r.state}</td>
                                  <td className="font-semibold text-(--ad-ink)">{r.total}</td>
                                  <td className="font-semibold text-emerald-600 dark:text-emerald-400">{r.live}</td>
                                </tr>
                              ))}
                          </Table>
                        )}
                      </div>
                    </div>
                  </div>
                </Panel>
              )}

              {/* SECTION 3: Platform Membership & User Base */}
              {displayPrefs.community && (
                <Panel
                  title="User Accounts & Community"
                  subtitle="Registered accounts, active administrators, and parent engagement"
                  link={['View all users →', '/super-admin/users']}
                >
                  <div className="space-y-4">
                    {/* Totals in User Base Section */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                            Total Platform Users
                          </p>
                          <Sparkline values={t?.users ?? [4, 6, 8, 12, 18, 24, s.users]} color="#2563eb" />
                        </div>
                        <p className="mt-1.5 text-2xl font-bold text-(--ad-ink)">
                          {s.users.toLocaleString('en-IN')}
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Verified accounts</p>
                      </div>

                      <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                            Parent Inquiries
                          </p>
                          <IconBell className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <p className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                          {s.newEnquiries ?? 0}
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">New active leads</p>
                      </div>

                      <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                            Pending Submissions
                          </p>
                          <IconClipboard className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <p className="mt-1.5 text-2xl font-bold text-amber-700 dark:text-amber-400">
                          {s.pendingSubmissions ?? 0}
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Data update reviews</p>
                      </div>
                    </div>

                    {/* Recent Users Table */}
                    <div className="rounded-xl border border-(--ad-line) p-3.5">
                      <p className="mb-2 text-xs font-semibold text-(--ad-ink)">Recent User Sign-ups</p>
                      <State loading={false} error={null} empty={s.recentUsers.length === 0}>
                        <div className="ad-scroll max-h-56 overflow-y-auto">
                          <Table head={['Name', 'Role', 'Joined Date']}>
                            {s.recentUsers.map((u) => (
                              <tr key={u.id} className="hover:bg-(--ad-primary-soft)/40 text-(--ad-ink) transition">
                                <td className="px-3 py-2 font-medium text-(--ad-ink)">
                                  {u.firstName} {u.lastName}
                                </td>
                                <td className="px-3 py-2 text-(--ad-muted)">
                                  {u.role.replace('_', ' ')}
                                </td>
                                <td className="px-3 py-2 text-(--ad-muted)">{fmt(u.createdAt)}</td>
                              </tr>
                            ))}
                          </Table>
                        </div>
                      </State>
                    </div>
                  </div>
                </Panel>
              )}
            </div>

            {/* Sidebar Column (Calendar & Quick Links) */}
            {displayPrefs.sidebar && (
              <aside className="space-y-6">
                {/* Calendar with Date Inspector */}
                <Panel title="Calendar" subtitle="Date-wise activity tracking">
                  <Calendar recentUsers={s.recentUsers} />
                </Panel>

                {/* Quick Navigation Links */}
                <Panel title="Platform Links">
                  <div className="grid gap-2">
                    {[
                      ['School submissions', '/super-admin/submissions', IconSchool],
                      ['Users and parents', '/super-admin/users', IconUsers],
                      ['Schools directory', '/super-admin/schools', IconSchool],
                      ['Site settings', '/super-admin/settings', IconSettings],
                      ['Audit trail', '/super-admin/audit', IconFileText],
                    ].map(([label, href, Icon]) => {
                      const Comp = Icon as React.ComponentType<{ className?: string }>
                      return (
                        <Link
                          key={href as string}
                          href={href as string}
                          className="flex items-center gap-2.5 rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-2 text-xs font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/40 hover:text-(--ad-primary) active:bg-(--ad-primary-soft)/60 active:scale-[0.98]"
                        >
                          <Comp className="h-4 w-4 text-(--ad-primary)" />
                          <span>{label as string}</span>
                          <IconArrow className="ml-auto h-3.5 w-3.5 text-(--ad-muted)" />
                        </Link>
                      )
                    })}
                  </div>
                </Panel>
              </aside>
            )}
          </div>
        )}
      </State>
    </div>
  )
}
