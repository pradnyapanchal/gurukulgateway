'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { parentApi, type ImportantDateItem, type ImportantDatesResponse } from '@/lib/parent-api'

interface ImportantDatesExplorerProps {
  compact?: boolean
  maxItems?: number
  title?: string
}

const CATEGORY_COLORS: Record<string, string> = {
  application_deadline: 'bg-rose-50 text-rose-700 border-rose-200',
  admissions_open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  entrance_exam: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  age_cutoff: 'bg-amber-50 text-amber-800 border-amber-200',
  campus_visit: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  offer_deadline: 'bg-purple-50 text-purple-700 border-purple-200',
}

export default function ImportantDatesExplorer({
  compact = false,
  maxItems,
  title = 'Important School Dates & Admission Deadlines',
}: Readonly<ImportantDatesExplorerProps>) {
  const [payload, setPayload] = useState<ImportantDatesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState<string>('all')
  const [schoolFilter, setSchoolFilter] = useState<string>('all')
  const [boardFilter, setBoardFilter] = useState<string>('all')
  const [cityFilter, setCityFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [savedOnly, setSavedOnly] = useState<boolean>(false)
  const [search, setSearch] = useState<string>('')
  const [reminders, setReminders] = useState<Record<string, boolean>>({})

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('gg_date_reminders_v1') || '{}')
      if (saved && typeof saved === 'object') setReminders(saved)
    } catch {}
    parentApi
      .getImportantDates()
      .then((res) => setPayload(res.data))
      .catch(() => setPayload(null))
      .finally(() => setLoading(false))
  }, [])

  const toggleReminder = (id: string) => {
    setReminders((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      try {
        localStorage.setItem('gg_date_reminders_v1', JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const allDates = payload?.dates || []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allDates.filter((d) => {
      if (category !== 'all' && d.category !== category) return false
      if (schoolFilter !== 'all' && String(d.schoolId || d.schoolName) !== schoolFilter) return false
      if (boardFilter !== 'all' && !(d.boards || [d.board]).some((b) => b.toLowerCase() === boardFilter.toLowerCase())) {
        return false
      }
      if (cityFilter !== 'all' && (d.city || '').toLowerCase() !== cityFilter.toLowerCase()) return false
      if (statusFilter !== 'all' && d.status !== statusFilter) return false
      if (savedOnly && !d.isSaved) return false
      if (q) {
        const hay = `${d.schoolName} ${d.city} ${d.state} ${d.board} ${d.title} ${d.categoryLabel} ${d.dateLabel} ${d.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [allDates, category, schoolFilter, boardFilter, cityFilter, statusFilter, savedOnly, search])

  const shown: ImportantDateItem[] = maxItems ? filtered.slice(0, maxItems) : filtered

  const categories = payload?.categories || []
  const schools = payload?.schools || []
  const boards = payload?.boards || []
  const cities = payload?.cities || []

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className={compact ? 'text-base font-black text-slate-900' : 'text-xl sm:text-2xl font-black text-slate-900'}>
            {title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live database dates &amp; deadlines from all schools, segregated by event type with instant school filters.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-bold text-blue-700">
            {filtered.length} Date{filtered.length === 1 ? '' : 's'}
          </span>
          {compact && (
            <Link
              href="/account/calendar"
              className="rounded-xl bg-[#0e1f4d] hover:bg-blue-900 px-3.5 py-1.5 text-xs font-bold text-white transition"
            >
              Full Calendar →
            </Link>
          )}
        </div>
      </div>

      {/* Category Segregation Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
            category === 'all'
              ? 'bg-[#0e1f4d] text-white border-[#0e1f4d]'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          All Dates ({allDates.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setCategory(cat.key)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
              category === cat.key
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat.label} ({cat.count})
          </button>
        ))}
      </div>

      {/* Multi-Filter Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search school, date, exam..."
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-600"
        />
        <select
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-600"
        >
          <option value="all">All Schools ({schools.length})</option>
          {schools.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name} ({s.city})
            </option>
          ))}
        </select>
        <select
          value={boardFilter}
          onChange={(e) => setBoardFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-600"
        >
          <option value="all">All Boards</option>
          {boards.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-600"
        >
          <option value="all">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-blue-600"
          >
            <option value="all">Any Status</option>
            <option value="urgent">Closing Soon</option>
            <option value="upcoming">Upcoming</option>
            <option value="open">Admissions Open</option>
            <option value="past">Past</option>
          </select>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`shrink-0 rounded-xl px-2.5 py-2 text-[11px] font-bold border transition cursor-pointer ${
              savedOnly
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
            title="Show only my saved/favourite schools"
          >
            ★ Saved
          </button>
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="py-10 text-center text-xs text-slate-400">Loading live school dates &amp; deadlines...</div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
          <p className="text-xs font-bold text-slate-700">No important dates match your current filters.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('all')
              setSchoolFilter('all')
              setBoardFilter('all')
              setCityFilter('all')
              setStatusFilter('all')
              setSavedOnly(false)
              setSearch('')
            }}
            className="mt-3 rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden">
          {shown.map((evt) => {
            const hasReminder = Boolean(reminders[evt.id])
            const catClass = CATEGORY_COLORS[evt.category] || 'bg-slate-100 text-slate-700 border-slate-200'
            const schoolHref = evt.schoolSlug ? `/schools/${encodeURIComponent(evt.schoolSlug)}` : '/explore-schools'
            const enquireHref = `/enquire?school=${encodeURIComponent(evt.schoolSlug || String(evt.schoolId || ''))}`
            return (
              <div
                key={evt.id}
                className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-white hover:bg-slate-50/70 transition"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${catClass}`}>
                      {evt.categoryLabel}
                    </span>
                    <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                      {evt.schoolName}{evt.city ? ` (${evt.city})` : ''}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">{evt.board}</span>
                    {evt.isSaved && (
                      <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold">
                        ★ Saved School
                      </span>
                    )}
                    {evt.status === 'urgent' && (
                      <span className="rounded-full bg-rose-100 text-rose-800 px-2 py-0.5 text-[10px] font-bold uppercase">
                        Closing Soon
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{evt.title}</h3>
                  <p className="text-xs text-slate-500">
                    <strong className="text-slate-800">Date: {evt.dateLabel}</strong>
                    {evt.classRange ? ` · Classes: ${evt.classRange}` : ''}
                    {evt.description ? ` — ${evt.description}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleReminder(evt.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                      hasReminder
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {hasReminder ? '🔔 Reminder Set' : '🔔 Remind Me'}
                  </button>
                  <Link
                    href={schoolHref}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition"
                  >
                    View School
                  </Link>
                  <Link
                    href={enquireHref}
                    className="rounded-xl bg-[#0e1f4d] hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white transition"
                  >
                    Enquire Now →
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
