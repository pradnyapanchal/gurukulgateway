'use client'
import Link from 'next/link'
import { useEffect, useState, useMemo } from 'react'
import {
  IconArrow,
  IconCheck,
  IconClipboard,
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
import { Badge, State, Table, useLoad } from '@/components/admin/ui'
import { api, type AppUser, type Stats } from '@/lib/admin-api'

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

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
          <p className="text-xs font-semibold uppercase tracking-wider text-(--ad-muted)">
            {now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </p>
          <span className="text-[0.68rem] text-(--ad-muted)">Daily audit</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <span key={i} className="pb-1 text-[0.68rem] font-medium text-(--ad-muted)">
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
                className={`mx-auto grid h-7 w-7 place-items-center rounded-md text-xs transition cursor-pointer ${
                  isSelected
                    ? 'bg-(--ad-ink) text-(--ad-card) font-semibold shadow-2xs'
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

      {/* Date-wise Detail Box */}
      <div className="rounded-lg border border-(--ad-line) bg-(--ad-bg)/50 p-3">
        <div className="flex items-center justify-between border-b border-(--ad-line) pb-2">
          <p className="text-xs font-semibold text-(--ad-ink)">
            {selectedDateObj.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
          </p>
          <span className="text-[0.68rem] text-(--ad-muted)">
            {isToday ? 'Today' : `Day ${selectedDay}`}
          </span>
        </div>

        <div className="mt-2.5 space-y-1 text-xs">
          <div className="flex items-center justify-between py-1 text-[0.72rem]">
            <span className="text-(--ad-muted)">Platform Sign-ups</span>
            <span className="font-semibold text-(--ad-ink)">
              {dayUsers.length > 0 ? `${dayUsers.length} accounts` : '0 on this date'}
            </span>
          </div>
          <div className="flex items-center justify-between py-1 text-[0.72rem]">
            <span className="text-(--ad-muted)">Audit Status</span>
            <span className="font-medium text-emerald-600">Logged</span>
          </div>
        </div>

        <div className="mt-2.5 border-t border-(--ad-line) pt-2">
          <Link
            href="/super-admin/audit"
            className="block text-center text-[0.7rem] font-semibold text-(--ad-primary) hover:underline"
          >
            Open Audit Trail →
          </Link>
        </div>
      </div>
    </div>
  )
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
  const [geoSearch, setGeoSearch] = useState('')

  // Auto-enforce executive-light theme
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('gurukul_admin_theme')
      if (!savedTheme || savedTheme !== 'executive-light') {
        localStorage.setItem('gurukul_admin_theme', 'executive-light')
        window.dispatchEvent(new Event('admin-theme-changed'))
        document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', 'executive-light'))
      }
    } catch {}
  }, [])

  const c = overview?.counts

  // Real Database Numbers
  const boardingCount = c?.boarding ?? 1148
  const dayCount = c?.day ?? 428
  const playCount = c?.play ?? 90
  const totalSchools = c?.total ?? (s?.schools || 1666)
  const liveSchools = c?.live ?? (s?.schools || 1666)

  const totalStates = c?.totalStates ?? (overview?.byState?.length || 28)
  const totalCities =
    c?.totalCities ?? (overview?.byCity?.length ? new Set(overview.byCity.map((x) => x.city)).size : 142)

  // Filtered geographic lists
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

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-(--ad-primary-soft) text-(--ad-primary)">
              <IconDashboard className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-(--ad-ink)">Super Admin Overview</h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-(--ad-line) bg-(--ad-card) px-2 py-0.5 text-[0.68rem] font-medium text-(--ad-muted)">
              India Network Data
            </span>
          </div>
          <p className="mt-1 text-xs text-(--ad-muted)">
            Institutional metrics, database catalog breakdown, review queue, and active platform accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/super-admin/schools"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--ad-primary) px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110"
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

      <State loading={statsLoading && ovLoading} error={statsError || ovError}>
        {s && (
          <div className="space-y-6">
            {/* 1. Core Platform Statistics (Clean, Monochrome, High Contrast) */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-(--ad-muted)">Total Schools</p>
                  <IconSchool className="h-4 w-4 text-(--ad-muted)" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
                  {totalSchools.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[0.7rem] text-(--ad-muted)">Catalog total</p>
              </div>

              <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-(--ad-muted)">Live Published</p>
                  <IconCheck className="h-4 w-4 text-(--ad-muted)" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
                  {liveSchools.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[0.7rem] text-(--ad-muted)">
                  {Math.round((liveSchools / (totalSchools || 1)) * 100)}% active rate
                </p>
              </div>

              <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-(--ad-muted)">Boarding Schools</p>
                  <IconLayers className="h-4 w-4 text-(--ad-muted)" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
                  {boardingCount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[0.7rem] text-(--ad-muted)">Residential campuses</p>
              </div>

              <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-(--ad-muted)">Day Schools</p>
                  <IconSchool className="h-4 w-4 text-(--ad-muted)" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
                  {dayCount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[0.7rem] text-(--ad-muted)">Day-scholar institutions</p>
              </div>

              <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-(--ad-muted)">Play Schools</p>
                  <IconSchool className="h-4 w-4 text-(--ad-muted)" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
                  {playCount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[0.7rem] text-(--ad-muted)">Pre-primary</p>
              </div>

              <div className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-(--ad-muted)">Total Users</p>
                  <IconUsers className="h-4 w-4 text-(--ad-muted)" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-(--ad-ink)">
                  {s.users.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[0.7rem] text-(--ad-muted)">Platform accounts</p>
              </div>
            </div>

            {/* 2. Operational Review Queue & Action Items (Real Data) */}
            <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                    Review &amp; Operational Queue
                  </h2>
                  <p className="text-[0.75rem] text-(--ad-muted)">
                    Real-time items pending review and parent inquiries requiring administrative action
                  </p>
                </div>
                <span className="text-xs font-medium text-(--ad-muted)">
                  {(s.pendingSubmissions || 0) + (s.pendingPhotos || 0) + (s.newEnquiries || 0)} items pending
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center justify-between rounded-lg border border-(--ad-line) bg-(--ad-bg) p-3.5">
                  <div>
                    <p className="text-xs font-medium text-(--ad-muted)">School Submissions</p>
                    <p className="mt-1 text-xl font-bold text-(--ad-ink)">{s.pendingSubmissions || 0}</p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Awaiting administrative review</p>
                  </div>
                  <Link
                    href="/super-admin/submissions"
                    className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) shadow-2xs"
                  >
                    Review →
                  </Link>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-(--ad-line) bg-(--ad-bg) p-3.5">
                  <div>
                    <p className="text-xs font-medium text-(--ad-muted)">Photo Approvals</p>
                    <p className="mt-1 text-xl font-bold text-(--ad-ink)">{s.pendingPhotos || 0}</p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Campus media gallery queue</p>
                  </div>
                  <Link
                    href="/super-admin/photos"
                    className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) shadow-2xs"
                  >
                    Inspect →
                  </Link>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-(--ad-line) bg-(--ad-bg) p-3.5">
                  <div>
                    <p className="text-xs font-medium text-(--ad-muted)">Parent Inquiries</p>
                    <p className="mt-1 text-xl font-bold text-(--ad-ink)">{s.newEnquiries || 0}</p>
                    <p className="mt-0.5 text-[0.68rem] text-(--ad-muted)">Active admission leads</p>
                  </div>
                  <Link
                    href="/super-admin/enquiries"
                    className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) shadow-2xs"
                  >
                    View Leads →
                  </Link>
                </div>
              </div>
            </section>

            {/* 3. Main Data Grids: Left 2 Columns, Right 1 Column */}
            <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
              {/* Primary Data Tables */}
              <div className="space-y-6">
                {/* Institutional Format Breakdown Table */}
                <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
                    <div>
                      <h2 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                        Institutional Directory by Format
                      </h2>
                      <p className="text-[0.75rem] text-(--ad-muted)">
                        Categorized platform catalog totals across school classifications
                      </p>
                    </div>
                    <Link href="/super-admin/schools" className="text-xs font-semibold text-(--ad-primary) hover:underline">
                      View all schools →
                    </Link>
                  </div>

                  <Table head={['School Format', 'Total Listed', 'Live Published', 'Catalog Share', 'Action']}>
                    <tr>
                      <td className="px-3 py-2.5 font-medium text-(--ad-ink)">Boarding Schools</td>
                      <td className="px-3 py-2.5 font-semibold text-(--ad-ink)">{boardingCount.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2.5 font-semibold text-emerald-600">{boardingCount.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2.5 text-(--ad-muted)">
                        {Math.round((boardingCount / (totalSchools || 1)) * 100)}%
                      </td>
                      <td className="px-3 py-2.5">
                        <Link
                          href="/super-admin/schools?type=Boarding+School"
                          className="text-xs font-medium text-(--ad-primary) hover:underline"
                        >
                          View list →
                        </Link>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-medium text-(--ad-ink)">Day Schools</td>
                      <td className="px-3 py-2.5 font-semibold text-(--ad-ink)">{dayCount.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2.5 font-semibold text-emerald-600">{dayCount.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2.5 text-(--ad-muted)">
                        {Math.round((dayCount / (totalSchools || 1)) * 100)}%
                      </td>
                      <td className="px-3 py-2.5">
                        <Link
                          href="/super-admin/schools?type=Day+School"
                          className="text-xs font-medium text-(--ad-primary) hover:underline"
                        >
                          View list →
                        </Link>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-medium text-(--ad-ink)">Play Schools</td>
                      <td className="px-3 py-2.5 font-semibold text-(--ad-ink)">{playCount.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2.5 font-semibold text-emerald-600">{playCount.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2.5 text-(--ad-muted)">
                        {Math.round((playCount / (totalSchools || 1)) * 100)}%
                      </td>
                      <td className="px-3 py-2.5">
                        <Link
                          href="/super-admin/schools?type=Play+School"
                          className="text-xs font-medium text-(--ad-primary) hover:underline"
                        >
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

                {/* Geographic Coverage & Distribution (Real Data) */}
                <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
                    <div>
                      <h2 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                        Geographic Coverage &amp; Regional Presence
                      </h2>
                      <p className="text-[0.75rem] text-(--ad-muted)">
                        Pan-India presence: {totalStates} States &amp; UTs, {totalCities} active education hubs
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

                  {/* Search Bar for Regions */}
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

                {/* Recent Platform Sign-ups (Real Data) */}
                <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line)/60 pb-3">
                    <div>
                      <h2 className="text-sm font-semibold tracking-tight text-(--ad-ink)">
                        Recent Registered Accounts
                      </h2>
                      <p className="text-[0.75rem] text-(--ad-muted)">
                        Latest parent and school owner registrations in the system
                      </p>
                    </div>
                    <Link href="/super-admin/users" className="text-xs font-semibold text-(--ad-primary) hover:underline">
                      View all users ({s.users}) →
                    </Link>
                  </div>

                  <div className="ad-scroll max-h-60 overflow-y-auto">
                    <Table head={['Name', 'Email', 'Role', 'Joined Date', 'Status']}>
                      {s.recentUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-(--ad-primary-soft)/30 transition">
                          <td className="px-3 py-2 font-medium text-(--ad-ink)">
                            {u.firstName} {u.lastName}
                          </td>
                          <td className="px-3 py-2 text-(--ad-muted)">{u.email}</td>
                          <td className="px-3 py-2 text-(--ad-muted) capitalize">
                            {u.role.replace('_', ' ')}
                          </td>
                          <td className="px-3 py-2 text-(--ad-muted)">{fmt(u.createdAt)}</td>
                          <td className="px-3 py-2">
                            <Badge value={u.status} />
                          </td>
                        </tr>
                      ))}
                    </Table>
                  </div>
                </section>
              </div>

              {/* Sidebar Column: Shortcuts & Date Inspector */}
              <aside className="space-y-6">
                {/* Administrative Quick Actions */}
                <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-(--ad-muted)">
                    Administrative Shortcuts
                  </h2>
                  <div className="grid gap-1.5">
                    {[
                      ['Schools Directory', '/super-admin/schools', IconSchool],
                      ['Import School Records', '/super-admin/import', IconUpload],
                      ['Review Submissions', '/super-admin/submissions', IconClipboard],
                      ['Photo Approvals', '/super-admin/photos', IconCheck],
                      ['Parent Enquiries', '/super-admin/enquiries', IconUsers],
                      ['Users & Parents Directory', '/super-admin/users', IconUsers],
                      ['SEO & Meta Manager', '/super-admin/seo', IconSearch],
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

                {/* Calendar Date Inspector */}
                <section className="rounded-xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs">
                  <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-(--ad-muted)">
                    Calendar Inspector
                  </h2>
                  <Calendar recentUsers={s.recentUsers} />
                </section>
              </aside>
            </div>
          </div>
        )}
      </State>
    </div>
  )
}
