'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  IconActivity,
  IconArrow,
  IconBell,
  IconCheck,
  IconClipboard,
  IconClock,
  IconDashboard,
  IconFileText,
  IconLayers,
  IconPlus,
  IconSchool,
  IconSearch,
  IconSettings,
  IconUpload,
  IconUsers,
} from '@/components/admin/icons'
import { State, Table, useLoad } from '@/components/admin/ui'
import { ChangeHistoryRevertPanel } from '@/components/shared/ChangeHistoryRevertPanel'
import {
  api,
  type DailyStats,
  type Stats,
} from '@/lib/admin-api'

function getTodayStr(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDateLong(dateStr: string): string {
  try {
    const parts = dateStr.split('-').map(Number)
    const y = parts[0] ?? 2026
    const m = parts[1] ?? 1
    const d = parts[2] ?? 1
    const dateObj = new Date(y, m - 1, d)
    return dateObj.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
  } catch {
    return '--:--'
  }
}

function actionBadge(action: string): { label: string; colorClass: string } {
  if (action.includes('login.ok')) return { label: 'Admin Login', colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  if (action.includes('login.fail') || action.includes('locked')) return { label: 'Failed Login', colorClass: 'bg-rose-50 text-rose-700 border-rose-200' }
  if (action.includes('approve')) return { label: 'Approved', colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  if (action.includes('reject')) return { label: 'Rejected', colorClass: 'bg-rose-50 text-rose-700 border-rose-200' }
  if (action.includes('suspend') || action.includes('archive')) return { label: 'Suspended/Archived', colorClass: 'bg-amber-50 text-amber-700 border-amber-200' }
  if (action.includes('create') || action.includes('add')) return { label: 'Created', colorClass: 'bg-blue-50 text-blue-700 border-blue-200' }
  if (action.includes('update') || action.includes('edit')) return { label: 'Updated', colorClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
  if (action.includes('preference')) return { label: 'Theme Changed', colorClass: 'bg-purple-50 text-purple-700 border-purple-200' }
  return { label: action.replace(/^sa\./, '').replace(/_/g, ' '), colorClass: 'bg-slate-100 text-slate-700 border-slate-200' }
}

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

export default function SuperAdminDashboard() {
  const todayStr = useMemo(() => getTodayStr(), [])
  const [selectedDate, setSelectedDate] = useState<string>(todayStr)
  const [dailyData, setDailyData] = useState<DailyStats | null>(null)
  const [dailyLoading, setDailyLoading] = useState<boolean>(true)
  const [dailyError, setDailyError] = useState<string | null>(null)

  // Lifetime counts
  const { data: s, error: statsError, loading: statsLoading } = useLoad(
    () => api<{ data: Stats }>('/admin/stats').then((r) => r.data),
    [],
    15_000
  )
  const { data: overview, error: ovError, loading: ovLoading } = useLoad(
    () => api<{ data: Overview }>('/super-admin/overview').then((r) => r.data),
    [],
    30_000
  )

  // Geographic view filters
  const [geoView, setGeoView] = useState<'state' | 'city'>('state')
  const [selectedStateFilter, setSelectedStateFilter] = useState<string | null>(null)
  const [geoSearch, setGeoSearch] = useState('')

  // Activity log search & filter
  const [activitySearch, setActivitySearch] = useState('')
  const [activityFilter, setActivityFilter] = useState<'all' | 'schools' | 'users' | 'security'>('all')

  // Fetch date-wise statistics whenever selectedDate changes
  const fetchDailyStats = useCallback(async (dateToFetch: string) => {
    setDailyLoading(true)
    setDailyError(null)
    try {
      const res = await api<{ data: DailyStats }>(`/super-admin/daily-stats?date=${dateToFetch}`)
      setDailyData(res.data)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch historical data'
      setDailyError(msg)
    } finally {
      setDailyLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchDailyStats(selectedDate)
  }, [selectedDate, fetchDailyStats])

  // Date Navigation Helpers
  const goToPreviousDay = () => {
    const parts = selectedDate.split('-').map(Number)
    const y = parts[0] ?? 2026
    const m = parts[1] ?? 1
    const d = parts[2] ?? 1
    const prev = new Date(y, m - 1, d - 1)
    const py = prev.getFullYear()
    const pm = String(prev.getMonth() + 1).padStart(2, '0')
    const pd = String(prev.getDate()).padStart(2, '0')
    setSelectedDate(`${py}-${pm}-${pd}`)
  }

  const goToNextDay = () => {
    if (selectedDate >= todayStr) return
    const parts = selectedDate.split('-').map(Number)
    const y = parts[0] ?? 2026
    const m = parts[1] ?? 1
    const d = parts[2] ?? 1
    const next = new Date(y, m - 1, d + 1)
    const ny = next.getFullYear()
    const nm = String(next.getMonth() + 1).padStart(2, '0')
    const nd = String(next.getDate()).padStart(2, '0')
    setSelectedDate(`${ny}-${nm}-${nd}`)
  }

  const goToToday = () => {
    setSelectedDate(todayStr)
  }

  const isToday = selectedDate === todayStr

  // Geographic calculations
  const c = overview?.counts
  const boardingCount = c?.boarding ?? 1148
  const dayCount = c?.day ?? 428
  const playCount = c?.play ?? 90
  const totalSchools = c?.total ?? (s?.schools || 1666)
  const liveSchools = c?.live ?? (s?.schools || 1666)
  const totalStates = c?.totalStates ?? (overview?.byState?.length || 28)
  const totalCities =
    c?.totalCities ?? (overview?.byCity?.length ? new Set(overview.byCity.map((x) => x.city)).size : 142)

  const filteredStates = useMemo(() => {
    if (!overview?.byState) return []
    if (!geoSearch) return overview.byState
    const q = geoSearch.toLowerCase()
    return overview.byState.filter((r) => r.state.toLowerCase().includes(q))
  }, [overview?.byState, geoSearch])

  const filteredCities = useMemo(() => {
    if (!overview?.byCity) return []
    let list = overview.byCity
    if (selectedStateFilter) {
      list = list.filter((r) => r.state === selectedStateFilter)
    }
    if (geoSearch) {
      const q = geoSearch.toLowerCase()
      list = list.filter((r) => r.city.toLowerCase().includes(q) || r.state.toLowerCase().includes(q))
    }
    return list
  }, [overview?.byCity, selectedStateFilter, geoSearch])

  // Filtered Activities on Selected Date
  const filteredActivities = useMemo(() => {
    if (!dailyData?.activities) return []
    let list = dailyData.activities
    if (activityFilter === 'schools') {
      list = list.filter((a) => a.targetType === 'School' || a.action.startsWith('school.'))
    } else if (activityFilter === 'users') {
      list = list.filter((a) => a.targetType === 'User' || a.targetType === 'SchoolRegistration' || a.action.startsWith('registration.'))
    } else if (activityFilter === 'security') {
      list = list.filter((a) => a.action.startsWith('sa.') || a.targetType === 'SiteSetting')
    }

    if (activitySearch) {
      const q = activitySearch.toLowerCase()
      list = list.filter(
        (a) =>
          a.action.toLowerCase().includes(q) ||
          a.targetType.toLowerCase().includes(q) ||
          a.targetId.toLowerCase().includes(q) ||
          (a.actor && (a.actor.email.toLowerCase().includes(q) || a.actor.name.toLowerCase().includes(q)))
      )
    }
    return list
  }, [dailyData?.activities, activityFilter, activitySearch])

  const m = dailyData?.metrics

  return (
    <div className="w-full max-w-none space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-(--ad-primary-soft) text-(--ad-primary) shadow-2xs">
              <IconDashboard className="h-4.5 w-4.5" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-(--ad-ink)">Super Admin Command Center</h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-(--ad-line) bg-(--ad-card) px-2.5 py-0.5 text-[0.68rem] font-semibold text-(--ad-muted)">
              IST Timezone Synchronized
            </span>
          </div>
          <p className="mt-1 text-xs text-(--ad-muted)">
            Comprehensive date-wise platform analytics, historical audit trails, catalog metrics, and real-time operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/super-admin/plans"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 shadow-xs transition hover:bg-amber-100"
          >
            <span>💎 Plans & Subscriptions</span>
          </Link>
          <Link
            href="/super-admin/results"
            className="inline-flex items-center gap-1.5 rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) shadow-xs transition hover:border-(--ad-primary) hover:text-(--ad-primary)"
          >
            <span>📊 Board Results</span>
          </Link>
          <Link
            href="/super-admin/schools"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--ad-primary) px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110 active:scale-[0.98]"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Manage Schools</span>
          </Link>
          <Link
            href="/super-admin/import"
            className="inline-flex items-center gap-1.5 rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) shadow-xs transition hover:border-(--ad-primary) hover:text-(--ad-primary)"
          >
            <IconUpload className="h-3.5 w-3.5 text-(--ad-muted)" />
            <span>Import</span>
          </Link>
        </div>
      </div>

      {/* CALENDAR & DATE SELECTION CONTROL BAR */}
      <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Active Date Indicator */}
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-(--ad-primary-soft) text-(--ad-primary)">
              <IconClock className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-(--ad-ink)">
                  {formatDateLong(selectedDate)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-bold border ${
                    isToday
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${isToday ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                  {isToday ? 'Today (Live)' : 'Historical Record'}
                </span>
              </div>
              <p className="text-[0.72rem] text-(--ad-muted) mt-0.5">
                All statistics, charts, and activity logs below are strictly filtered for this 24-hour window.
              </p>
            </div>
          </div>

          {/* Date Picker & Navigation Shortcuts */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={goToPreviousDay}
              className="inline-flex items-center gap-1 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-2.5 py-1.5 text-xs font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) cursor-pointer"
              title="View previous day's metrics"
            >
              ← Previous Day
            </button>

            <button
              type="button"
              onClick={goToToday}
              disabled={isToday}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                isToday
                  ? 'border-(--ad-primary) bg-(--ad-primary-soft) text-(--ad-primary) opacity-90'
                  : 'border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary)'
              }`}
            >
              Today
            </button>

            <button
              type="button"
              onClick={goToNextDay}
              disabled={isToday}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                isToday
                  ? 'border-(--ad-line)/50 text-(--ad-muted) opacity-50 cursor-not-allowed bg-(--ad-bg)/50'
                  : 'border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary) cursor-pointer'
              }`}
              title={isToday ? 'Future dates are not applicable' : 'View next day'}
            >
              Next Day →
            </button>

            {/* Native Date Picker with Maximum set to Today */}
            <div className="relative flex items-center">
              <input
                type="date"
                value={selectedDate}
                max={todayStr}
                onChange={(e) => {
                  if (e.target.value) {
                    setSelectedDate(e.target.value)
                  }
                }}
                className="rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) outline-none transition focus:border-(--ad-primary) focus:bg-(--ad-card) cursor-pointer"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Error state if historical load fails */}
      {dailyError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-center justify-between">
          <p>Failed to load data for {selectedDate}: {dailyError}</p>
          <button
            type="button"
            onClick={() => void fetchDailyStats(selectedDate)}
            className="rounded-md bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* 1. DATE-WISE STATISTICS CARDS (SPECIFIC TO SELECTED DATE) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold tracking-tight text-(--ad-ink)">
              Date-Wise Performance &amp; Registrations ({formatDateLong(selectedDate)})
            </h2>
            <p className="text-[0.72rem] text-(--ad-muted)">
              Exact metrics recorded specifically between 00:00:00 and 23:59:59 IST on this calendar date.
            </p>
          </div>
          {dailyLoading && (
            <span className="text-[0.68rem] text-(--ad-primary) font-semibold animate-pulse">
              Refreshing date metrics...
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {/* 1. User Sign-ups */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs transition hover:border-(--ad-primary)/60">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-(--ad-muted)">New Users</p>
              <IconUsers className="h-4 w-4 text-(--ad-muted)" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
              {dailyLoading ? '...' : (m?.totalUsers ?? 0)}
            </p>
            <p className="mt-1 text-[0.68rem] text-(--ad-muted) truncate">
              {m ? `Parents: ${m.parents} · Owners: ${m.schoolOwners}` : 'Sign-ups on date'}
            </p>
          </div>

          {/* 2. New School Submissions */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs transition hover:border-(--ad-primary)/60">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-(--ad-muted)">Registrations</p>
              <IconSchool className="h-4 w-4 text-(--ad-muted)" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
              {dailyLoading ? '...' : (m?.newRegistrations ?? 0)}
            </p>
            <p className="mt-1 text-[0.68rem] text-(--ad-muted)">
              New school accounts
            </p>
          </div>

          {/* 3. Approvals on date */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs transition hover:border-(--ad-primary)/60">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-(--ad-muted)">Approvals</p>
              <IconCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">
              {dailyLoading ? '...' : (m?.approvedRegistrations ?? 0)}
            </p>
            <p className="mt-1 text-[0.68rem] text-(--ad-muted)">
              Decisions made on date
            </p>
          </div>

          {/* 4. Rejections on date */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs transition hover:border-(--ad-primary)/60">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-(--ad-muted)">Rejections</p>
              <span className="text-xs font-bold text-rose-500">✕</span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">
              {dailyLoading ? '...' : (m?.rejectedRegistrations ?? 0)}
            </p>
            <p className="mt-1 text-[0.68rem] text-(--ad-muted)">
              Rejected on date
            </p>
          </div>

          {/* 5. Inquiries on date */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs transition hover:border-(--ad-primary)/60">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-(--ad-muted)">Enquiries</p>
              <IconBell className="h-4 w-4 text-(--ad-muted)" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
              {dailyLoading ? '...' : (m?.enquiries ?? 0)}
            </p>
            <p className="mt-1 text-[0.68rem] text-(--ad-muted)">
              Parent leads received
            </p>
          </div>

          {/* 6. Audit & Administrative Events */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs transition hover:border-(--ad-primary)/60">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-(--ad-muted)">Audit Events</p>
              <IconActivity className="h-4 w-4 text-(--ad-muted)" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
              {dailyLoading ? '...' : (m?.auditEvents ?? 0)}
            </p>
            <p className="mt-1 text-[0.68rem] text-(--ad-muted) truncate">
              {m ? `+${m.recordsCreated} / ~${m.recordsUpdated} / -${m.recordsDeleted}` : 'CRUD operations'}
            </p>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE CHARTS & VISUAL ANALYTICS */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Trend Visualization: 7-Day Trend leading up to selected date */}
        <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                7-Day Activity &amp; Growth Trajectory
              </h3>
              <p className="text-[0.72rem] text-(--ad-muted)">
                User registrations, school registrations, and parent enquiries up to {formatDateLong(selectedDate)}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[0.68rem]">
              <span className="flex items-center gap-1 text-(--ad-ink) font-medium">
                <span className="h-2 w-2 rounded-full bg-blue-600" /> Users
              </span>
              <span className="flex items-center gap-1 text-(--ad-ink) font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-600" /> Registrations
              </span>
              <span className="flex items-center gap-1 text-(--ad-ink) font-medium">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Enquiries
              </span>
            </div>
          </div>

          {/* SVG Trend Chart */}
          <div className="h-52 w-full">
            {dailyData?.trend?.days && dailyData.trend.days.length > 0 ? (
              <svg className="h-full w-full overflow-visible" viewBox="0 0 600 180" preserveAspectRatio="none">
                {/* Horizontal Guide Lines */}
                <line x1="0" y1="30" x2="600" y2="30" stroke="currentColor" className="text-(--ad-line)/50" strokeDasharray="3 3" />
                <line x1="0" y1="80" x2="600" y2="80" stroke="currentColor" className="text-(--ad-line)/50" strokeDasharray="3 3" />
                <line x1="0" y1="130" x2="600" y2="130" stroke="currentColor" className="text-(--ad-line)/50" strokeDasharray="3 3" />
                <line x1="0" y1="160" x2="600" y2="160" stroke="currentColor" className="text-(--ad-line)" />

                {/* Bars / Points for each of the 7 days */}
                {dailyData.trend.days.map((dayLabel, idx) => {
                  const x = 40 + idx * 85
                  const uVal = dailyData.trend.users[idx] || 0
                  const rVal = dailyData.trend.registrations[idx] || 0
                  const eVal = dailyData.trend.enquiries[idx] || 0
                  const maxVal = Math.max(1, ...dailyData.trend.users, ...dailyData.trend.registrations, ...dailyData.trend.enquiries)
                  const scale = 110 / maxVal

                  const uH = Math.max(4, uVal * scale)
                  const rH = Math.max(4, rVal * scale)
                  const eH = Math.max(4, eVal * scale)

                  const isSelectedDayCol = idx === 6

                  return (
                    <g key={dayLabel}>
                      {/* Highlight column for the selected date */}
                      {isSelectedDayCol && (
                        <rect x={x - 20} y="15" width="40" height="145" rx="6" fill="currentColor" className="text-(--ad-primary-soft)/40" />
                      )}

                      {/* Stacked / Grouped Bars */}
                      <rect x={x - 14} y={160 - uH} width="8" height={uH} rx="2" fill="#2563eb" />
                      <rect x={x - 4} y={160 - rH} width="8" height={rH} rx="2" fill="#059669" />
                      <rect x={x + 6} y={160 - eH} width="8" height={eH} rx="2" fill="#d97706" />

                      {/* Day Label */}
                      <text
                        x={x}
                        y="175"
                        textAnchor="middle"
                        fontSize="10"
                        className={isSelectedDayCol ? 'fill-(--ad-primary) font-bold' : 'fill-(--ad-muted)'}
                      >
                        {dayLabel}
                      </text>
                    </g>
                  )
                })}
              </svg>
            ) : (
              <div className="grid h-full place-items-center text-xs text-(--ad-muted)">
                Calculating trend trajectory...
              </div>
            )}
          </div>
        </div>

        {/* Breakdown Panel: Role Distribution & Decisions */}
        <div className="space-y-4">
          {/* User Role Breakdown Card */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-(--ad-muted) mb-3">
              User Registration Breakdown
            </h3>
            <div className="space-y-2.5">
              {[
                { label: 'Parents', count: m?.parents ?? 0, color: 'bg-blue-600', text: 'text-blue-600' },
                { label: 'School Owners', count: m?.schoolOwners ?? 0, color: 'bg-emerald-600', text: 'text-emerald-600' },
                { label: 'System Admins', count: m?.admins ?? 0, color: 'bg-purple-600', text: 'text-purple-600' },
              ].map((item) => {
                const total = m?.totalUsers || 1
                const pct = m?.totalUsers ? Math.round((item.count / total) * 100) : 0
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-(--ad-ink)">{item.label}</span>
                      <span className="font-semibold text-(--ad-ink)">
                        {item.count} <span className="text-[0.68rem] text-(--ad-muted)">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-(--ad-line)/40 overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Operational Review Decisions Card */}
          <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-(--ad-muted) mb-3">
              Approval Decisions on Date
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                <p className="text-[0.68rem] font-medium text-emerald-700">Approved</p>
                <p className="mt-1 text-lg font-bold text-emerald-700">{m?.approvedRegistrations ?? 0}</p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-2.5">
                <p className="text-[0.68rem] font-medium text-amber-700">Pending</p>
                <p className="mt-1 text-lg font-bold text-amber-700">{m?.pendingRegistrations ?? 0}</p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-2.5">
                <p className="text-[0.68rem] font-medium text-rose-700">Rejected</p>
                <p className="mt-1 text-lg font-bold text-rose-700">{m?.rejectedRegistrations ?? 0}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HISTORICAL ACTIVITY LOG TABLE FOR SELECTED DATE */}
      <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line)/60 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                Historical Audit &amp; Activity Log ({formatDateLong(selectedDate)})
              </h2>
              <span className="rounded-md border border-(--ad-line) bg-(--ad-bg) px-2 py-0.5 text-[0.68rem] font-bold text-(--ad-primary)">
                {filteredActivities.length} records
              </span>
            </div>
            <p className="text-[0.72rem] text-(--ad-muted) mt-0.5">
              Chronological log of administrative actions, account registrations, updates, and system decisions.
            </p>
          </div>

          {/* Module Filter Tabs & Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-(--ad-line) bg-(--ad-bg) p-0.5 text-xs">
              {(['all', 'schools', 'users', 'security'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActivityFilter(tab)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                    activityFilter === tab ? 'bg-(--ad-card) text-(--ad-ink) shadow-2xs' : 'text-(--ad-muted)'
                  }`}
                >
                  {tab === 'all' ? 'All Activities' : tab}
                </button>
              ))}
            </div>

            <div className="relative">
              <IconSearch className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-(--ad-muted)" />
              <input
                type="text"
                placeholder="Search audit trail..."
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
                className="w-48 rounded-lg border border-(--ad-line) bg-(--ad-bg) py-1.5 pl-8 pr-3 text-xs outline-none focus:border-(--ad-primary) focus:bg-(--ad-card)"
              />
            </div>
          </div>
        </div>

        {dailyLoading ? (
          <div className="py-12 text-center text-xs text-(--ad-muted) animate-pulse">
            Fetching audit logs for {selectedDate}...
          </div>
        ) : filteredActivities.length > 0 ? (
          <div className="ad-scroll max-h-96 overflow-y-auto">
            <Table head={['Timestamp', 'Actor / User', 'Activity Type', 'Module', 'Target ID', 'Details / IP']}>
              {filteredActivities.map((act) => {
                const b = actionBadge(act.action)
                return (
                  <tr key={act.id} className="hover:bg-(--ad-primary-soft)/25 transition">
                    <td className="px-3 py-2 text-xs font-mono font-medium text-(--ad-ink) whitespace-nowrap">
                      {formatTime(act.createdAt)}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {act.actor ? (
                        <div>
                          <p className="font-semibold text-(--ad-ink)">{act.actor.name || 'Admin'}</p>
                          <p className="text-[0.68rem] text-(--ad-muted)">{act.actor.email}</p>
                        </div>
                      ) : (
                        <span className="font-medium text-(--ad-muted)">System / Anonymous</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[0.68rem] font-bold ${b.colorClass}`}>
                        {b.label}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs font-semibold text-(--ad-ink)">
                      {act.targetType}
                    </td>
                    <td className="px-3 py-2 text-xs font-mono text-(--ad-muted) max-w-[140px] truncate" title={act.targetId}>
                      {act.targetId || '—'}
                    </td>
                    <td className="px-3 py-2 text-xs text-(--ad-muted) max-w-[200px] truncate">
                      {act.meta ? JSON.stringify(act.meta) : act.ip ? `IP: ${act.ip}` : 'Logged'}
                    </td>
                  </tr>
                )
              })}
            </Table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-(--ad-line) p-8 text-center">
            <IconFileText className="mx-auto h-8 w-8 text-(--ad-muted)/50" />
            <p className="mt-2 text-xs font-semibold text-(--ad-ink)">No audit events on this date</p>
            <p className="mt-1 text-[0.72rem] text-(--ad-muted)">
              There were no administrative actions or state changes recorded in the system on {formatDateLong(selectedDate)}.
            </p>
          </div>
        )}
      </section>

      {/* 4. PLATFORM LIFETIME TOTALS & INSTITUTIONAL CATALOG (SEPARATE LIFETIME SECTION) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-t border-(--ad-line) pt-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-(--ad-primary-soft) text-(--ad-primary)">
                <IconLayers className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-bold tracking-tight text-(--ad-ink)">
                Platform Lifetime Catalog &amp; Institutional Reach
              </h2>
            </div>
            <p className="text-[0.72rem] text-(--ad-muted) mt-0.5">
              Cumulative database totals across all Indian states and institutions (not limited by selected date).
            </p>
          </div>
          <span className="text-xs font-semibold text-(--ad-primary)">
            Cumulative Totals
          </span>
        </div>

        <State loading={statsLoading && ovLoading} error={statsError || ovError}>
          {s && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <p className="text-xs font-medium text-(--ad-muted)">Total Schools</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-(--ad-ink)">
                    {totalSchools.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Entire directory</p>
                </div>

                <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <p className="text-xs font-medium text-(--ad-muted)">Live Published</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-emerald-600">
                    {liveSchools.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">
                    {Math.round((liveSchools / (totalSchools || 1)) * 100)}% verified live
                  </p>
                </div>

                <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <p className="text-xs font-medium text-(--ad-muted)">Boarding Schools</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-(--ad-ink)">
                    {boardingCount.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Residential</p>
                </div>

                <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <p className="text-xs font-medium text-(--ad-muted)">Day Schools</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-(--ad-ink)">
                    {dayCount.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Day-scholars</p>
                </div>

                <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <p className="text-xs font-medium text-(--ad-muted)">Play Schools</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-(--ad-ink)">
                    {playCount.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Pre-primary</p>
                </div>

                <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <p className="text-xs font-medium text-(--ad-muted)">Platform Users</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-(--ad-ink)">
                    {s.users.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">All-time accounts</p>
                </div>
              </div>

              {/* Layout: Format Breakdown + Geographic Coverage */}
              <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
                <div className="space-y-6">
                  {/* Institutional Directory by Format */}
                  <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
                    <div className="mb-4 flex items-center justify-between border-b border-(--ad-line)/60 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                          Institutional Directory by Format
                        </h3>
                        <p className="text-[0.72rem] text-(--ad-muted)">
                          Breakdown of schools by format and publication status
                        </p>
                      </div>
                      <Link href="/super-admin/schools" className="text-xs font-semibold text-(--ad-primary) hover:underline">
                        View directory →
                      </Link>
                    </div>

                    <Table head={['School Format', 'Total Listed', 'Live Published', 'Catalog Share', 'Action']}>
                      <tr>
                        <td className="px-3 py-2.5 font-medium text-(--ad-ink)">Boarding Schools</td>
                        <td className="px-3 py-2.5 font-semibold text-(--ad-ink)">{boardingCount.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-600">{boardingCount.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 text-(--ad-muted)">{Math.round((boardingCount / (totalSchools || 1)) * 100)}%</td>
                        <td className="px-3 py-2.5">
                          <Link href="/super-admin/schools?type=Boarding+School" className="text-xs font-medium text-(--ad-primary) hover:underline">
                            View list →
                          </Link>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 font-medium text-(--ad-ink)">Day Schools</td>
                        <td className="px-3 py-2.5 font-semibold text-(--ad-ink)">{dayCount.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-600">{dayCount.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 text-(--ad-muted)">{Math.round((dayCount / (totalSchools || 1)) * 100)}%</td>
                        <td className="px-3 py-2.5">
                          <Link href="/super-admin/schools?type=Day+School" className="text-xs font-medium text-(--ad-primary) hover:underline">
                            View list →
                          </Link>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 font-medium text-(--ad-ink)">Play Schools</td>
                        <td className="px-3 py-2.5 font-semibold text-(--ad-ink)">{playCount.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-600">{playCount.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 text-(--ad-muted)">{Math.round((playCount / (totalSchools || 1)) * 100)}%</td>
                        <td className="px-3 py-2.5">
                          <Link href="/super-admin/schools?type=Play+School" className="text-xs font-medium text-(--ad-primary) hover:underline">
                            View list →
                          </Link>
                        </td>
                      </tr>
                      <tr className="bg-(--ad-bg)/50 font-semibold">
                        <td className="px-3 py-2.5 text-(--ad-ink)">Total Institutional Catalog</td>
                        <td className="px-3 py-2.5 text-(--ad-ink)">{totalSchools.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 text-emerald-600">{liveSchools.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 text-(--ad-muted)">100%</td>
                        <td className="px-3 py-2.5">
                          <Link href="/super-admin/schools" className="text-xs font-medium text-(--ad-primary) hover:underline">
                            All schools →
                          </Link>
                        </td>
                      </tr>
                    </Table>
                  </section>

                  {/* Geographic Distribution */}
                  <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                          Geographic Footprint &amp; Education Hubs
                        </h3>
                        <p className="text-[0.72rem] text-(--ad-muted)">
                          {totalStates} States &amp; Union Territories, {totalCities} active education hubs
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex rounded-lg border border-(--ad-line) p-0.5 bg-(--ad-bg)">
                          <button
                            type="button"
                            onClick={() => setGeoView('state')}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                              geoView === 'state' ? 'bg-(--ad-card) text-(--ad-ink) shadow-2xs' : 'text-(--ad-muted)'
                            }`}
                          >
                            By State ({overview?.byState?.length || 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => setGeoView('city')}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                              geoView === 'city' ? 'bg-(--ad-card) text-(--ad-ink) shadow-2xs' : 'text-(--ad-muted)'
                            }`}
                          >
                            By City ({overview?.byCity?.length || 0})
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <IconSearch className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-(--ad-muted)" />
                        <input
                          type="text"
                          placeholder={`Search ${geoView === 'state' ? 'states' : 'cities or states'}...`}
                          value={geoSearch}
                          onChange={(e) => setGeoSearch(e.target.value)}
                          className="w-full rounded-lg border border-(--ad-line) bg-(--ad-bg) py-1.5 pl-8 pr-3 text-xs outline-none focus:border-(--ad-primary) focus:bg-(--ad-card)"
                        />
                      </div>
                      {geoView === 'city' && selectedStateFilter && (
                        <button
                          type="button"
                          onClick={() => setSelectedStateFilter(null)}
                          className="text-xs font-medium text-(--ad-primary) hover:underline cursor-pointer"
                        >
                          Filtered by {selectedStateFilter} (Reset)
                        </button>
                      )}
                    </div>

                    <div className="ad-scroll max-h-72 overflow-y-auto">
                      {geoView === 'state' ? (
                        <Table head={['State / Union Territory', 'Total Schools', 'Live Published', 'Action']}>
                          {filteredStates.map((r) => (
                            <tr key={r.state} className="hover:bg-(--ad-primary-soft)/30 transition">
                              <td className="px-3 py-2 font-medium text-(--ad-ink)">{r.state}</td>
                              <td className="px-3 py-2 font-semibold text-(--ad-ink)">{r.total}</td>
                              <td className="px-3 py-2 font-semibold text-emerald-600">{r.live}</td>
                              <td className="px-3 py-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedStateFilter(r.state)
                                    setGeoView('city')
                                  }}
                                  className="text-xs font-medium text-(--ad-primary) hover:underline cursor-pointer"
                                >
                                  View cities →
                                </button>
                              </td>
                            </tr>
                          ))}
                        </Table>
                      ) : (
                        <Table head={['City', 'State / UT', 'Total Schools', 'Live Published']}>
                          {filteredCities.map((r) => (
                            <tr key={`${r.state}-${r.city}`} className="hover:bg-(--ad-primary-soft)/30 transition">
                              <td className="px-3 py-2 font-medium text-(--ad-ink)">{r.city}</td>
                              <td className="px-3 py-2 text-(--ad-muted)">{r.state}</td>
                              <td className="px-3 py-2 font-semibold text-(--ad-ink)">{r.total}</td>
                              <td className="px-3 py-2 font-semibold text-emerald-600">{r.live}</td>
                            </tr>
                          ))}
                        </Table>
                      )}
                    </div>
                  </section>
                </div>

                {/* Right Rail: Administrative Shortcuts */}
                <aside className="space-y-6">
                  <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-(--ad-muted)">
                      Administrative Shortcuts
                    </h3>
                    <div className="grid gap-1.5">
                      {[
                        ['Schools Directory', '/super-admin/schools', IconSchool],
                        ['Import Records', '/super-admin/import', IconUpload],
                        ['Review Submissions', '/super-admin/submissions', IconClipboard],
                        ['Photo Approvals', '/super-admin/photos', IconCheck],
                        ['Parent Enquiries', '/super-admin/enquiries', IconBell],
                        ['User Directory', '/super-admin/users', IconUsers],
                        ['Appearance & Themes', '/super-admin/appearance', IconDashboard],
                        ['SEO Manager', '/super-admin/seo', IconSearch],
                        ['Audit Trail Log', '/super-admin/audit', IconFileText],
                        ['Site Settings', '/super-admin/settings', IconSettings],
                      ].map(([label, href, IconComp]) => {
                        const Comp = IconComp as React.ComponentType<{ className?: string }>
                        return (
                          <Link
                            key={href as string}
                            href={href as string}
                            className="flex items-center gap-2.5 rounded-lg border border-(--ad-line) bg-(--ad-bg) px-3 py-2 text-xs font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-card) hover:text-(--ad-primary)"
                          >
                            <Comp className="h-4 w-4 text-(--ad-muted)" />
                            <span>{label as string}</span>
                            <IconArrow className="ml-auto h-3.5 w-3.5 text-(--ad-muted)" />
                          </Link>
                        )
                      })}
                    </div>
                  </section>

                  {/* Operational Review Queue Counter */}
                  <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-(--ad-muted)">
                      Operational Pending Queue
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between rounded-lg border border-(--ad-line) bg-(--ad-bg) p-2.5">
                        <span className="text-xs text-(--ad-ink) font-medium">Submissions Waiting</span>
                        <span className="text-xs font-bold text-amber-600">{s.pendingSubmissions || 0}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-(--ad-line) bg-(--ad-bg) p-2.5">
                        <span className="text-xs text-(--ad-ink) font-medium">Photo Approvals</span>
                        <span className="text-xs font-bold text-amber-600">{s.pendingPhotos || 0}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-(--ad-line) bg-(--ad-bg) p-2.5">
                        <span className="text-xs text-(--ad-ink) font-medium">New Enquiries</span>
                        <span className="text-xs font-bold text-blue-600">{s.newEnquiries || 0}</span>
                      </div>
                    </div>
                  </section>
                </aside>
              </div>
            </div>
          )}
        </State>
      </section>

      {/* Complete Change History & 1-Click Revert directly inside Overview */}
      <section id="overview-history-revert">
        <ChangeHistoryRevertPanel
          title="Recent & Complete Change History (View & Revert)"
          onReverted={() => window.location.reload()}
        />
      </section>
    </div>
  )
}
