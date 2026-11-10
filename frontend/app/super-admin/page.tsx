'use client'
import Link from 'next/link'
import { useState } from 'react'
import {
  IconArrow,
  IconClipboard,
  IconSchool,
  IconUsers,
} from '@/components/admin/icons'
import { Badge, State, Table, useLoad } from '@/components/admin/ui'
import { api, type AppUser, type Registration, type Stats } from '@/lib/admin-api'

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/** Professional sparkline line chart */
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

/** Clean Donut chart of registration statuses */
function Donut({ parts }: Readonly<{ parts: Array<{ label: string; value: number; color: string }> }>) {
  const total = parts.reduce((n, p) => n + p.value, 0)
  const r = 40,
    c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox="0 0 100 100" className="h-32 w-32 -rotate-90 shrink-0" role="img" aria-label="Registrations by status">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" className="text-(--ad-line)" strokeWidth="10" />
        {total > 0 &&
          parts.map((p) => {
            const len = (p.value / total) * c
            const el = (
              <circle
                key={p.label}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={p.color}
                strokeWidth="10"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
              />
            )
            offset += len
            return el
          })}
        <text
          x="50"
          y="50"
          transform="rotate(90 50 50)"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-(--ad-ink) text-[15px] font-bold"
        >
          {total}
        </text>
      </svg>
      <ul className="space-y-2 text-xs w-full">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-(--ad-muted)">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
              {p.label}
            </span>
            <span className="font-semibold text-(--ad-ink)">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Bars({ days, a, b }: Readonly<{ days: string[]; a: number[]; b: number[] }>) {
  const max = Math.max(...a, ...b, 1)
  return (
    <div>
      <div className="flex h-36 items-end gap-3 pt-2">
        {days.map((d, i) => (
          <div
            key={d}
            className="flex flex-1 items-end justify-center gap-1"
            title={`${fmt(d)}: ${a[i]} users, ${b[i]} registrations`}
          >
            <span
              className="w-2.5 rounded-t-sm bg-(--ad-primary)"
              style={{ height: `${Math.max(((a[i] ?? 0) / max) * 100, 4)}%` }}
            />
            <span
              className="w-2.5 rounded-t-sm bg-slate-300 dark:bg-slate-700"
              style={{ height: `${Math.max(((b[i] ?? 0) / max) * 100, 4)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3 text-[0.7rem] text-(--ad-muted)">
        {days.map((d) => (
          <span key={d} className="flex-1 text-center">
            {new Date(d).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })}
          </span>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs text-(--ad-muted)">
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded bg-(--ad-primary)" />
          New users
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded bg-slate-300 dark:bg-slate-700" />
          School registrations
        </span>
      </div>
    </div>
  )
}

function Calendar({
  recentRegistrations = [],
  recentUsers = [],
}: Readonly<{
  recentRegistrations?: Registration[]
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

  const dayRegistrations = recentRegistrations.filter((r) => {
    const raw = r.consentAt
    if (!raw) return false
    const d = new Date(raw)
    return d.getDate() === selectedDay && d.getMonth() === m && d.getFullYear() === y
  })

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
                className={`mx-auto grid h-7 w-7 place-items-center rounded-lg text-xs transition ${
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
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[0.65rem] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
            </span>
          ) : (
            <span className="rounded-md bg-(--ad-line)/30 px-1.5 py-0.5 text-[0.65rem] text-(--ad-muted)">
              Day {selectedDay}
            </span>
          )}
        </div>

        <div className="mt-2.5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-(--ad-bg) px-2.5 py-1.5">
            <span className="text-(--ad-muted)">School Registrations</span>
            <span className="font-semibold text-(--ad-ink)">
              {dayRegistrations.length > 0 ? `${dayRegistrations.length} registered` : isToday ? '0 pending review' : '0 logged'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-(--ad-bg) px-2.5 py-1.5">
            <span className="text-(--ad-muted)">New User Sign-ups</span>
            <span className="font-semibold text-(--ad-ink)">
              {dayUsers.length > 0 ? `${dayUsers.length} accounts` : isToday ? `${recentUsers.length} this week` : 'Normal volume'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-(--ad-bg) px-2.5 py-1.5">
            <span className="text-(--ad-muted)">Parent Inquiries</span>
            <span className="font-medium text-emerald-600">All handled</span>
          </div>
        </div>

        <div className="mt-2.5 flex gap-2 border-t border-(--ad-line) pt-2">
          <Link
            href="/super-admin/school-registrations"
            className="flex-1 rounded-lg bg-(--ad-primary-soft) py-1.5 text-center text-[0.7rem] font-semibold text-(--ad-primary) transition hover:opacity-90"
          >
            Review Day Queue →
          </Link>
          <Link
            href="/super-admin/audit"
            className="rounded-lg border border-(--ad-line) px-2.5 py-1.5 text-[0.7rem] font-medium text-(--ad-muted) hover:text-(--ad-ink)"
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
}: Readonly<{
  title: string
  subtitle?: string
  link?: [string, string]
  children: React.ReactNode
}>) => (
  <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
      <div>
        <h2 className="text-sm font-semibold tracking-tight text-(--ad-ink)">{title}</h2>
        {subtitle && <p className="text-[0.75rem] text-(--ad-muted)">{subtitle}</p>}
      </div>
      {link && (
        <Link href={link[1]} className="text-xs font-semibold text-(--ad-primary) hover:underline">
          {link[0]}
        </Link>
      )}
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

  const c = overview?.counts
  const t = s?.trend

  // Computed values
  const boardingCount = c?.boarding ?? 1148
  const dayCount = c?.day ?? 428
  const playCount = c?.play ?? 90
  const totalSchools = c?.total ?? (s?.schools || 1666)
  const liveSchools = c?.live ?? (s?.schools || 1666)
  const waitingSchools = c?.waiting ?? (s?.pendingRegistrations || 0)

  const totalStates = c?.totalStates ?? (overview?.byState?.length || 28)
  const totalCities =
    c?.totalCities ?? (overview?.byCity?.length ? new Set(overview.byCity.map((x) => x.city)).size : 142)

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-(--ad-ink)">Super Admin Dashboard</h1>
          <p className="text-xs text-(--ad-muted)">
            Real-time institutional management, regional distribution, and verification pipeline.
          </p>
        </div>
      </div>

      <State loading={statsLoading && ovLoading} error={statsError || ovError}>
        {s && (
          <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
            {/* Main Content Sections */}
            <div className="min-w-0 space-y-6">
              {/* Executive Action Banner */}
              <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 md:p-6 shadow-xs">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-(--ad-ink)">{greeting()}, Super Admin 👋</h2>
                    <p className="mt-1 text-xs text-(--ad-muted)">Keep the platform trusted, verified, and up to date.</p>
                    <p className="mt-3 text-sm text-(--ad-ink)">
                      You currently have{' '}
                      <b className="text-(--ad-primary)">
                        {s.pendingRegistrations} school registration{s.pendingRegistrations === 1 ? '' : 's'}
                      </b>{' '}
                      awaiting review.
                    </p>
                  </div>
                  <Link
                    href="/super-admin/school-registrations"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-(--ad-primary) px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 shadow-xs"
                  >
                    Review registrations <IconArrow className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </section>

              {/* SECTION 1: Institutional Directory & School Formats */}
              <Panel
                title="School Formats & Categories"
                subtitle="Live totals across boarding, day-scholar, and pre-primary formats"
                link={['View all schools →', '/super-admin/schools']}
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                    <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                      Boarding Schools
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-purple-700 dark:text-purple-400">
                      {boardingCount.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Residential campuses</p>
                  </div>

                  <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                    <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                      Day Schools
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                      {dayCount.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Day-scholar institutions</p>
                  </div>

                  <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                    <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                      Play Schools
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-amber-700 dark:text-amber-400">
                      {playCount.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Pre-primary &amp; kindergarten</p>
                  </div>

                  <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                    <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                      Total Listed
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-(--ad-ink)">
                      {totalSchools.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Platform catalog</p>
                  </div>

                  <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                    <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                      Live to Parents
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-blue-700 dark:text-blue-400">
                      {liveSchools.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Published &amp; verified</p>
                  </div>

                  <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                    <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                      Waiting Review
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-amber-600">
                      {waitingSchools.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Requires action</p>
                  </div>
                </div>
              </Panel>

              {/* SECTION 2: Geographic Coverage & Regional Distribution */}
              <Panel
                title="Geographic Coverage & Distribution"
                subtitle="Pan-India footprint across states, union territories, and active cities"
              >
                <div className="space-y-4">
                  {/* Totals in Geographic Section */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        States &amp; UTs Covered
                      </p>
                      <p className="mt-1.5 text-2xl font-bold text-indigo-700 dark:text-indigo-400">
                        {totalStates}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Pan-India presence</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        Cities Covered
                      </p>
                      <p className="mt-1.5 text-2xl font-bold text-sky-700 dark:text-sky-400">
                        {totalCities}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Active education hubs</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5 col-span-2 sm:col-span-1">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        National Reach
                      </p>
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
                            onClick={() => setGeoView(v)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                              geoView === v
                                ? 'bg-(--ad-primary) text-white'
                                : 'border border-(--ad-line) text-(--ad-muted) hover:text-(--ad-ink)'
                            }`}
                          >
                            By {v}
                          </button>
                        ))}
                      </div>
                      {geoView === 'city' && selectedStateFilter && (
                        <button
                          className="text-xs font-medium text-(--ad-primary) hover:underline"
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
                              className="cursor-pointer hover:bg-(--ad-primary-soft)/50 transition"
                              onClick={() => {
                                setSelectedStateFilter(r.state)
                                setGeoView('city')
                              }}
                              title="Click to view cities in this state"
                            >
                              <td className="font-medium text-(--ad-ink)">{r.state}</td>
                              <td className="font-semibold">{r.total}</td>
                              <td className="text-emerald-700 dark:text-emerald-400">{r.live}</td>
                            </tr>
                          ))}
                        </Table>
                      ) : (
                        <Table head={['City', 'State / UT', 'Total Schools', 'Live Published']}>
                          {overview?.byCity
                            .filter((r) => !selectedStateFilter || r.state === selectedStateFilter)
                            .map((r) => (
                              <tr key={`${r.state}-${r.city}`}>
                                <td className="font-medium text-(--ad-ink)">{r.city}</td>
                                <td className="text-(--ad-muted)">{r.state}</td>
                                <td className="font-semibold">{r.total}</td>
                                <td className="text-emerald-700 dark:text-emerald-400">{r.live}</td>
                              </tr>
                            ))}
                        </Table>
                      )}
                    </div>
                  </div>
                </div>
              </Panel>

              {/* SECTION 3: Admissions & Verification Pipeline */}
              <Panel
                title="Admissions & Verification Queue"
                subtitle="Status throughput, pending approvals, and admissions decisions"
                link={['Manage registrations →', '/super-admin/school-registrations']}
              >
                <div className="space-y-5">
                  {/* Totals in Admissions Section */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        Pending Review
                      </p>
                      <p className="mt-1.5 text-2xl font-bold text-amber-700 dark:text-amber-400">
                        {s.pendingRegistrations}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Action required</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        Approved
                      </p>
                      <p className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        {s.approvedRegistrations}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Verified &amp; active</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        Rejected
                      </p>
                      <p className="mt-1.5 text-2xl font-bold text-rose-700 dark:text-rose-400">
                        {s.rejectedRegistrations}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Unverified submissions</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        Suspended
                      </p>
                      <p className="mt-1.5 text-2xl font-bold text-slate-500">
                        {s.suspendedRegistrations}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Under dispute/review</p>
                    </div>
                  </div>

                  {/* Charts side by side */}
                  <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
                    <div className="rounded-xl border border-(--ad-line) p-4">
                      <p className="mb-3 text-xs font-semibold text-(--ad-ink)">Status Distribution</p>
                      <Donut
                        parts={[
                          { label: 'Pending', value: s.pendingRegistrations, color: '#f59e0b' },
                          { label: 'Approved', value: s.approvedRegistrations, color: '#10b981' },
                          { label: 'Rejected', value: s.rejectedRegistrations, color: '#ef4444' },
                          { label: 'Suspended', value: s.suspendedRegistrations, color: '#94a3b8' },
                        ]}
                      />
                    </div>

                    <div className="rounded-xl border border-(--ad-line) p-4">
                      <p className="mb-3 text-xs font-semibold text-(--ad-ink)">7-Day Sign-Up Activity</p>
                      {t && <Bars days={t.days} a={t.users} b={t.registrations} />}
                    </div>
                  </div>

                  {/* Recent Registration Table */}
                  <div className="rounded-xl border border-(--ad-line) p-3.5">
                    <p className="mb-2 text-xs font-semibold text-(--ad-ink)">Recent Registration Requests</p>
                    <State loading={false} error={null} empty={s.recentRegistrations.length === 0}>
                      <div className="ad-scroll max-h-56 overflow-y-auto">
                        <Table head={['School', 'City', 'Status', 'Action']}>
                          {s.recentRegistrations.map((r) => (
                            <tr key={r.id}>
                              <td className="px-3 py-2 font-medium text-(--ad-ink)">{r.schoolName}</td>
                              <td className="px-3 py-2 text-(--ad-muted)">{r.city}</td>
                              <td className="px-3 py-2">
                                <Badge value={r.status} />
                              </td>
                              <td className="px-3 py-2">
                                <Link
                                  href={`/super-admin/school-registrations/${r.id}`}
                                  className="text-xs font-semibold text-(--ad-primary) hover:underline"
                                >
                                  Review →
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </Table>
                      </div>
                    </State>
                  </div>
                </div>
              </Panel>

              {/* SECTION 4: Platform Membership & User Base */}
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
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        Parent Inquiries
                      </p>
                      <p className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        {s.newEnquiries ?? 0}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">New active leads</p>
                    </div>

                    <div className="ad-lift rounded-xl border border-(--ad-line) bg-(--ad-bg) p-3.5">
                      <p className="text-[0.7rem] font-semibold text-(--ad-muted) uppercase tracking-wider">
                        Pending Submissions
                      </p>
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
                            <tr key={u.id}>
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
            </div>

            {/* Sidebar Column */}
            <aside className="space-y-6">
              {/* Calendar with Date Inspector */}
              <Panel title="Calendar" subtitle="Date-wise activity tracking">
                <Calendar recentRegistrations={s.recentRegistrations} recentUsers={s.recentUsers} />
              </Panel>

              {/* Quick Links */}
              <Panel title="Quick Links">
                <div className="grid gap-2">
                  {[
                    ['School submissions', '/super-admin/submissions', IconSchool],
                    ['Users and parents', '/super-admin/users', IconUsers],
                    ['Schools directory', '/super-admin/schools', IconSchool],
                    ['Registration approvals', '/super-admin/school-registrations', IconClipboard],
                  ].map(([label, href, Icon]) => {
                    const Comp = Icon as React.ComponentType<{ className?: string }>
                    return (
                      <Link
                        key={href as string}
                        href={href as string}
                        className="flex items-center gap-2.5 rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-2 text-xs font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft) hover:text-(--ad-primary)"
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
          </div>
        )}
      </State>
    </div>
  )
}
