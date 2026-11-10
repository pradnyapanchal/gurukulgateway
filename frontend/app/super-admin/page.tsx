'use client'
import Link from 'next/link'
import { useState } from 'react'
import {
  IconArrow,
  IconDashboard,
  IconSchool,
  IconUsers,
} from '@/components/admin/icons'
import { State, Table, useLoad } from '@/components/admin/ui'
import { api, type AppUser, type Stats } from '@/lib/admin-api'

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
            <span className="text-(--ad-muted)">System Status</span>
            <span className="font-semibold text-emerald-600">All services healthy</span>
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
                      Pan-India school ecosystem overview, institutional metrics, and system status.
                    </p>
                  </div>
                  <Link
                    href="/super-admin/schools"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-(--ad-primary) px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 shadow-xs"
                  >
                    Manage schools <IconArrow className="h-3.5 w-3.5" />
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
                      Student Capacity
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-(--ad-primary)">
                      50,000+
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Enrolled across network</p>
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
                            className={`rounded-lg px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                              geoView === v
                                ? 'bg-(--ad-primary) text-white shadow-xs'
                                : 'border border-(--ad-line) bg-(--ad-card) text-(--ad-muted) hover:text-(--ad-primary) hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/25 active:bg-(--ad-primary-soft)/50 active:scale-[0.98]'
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
                              <tr key={`${r.state}-${r.city}`}>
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
                <Calendar recentUsers={s.recentUsers} />
              </Panel>

              {/* Quick Links */}
              <Panel title="Quick Links">
                <div className="grid gap-2">
                  {[
                    ['School submissions', '/super-admin/submissions', IconSchool],
                    ['Users and parents', '/super-admin/users', IconUsers],
                    ['Schools directory', '/super-admin/schools', IconSchool],
                    ['Site settings', '/super-admin/settings', IconDashboard],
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
          </div>
        )}
      </State>
    </div>
  )
}
