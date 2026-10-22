'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { DATA_UPDATED } from './data'
import FilterSidebar from './FilterSidebar'
import { countFee, FEE_BUCKETS, GROUPS, initialState, matches, SORT_OPTIONS, sortSchools, UNDER_6K, type FilterState, type SortKey } from './filters'
import ListingCard from './ListingCard'
import { useSchools } from './SchoolsContext'

interface Props {
  initialType?: string
  /** State chosen on the home page. Pre-ticks the State filter. */
  initialStateName?: string
  initialLocation?: string
  initialQuery?: string
}

const MAX_COMPARE = 3

export default function SchoolListing({ initialType, initialStateName, initialLocation, initialQuery }: Readonly<Props>) {
  const SCHOOLS = useSchools()
  const [f, setF] = useState<FilterState>(() =>
    initialState({
      ...(initialType ? { type: initialType } : {}),
      ...(initialStateName ? { state: initialStateName } : {}),
      ...(initialLocation ? { location: initialLocation } : {}),
      ...(initialQuery ? { q: initialQuery } : {}),
    }),
  )
  const [saved, setSaved] = useState<ReadonlySet<number>>(new Set())
  const [compared, setCompared] = useState<readonly number[]>([])
  const [drawer, setDrawer] = useState(false)
  const [toast, setToast] = useState('')

  const patch = (p: Partial<FilterState>) => setF((prev) => ({ ...prev, ...p }))
  const toggleOption = (groupId: string, value: string) =>
    setF((prev) => {
      const current = prev.groups[groupId] ?? []
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
      return { ...prev, groups: { ...prev.groups, [groupId]: next } }
    })
  const reset = () => setF(initialState({}))
  const say = (message: string) => setToast(message)

  // Toast disappears by itself.
  useEffect(() => {
    if (!toast) return undefined
    const t = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(t)
  }, [toast])

  // Lock page scroll while the mobile filter drawer is open; Escape closes it.
  useEffect(() => {
    if (!drawer) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [drawer])

  const shown = useMemo(() => sortSchools(SCHOOLS.filter((s) => matches(s, f, saved)), f.sort), [SCHOOLS, f, saved])

  // Quick filter chips under the search bar.
  const quick = [
    { label: 'Admission open', count: SCHOOLS.filter((s) => s.admissionsOpen).length, active: f.admissionsOpen, toggle: () => patch({ admissionsOpen: !f.admissionsOpen }) },
    { label: 'Under ₹6K', count: countFee(SCHOOLS, 0, 6000), active: f.feeBucket === 'under-6k', toggle: () => patch({ feeBucket: f.feeBucket === 'under-6k' ? null : 'under-6k', feeFrom: '', feeTo: '' }) },
    { label: 'CBSE', count: SCHOOLS.filter((s) => s.boards.includes('CBSE')).length, active: (f.groups['board'] ?? []).includes('CBSE'), toggle: () => toggleOption('board', 'CBSE') },
    { label: 'International', count: SCHOOLS.filter((s) => s.international).length, active: f.international, toggle: () => patch({ international: !f.international }) },
    { label: '4★ & above', count: SCHOOLS.filter((s) => s.rating >= 4).length, active: f.minRating === 4, toggle: () => patch({ minRating: f.minRating === 4 ? null : 4 }) },
    { label: 'Girls only', count: SCHOOLS.filter((s) => s.gender === 'Girls').length, active: (f.groups['gender'] ?? []).includes('Girls'), toggle: () => toggleOption('gender', 'Girls') },
    { label: 'Partner schools', count: SCHOOLS.filter((s) => s.partner).length, active: f.partner, toggle: () => patch({ partner: !f.partner }) },
    { label: 'Saved', count: saved.size, active: f.saved, toggle: () => patch({ saved: !f.saved }) },
  ]

  // Chips that show what is applied, each with a remove button.
  const applied: { key: string; label: string; remove: () => void }[] = []
  for (const g of GROUPS) for (const v of f.groups[g.id] ?? []) applied.push({ key: `${g.id}-${v}`, label: `${g.title}: ${v}`, remove: () => toggleOption(g.id, v) })
  if (f.international) applied.push({ key: 'intl', label: 'International Schools', remove: () => patch({ international: false }) })
  if (f.partner) applied.push({ key: 'partner', label: 'Application Partner', remove: () => patch({ partner: false }) })
  if (f.admissionsOpen) applied.push({ key: 'open', label: 'Admission open', remove: () => patch({ admissionsOpen: false }) })
  if (f.saved) applied.push({ key: 'saved', label: 'Saved', remove: () => patch({ saved: false }) })
  if (f.minRating !== null) applied.push({ key: 'rating', label: `Rating: ${f.minRating}+`, remove: () => patch({ minRating: null }) })
  if (f.feeBucket) applied.push({ key: 'fee', label: `Monthly fee: ${[...FEE_BUCKETS, UNDER_6K].find((b) => b.key === f.feeBucket)?.label ?? ''}`, remove: () => patch({ feeBucket: null }) })
  if (f.feeFrom !== '' || f.feeTo !== '') applied.push({ key: 'range', label: `Fee: ${f.feeFrom || 0} to ${f.feeTo || 'any'}`, remove: () => patch({ feeFrom: '', feeTo: '' }) })

  const toggleSaved = (id: number) =>
    setSaved((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const toggleCompare = (id: number) =>
    setCompared((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= MAX_COMPARE) {
        say(`You can compare up to ${MAX_COMPARE} schools.`)
        return prev
      }
      return [...prev, id]
    })

  return (
    <div className="bg-[#f7f8fc] pb-16">
      <div className="container-x">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-3 pb-2 pt-8">
          <Link href="/home" aria-label="Gurukul Gateway home" className="flex items-center transition-transform duration-300 hover:scale-[1.03]">
            <Image src="/gurukullogo.png" alt="Gurukul Gateway" width={140} height={38} className="h-9 w-auto object-contain" />
          </Link>
          <span className="text-slate-400" aria-hidden="true">›</span>
          <span className="text-[0.903rem] font-semibold text-slate-500">Search results</span>
        </nav>

        <h1 className="mt-8 text-[clamp(1.505rem,1.204rem+1.2vw,2.064rem)] font-bold leading-tight tracking-tight text-[#0e1f4d]">Schools that fit your child</h1>
        <p className="mt-2 text-[0.903rem] text-slate-600" aria-live="polite">
          <b className="text-[#0e1f4d]">{shown.length}</b> {shown.length === 1 ? 'school' : 'schools'} found
          <span className="text-[0.828rem] text-slate-500"> · updated {DATA_UPDATED}</span>
        </p>

        {/* Search and sort */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 transition focus-within:border-[#3441d6] focus-within:ring-4 focus-within:ring-[#3441d6]/10">
            <svg className="h-5 w-5 shrink-0 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.500-3.500" strokeLinecap="round" /></svg>
            <span className="sr-only">Search schools</span>
            <input value={f.q} onChange={(e) => patch({ q: e.target.value })} placeholder="Search by school, area, board..." className="min-w-0 flex-1 bg-transparent text-[0.86rem] text-[#0e1f4d] outline-hidden placeholder:text-slate-500" />
          </label>
          <select aria-label="Sort schools" value={f.sort} onChange={(e) => patch({ sort: e.target.value as SortKey })} className="h-14 cursor-pointer rounded-2xl border border-slate-200 bg-white px-5 text-[0.86rem] text-[#0e1f4d] outline-hidden focus:border-[#3441d6] sm:w-[274px]">
            {SORT_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </div>

        {/* Quick chips */}
        <div className="mt-5 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible">
          {quick.map((c) => {
            const disabled = c.count === 0 && !c.active
            return (
              <button
                key={c.label}
                type="button"
                disabled={disabled}
                aria-pressed={c.active}
                onClick={c.toggle}
                className={`flex shrink-0 items-center gap-3 rounded-full border px-5 py-3 text-[0.874rem] font-semibold transition duration-200 active:scale-95 ${
                  c.active ? 'border-[#3441d6] bg-[#eef0ff] text-[#3441d6]' : disabled ? 'cursor-not-allowed border-slate-200 bg-white/60 text-slate-400' : 'border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6] hover:text-[#3441d6]'
                }`}
              >
                {c.label}
                <span className={`rounded-full px-2.5 py-0.5 text-[0.78rem] font-medium tabular-nums ${c.active ? 'bg-white text-[#3441d6]' : 'bg-slate-100 text-slate-500'}`}>{c.count}</span>
              </button>
            )
          })}
        </div>

        {/* Applied filters */}
        {applied.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {applied.map((a) => (
              <span key={a.key} className="inline-flex items-center gap-2 rounded-lg border border-[#c9d0ff] bg-[#eef0ff] px-3 py-1.5 text-[0.828rem] font-semibold text-[#2f3fc4]">
                {a.label}
                <button type="button" onClick={a.remove} aria-label={`Remove ${a.label}`} className="text-[0.903rem] leading-none transition hover:text-rose-600">×</button>
              </span>
            ))}
          </div>
        )}

        {/* Mobile: open the filters */}
        <button type="button" onClick={() => setDrawer(true)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-[0.874rem] font-semibold text-[#0e1f4d] lg:hidden">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" /></svg>
          Filters{applied.length > 0 ? ` (${applied.length})` : ''}
        </button>

        {/* Filters + results. The filter panel sticks and scrolls on its own; the list scrolls with the page. */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[334px_1fr]">
          <div className={`fixed inset-0 z-50 bg-[#050d26]/55 transition-opacity duration-300 lg:hidden ${drawer ? 'opacity-100' : 'pointer-events-none opacity-0'}`} onClick={() => setDrawer(false)} aria-hidden="true" />
          {!drawer && (
            <button type="button" onClick={() => setDrawer(true)} aria-label="Open filters" className="fixed bottom-5 left-0 z-40 flex items-center gap-1.5 rounded-r-full bg-[#3441d6] py-2.5 pl-3 pr-4 text-[0.78rem] font-semibold text-white shadow-lg shadow-indigo-900/25 transition active:scale-95 lg:hidden">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" /></svg>
              Filters{applied.length > 0 ? ` (${applied.length})` : ''}
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
          <aside
            aria-label="Filters"
            className={`fixed inset-y-0 left-0 z-60 w-[86vw] max-w-[360px] overflow-y-auto bg-[#f7f8fc] p-3 shadow-2xl transition-[transform,visibility] duration-300 ease-out ${drawer ? 'visible translate-x-0' : 'invisible -translate-x-full'} lg:visible lg:sticky lg:bottom-auto lg:left-auto lg:top-[calc(var(--header-h,4.5rem)+1rem)] lg:z-auto lg:max-h-[calc(100dvh-var(--header-h,4.5rem)-2rem)] lg:w-auto lg:max-w-none lg:translate-x-0 lg:overscroll-contain lg:bg-transparent lg:p-0 lg:shadow-none lg:[scrollbar-width:thin]`}
          >
            <button type="button" onClick={() => setDrawer(false)} className="mb-3 flex w-full items-center justify-center rounded-xl bg-[#3441d6] py-2.5 text-[0.82rem] font-semibold text-white lg:hidden">
              Show {shown.length} {shown.length === 1 ? 'school' : 'schools'}
            </button>
            <FilterSidebar state={f} onToggleOption={toggleOption} onChange={patch} onReset={reset} />
          </aside>

          <section aria-label="School results" className="min-w-0 space-y-5">
            {shown.length === 0 ? (
              <div className="grid place-items-center rounded-2xl border border-slate-200 bg-white px-6 py-20 text-center">
                <p className="text-[0.989rem] font-bold text-[#0e1f4d]">No schools match these filters</p>
                <p className="mt-2 text-[0.874rem] text-slate-500">Try removing a filter or searching for something else.</p>
                <button type="button" onClick={reset} className="mt-5 rounded-lg bg-[#3441d6] px-6 py-3 text-[0.874rem] font-semibold text-white transition hover:bg-[#2a35b8] active:scale-95">Reset all filters</button>
              </div>
            ) : (
              shown.map((s) => (
                <ListingCard
                  key={s.id}
                  school={s}
                  saved={saved.has(s.id)}
                  compared={compared.includes(s.id)}
                  onSave={() => toggleSaved(s.id)}
                  onCompare={() => toggleCompare(s.id)}
                />
              ))
            )}
          </section>
        </div>
      </div>

      {/* Compare bar and toast */}
      {compared.length > 0 && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between gap-4 rounded-2xl bg-[#0b1f4d] px-5 py-3 text-white shadow-[0_18px_40px_rgba(5,13,38,.4)] sm:bottom-6">
          <span className="text-[0.828rem]"><b>{compared.length}</b> of {MAX_COMPARE} selected to compare</span>
          <span className="flex items-center gap-3">
            <button type="button" onClick={() => setCompared([])} className="text-[0.782rem] text-white/70 hover:text-white">Clear</button>
            <button type="button" onClick={() => say('Comparison page is coming soon')} className="rounded-lg bg-[#f5c542] px-4 py-2 text-[0.782rem] font-bold text-[#0e1a3d] transition active:scale-95">Compare</button>
          </span>
        </div>
      )}
      {toast && (
        <div role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 animate-dropdown rounded-xl bg-[#0b1f4d] px-5 py-3 text-[0.828rem] font-medium text-white shadow-xl sm:bottom-8">
          {toast}
        </div>
      )}
    </div>
  )
}
