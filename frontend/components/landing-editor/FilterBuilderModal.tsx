'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import type {
  SavedSchoolGroup,
  SectionFilterConfig,
  TableColumnDef,
  TableRowDef,
} from '@/lib/landing-cms'

export interface FilterOptionsCatalog {
  states: string[]
  cities: string[]
  localities: string[]
  boards: string[]
  categories: string[]
  genders: string[]
  classes: string[]
  facilities: string[]
  ownerships: string[]
}

export interface FilterConfigPayload {
  selectionMode: 'all_matching' | 'manual' | 'group'
  filters: SectionFilterConfig
  selectedSchoolIds: number[]
  groupId: string
  sortBy: string
  limit: number
  missingValueLabel: string
  columns: TableColumnDef[]
}

interface PickerSchoolItem {
  id: number
  slug: string
  name: string
  city: string
  state: string
  locality?: string
  boards?: string
  feeLabel?: string
  gender?: string
  type?: string
  rating?: number | string
  reviews?: number
  views?: number
}

interface PreviewResult {
  totalMatching: number
  schools: PickerSchoolItem[]
  rows: TableRowDef[]
  missingWarnings: string[]
  stats?: {
    total: number
    boardDistribution: string
    feeBreakdown: string
  }
}

export interface FilterBuilderModalProps {
  open: boolean
  title?: string
  initialConfig: FilterConfigPayload
  filterOptions: FilterOptionsCatalog
  dbFieldOptions: Record<string, string>
  sortOptions: { value: string; label: string }[]
  schoolGroups: SavedSchoolGroup[]
  hideColumns?: boolean
  onClose: () => void
  onApply: (config: FilterConfigPayload, preview?: PreviewResult | null) => void
  onSaveAsTemplate?: (config: FilterConfigPayload) => void
  onSaveAsGroup?: (config: FilterConfigPayload) => void
}

const DEFAULT_SORT_OPTIONS = [
  { value: 'highest_rated', label: 'Highest Rated (Genuine Reviews)' },
  { value: 'lowest_fees', label: 'Lowest Annual Fees' },
  { value: 'highest_fees', label: 'Highest Annual Fees' },
  { value: 'most_viewed', label: 'Most Viewed / Popular' },
  { value: 'recently_added', label: 'Recently Added' },
  { value: 'alphabetical', label: 'Alphabetical (A – Z)' },
  { value: 'featured', label: 'Featured / Verified First' },
  { value: 'manual', label: 'Manual Selection Order' },
]

function toggleInList(arr: string[] | undefined, value: string): string[] {
  const cur = Array.isArray(arr) ? arr : []
  return cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]
}

export function FilterBuilderModal({
  open,
  title = 'Advanced School Filter & Data Builder',
  initialConfig,
  filterOptions,
  dbFieldOptions,
  sortOptions,
  schoolGroups,
  hideColumns = false,
  onClose,
  onApply,
  onSaveAsTemplate,
  onSaveAsGroup,
}: FilterBuilderModalProps) {
  const [selectionMode, setSelectionMode] = useState<'all_matching' | 'manual' | 'group'>(
    initialConfig.selectionMode || 'all_matching',
  )
  const [filters, setFilters] = useState<SectionFilterConfig>(initialConfig.filters || { combinator: 'AND' })
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<number[]>(initialConfig.selectedSchoolIds || [])
  const [groupId, setGroupId] = useState<string>(initialConfig.groupId || '')
  const [sortBy, setSortBy] = useState<string>(initialConfig.sortBy || 'highest_rated')
  const [limit, setLimit] = useState<number>(initialConfig.limit || 10)
  const [missingValueLabel, setMissingValueLabel] = useState<string>(
    initialConfig.missingValueLabel || 'Not Available',
  )
  const [columns, setColumns] = useState<TableColumnDef[]>(
    initialConfig.columns?.length
      ? initialConfig.columns
      : [
          { id: 'c1', label: 'School Name', field: 'name' },
          { id: 'c2', label: 'Board', field: 'boards' },
          { id: 'c3', label: 'Annual Fees', field: 'feeLabel' },
          { id: 'c4', label: 'Student-Teacher Ratio', field: 'studentTeacherRatio' },
          { id: 'c5', label: 'Est. Year', field: 'founded' },
        ],
  )

  const [cityQuery, setCityQuery] = useState('')
  const [manualQuery, setManualQuery] = useState('')
  const [manualResults, setManualResults] = useState<PickerSchoolItem[]>([])
  const [manualLoading, setManualLoading] = useState(false)

  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')

  useEffect(() => {
    if (!open) return
    setSelectionMode(initialConfig.selectionMode || 'all_matching')
    setFilters(initialConfig.filters || { combinator: 'AND' })
    setSelectedSchoolIds(initialConfig.selectedSchoolIds || [])
    setGroupId(initialConfig.groupId || '')
    setSortBy(initialConfig.sortBy || 'highest_rated')
    setLimit(initialConfig.limit || 10)
    setMissingValueLabel(initialConfig.missingValueLabel || 'Not Available')
    if (initialConfig.columns?.length) setColumns(initialConfig.columns)
    setPreview(null)
    setPreviewError('')
  }, [open, initialConfig])

  // Search schools for manual selection mode
  useEffect(() => {
    if (!open || selectionMode !== 'manual') return
    let active = true
    setManualLoading(true)
    const qs = new URLSearchParams()
    if (manualQuery.trim()) qs.set('q', manualQuery.trim())
    if (filters.cities?.[0]) qs.set('city', filters.cities[0])
    if (filters.states?.[0]) qs.set('state', filters.states[0])
    if (filters.boards?.[0]) qs.set('board', filters.boards[0])
    qs.set('limit', '60')
    api<{ data?: { schools?: PickerSchoolItem[] } | PickerSchoolItem[] }>(
      `/admin/landing-pages/schools-picker?${qs.toString()}`,
    )
      .then((res) => {
        if (!active) return
        const d = res?.data
        const list = Array.isArray(d) ? d : Array.isArray(d?.schools) ? d.schools : []
        setManualResults(list)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setManualLoading(false)
      })
    return () => {
      active = false
    }
  }, [open, selectionMode, manualQuery, filters.cities, filters.states, filters.boards])

  if (!open) return null

  const buildPayload = (): FilterConfigPayload => ({
    selectionMode,
    filters,
    selectedSchoolIds,
    groupId,
    sortBy,
    limit,
    missingValueLabel,
    columns,
  })

  const runPreview = async () => {
    setPreviewLoading(true)
    setPreviewError('')
    try {
      const res = await api<{ data?: PreviewResult }>(
        '/admin/landing-pages/filter-preview',
        'POST',
        buildPayload(),
      )
      if (res?.data) {
        setPreview(res.data)
      }
    } catch (e: unknown) {
      setPreviewError(e instanceof Error ? e.message : 'Preview request failed.')
    } finally {
      setPreviewLoading(false)
    }
  }

  const moveSelectedId = (id: number, dir: -1 | 1) => {
    setSelectedSchoolIds((prev) => {
      const i = prev.indexOf(id)
      const target = i + dir
      if (i < 0 || target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(i, 1)
      if (item !== undefined) next.splice(target, 0, item)
      return next
    })
  }

  const filteredCities = (filterOptions.cities || []).filter((c) =>
    !cityQuery.trim() || c.toLowerCase().includes(cityQuery.trim().toLowerCase()),
  )

  const effectiveSorts = sortOptions?.length ? sortOptions : DEFAULT_SORT_OPTIONS
  const fieldEntries = Object.entries(dbFieldOptions || {})

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">
              Independent per-section filter rules backed by real database fields. Preview results before applying.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* 1. School Selection Mode */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-700">
              1. School Selection Mode
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                {
                  id: 'all_matching',
                  title: 'A. All Matching Schools',
                  desc: 'Dynamically pulls schools matching filters below',
                },
                {
                  id: 'manual',
                  title: 'B. Manually Selected',
                  desc: 'Pick exact schools via checkboxes & custom order',
                },
                {
                  id: 'group',
                  title: 'C. Saved School Group',
                  desc: 'Use a reusable dynamic or curated school group',
                },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectionMode(m.id as 'all_matching' | 'manual' | 'group')}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    selectionMode === m.id
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-slate-900">{m.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Mode C: Saved Group Selector */}
          {selectionMode === 'group' && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <label className="block font-bold text-slate-800">Select Saved School Group</label>
              <select
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="">-- Choose a Saved Group --</option>
                {schoolGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.matchingCount ?? 0} matching schools)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Mode A (and helper filter for Mode B): Real DB Filter Criteria */}
          {selectionMode !== 'group' && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold uppercase tracking-wider text-slate-700">
                  2. Filter Criteria (Real Database Fields)
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Combine criteria:</span>
                  <select
                    value={filters.combinator || 'AND'}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, combinator: e.target.value as 'AND' | 'OR' }))
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold"
                  >
                    <option value="AND">Match ALL (AND)</option>
                    <option value="OR">Match ANY (OR)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setFilters({ combinator: 'AND' })}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Cities */}
                <div>
                  <label className="font-semibold text-slate-700">City (multi-select)</label>
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="Filter city list or type city..."
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <div className="mt-1.5 flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-1.5">
                    {filteredCities.slice(0, 60).map((c) => {
                      const active = (filters.cities || []).includes(c)
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, cities: toggleInList(f.cities, c) }))}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                          }`}
                        >
                          {c}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* States */}
                <div>
                  <label className="font-semibold text-slate-700">State (multi-select)</label>
                  <div className="mt-1.5 flex max-h-32 flex-wrap gap-1 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-1.5">
                    {(filterOptions.states || []).map((st) => {
                      const active = (filters.states || []).includes(st)
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, states: toggleInList(f.states, st) }))}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Boards */}
                <div>
                  <label className="font-semibold text-slate-700">Board Affiliation</label>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(filterOptions.boards || ['CBSE', 'ICSE', 'CISCE', 'IB', 'IGCSE', 'Cambridge', 'State Board']).map((b) => {
                      const active = (filters.boards || []).includes(b)
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, boards: toggleInList(f.boards, b) }))}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                          }`}
                        >
                          {b}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* School Categories */}
                <div>
                  <label className="font-semibold text-slate-700">School Category / Type</label>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(filterOptions.categories || [
                      'Boarding School',
                      'Day School',
                      'Day Boarding',
                      'Day-Cum-Boarding',
                      'International',
                      'Government',
                      'Private',
                      'Play School',
                    ]).map((cat) => {
                      const active = (filters.categories || []).includes(cat)
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, categories: toggleInList(f.categories, cat) }))}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Gender */}
                <div>
                  <label className="font-semibold text-slate-700">Gender</label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {['Co-ed', 'Girls', 'Boys'].map((g) => {
                      const active = (filters.genders || []).includes(g)
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, genders: toggleInList(f.genders, g) }))}
                          className={`rounded-md px-3 py-1 text-[11px] font-medium cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                          }`}
                        >
                          {g}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Fee Range + Established Year */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700">Min Annual Fee (₹)</label>
                    <input
                      type="number"
                      value={filters.feeMin ?? ''}
                      onChange={(e) => setFilters((f) => ({ ...f, feeMin: e.target.value }))}
                      placeholder="e.g. 50000"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Max Annual Fee (₹)</label>
                    <input
                      type="number"
                      value={filters.feeMax ?? ''}
                      onChange={(e) => setFilters((f) => ({ ...f, feeMax: e.target.value }))}
                      placeholder="e.g. 250000"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Founded From Year</label>
                    <input
                      type="number"
                      value={filters.foundedMin ?? ''}
                      onChange={(e) => setFilters((f) => ({ ...f, foundedMin: e.target.value }))}
                      placeholder="e.g. 1950"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Founded To Year</label>
                    <input
                      type="number"
                      value={filters.foundedMax ?? ''}
                      onChange={(e) => setFilters((f) => ({ ...f, foundedMax: e.target.value }))}
                      placeholder="e.g. 2024"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>

                {/* Locality & Pincode */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700">Locality / Area (comma-separated)</label>
                    <input
                      type="text"
                      value={(filters.localities || []).join(', ')}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          localities: e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean),
                        }))
                      }
                      placeholder="e.g. Whitefield, Sarjapur"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Pincode</label>
                    <input
                      type="text"
                      value={filters.pincode || ''}
                      onChange={(e) => setFilters((f) => ({ ...f, pincode: e.target.value }))}
                      placeholder="e.g. 560066"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>

                {/* Boolean Flags */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {[
                    { key: 'verifiedOnly', label: 'Verified Only' },
                    { key: 'featuredOnly', label: 'Featured / Partner' },
                    { key: 'admissionsOpen', label: 'Admissions Open' },
                    { key: 'internationalOnly', label: 'International Only' },
                    { key: 'hasStr', label: 'Has Student-Teacher Ratio' },
                  ].map((flag) => (
                    <label key={flag.key} className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean((filters as Record<string, unknown>)[flag.key])}
                        onChange={(e) =>
                          setFilters((f) => ({ ...f, [flag.key]: e.target.checked }))
                        }
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      {flag.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Mode B: Manual Checkbox Picker + Custom Order */}
          {selectionMode === 'manual' && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-slate-800">
                  Manually Pick Schools ({selectedSchoolIds.length} selected)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSchoolIds((prev) =>
                        Array.from(new Set([...prev, ...manualResults.map((s) => s.id)])),
                      )
                    }
                    className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                  >
                    Select All Filtered ({manualResults.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSchoolIds([])}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                placeholder="Search schools by name, city, or board..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />

              <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                {manualLoading ? (
                  <div className="p-4 text-center text-slate-500">Searching schools...</div>
                ) : manualResults.length === 0 ? (
                  <div className="p-4 text-center text-slate-500">No schools found for this search.</div>
                ) : (
                  manualResults.map((sc) => {
                    const checked = selectedSchoolIds.includes(sc.id)
                    return (
                      <label
                        key={sc.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedSchoolIds((prev) =>
                                checked ? prev.filter((x) => x !== sc.id) : [...prev, sc.id],
                              )
                            }
                          />
                          <div>
                            <div className="font-semibold text-slate-900">{sc.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {[sc.city, sc.state, sc.boards, sc.feeLabel].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                        </div>
                        {checked && (
                          <div className="flex items-center gap-1" onClick={(e) => e.preventDefault()}>
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                              #{selectedSchoolIds.indexOf(sc.id) + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => moveSelectedId(sc.id, -1)}
                              className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] hover:bg-slate-100 cursor-pointer"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSelectedId(sc.id, 1)}
                              className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] hover:bg-slate-100 cursor-pointer"
                            >
                              ↓
                            </button>
                          </div>
                        )}
                      </label>
                    )
                  })
                )}
              </div>
            </div>
          )}

          {/* 3. Sorting, Limit & Missing-Value Config */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
            <div>
              <label className="font-semibold text-slate-700">Sort Order</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                {effectiveSorts.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700">Row Limit (Max Schools)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={limit}
                onChange={(e) => setLimit(Math.max(1, Math.min(100, Number(e.target.value) || 10)))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700">Missing Field Display</label>
              <select
                value={missingValueLabel}
                onChange={(e) => setMissingValueLabel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="Not Available">Show &quot;Not Available&quot;</option>
                <option value="—">Show &quot;—&quot;</option>
                <option value="On Request">Show &quot;On Request&quot;</option>
              </select>
            </div>
          </div>

          {/* 4. Dynamic Table Column Mapping */}
          {!hideColumns && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="font-bold uppercase tracking-wider text-slate-700">
                  3. Table Columns & Database Field Mapping
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setColumns((prev) => [
                      ...prev,
                      { id: `c-${Date.now()}`, label: 'New Column', field: 'city' },
                    ])
                  }
                  className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                >
                  + Add Column
                </button>
              </div>
              <div className="space-y-2">
                {columns.map((col, idx) => (
                  <div key={col.id} className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={col.label}
                      onChange={(e) =>
                        setColumns((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, label: e.target.value } : c)),
                        )
                      }
                      placeholder="Column Heading"
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <select
                      value={col.field || 'name'}
                      onChange={(e) =>
                        setColumns((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, field: e.target.value } : c)),
                        )
                      }
                      className="w-56 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                    >
                      {(fieldEntries.length
                        ? fieldEntries
                        : [
                            ['rank', 'Rank'],
                            ['name', 'School Name'],
                            ['boards', 'Board Affiliation'],
                            ['feeLabel', 'Annual Fees'],
                            ['studentTeacherRatio', 'Student-Teacher Ratio'],
                            ['founded', 'Year of Establishment'],
                            ['gender', 'Gender'],
                            ['city', 'City'],
                            ['locality', 'Locality / Area'],
                            ['type', 'School Category'],
                            ['rating', 'Genuine Review Rating'],
                            ['reviews', 'Approved Review Count'],
                            ['views', 'Profile Views'],
                          ]
                      ).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setColumns((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg border border-rose-200 px-2 py-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Live DB Preview Before Applying */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900">Live Database Preview</div>
                <div className="text-[11px] text-slate-600">
                  Run a real-time query to inspect exact matching schools & missing fields before applying.
                </div>
              </div>
              <button
                type="button"
                disabled={previewLoading}
                onClick={runPreview}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {previewLoading ? 'Running Live Query...' : '▶ Run Live Preview'}
              </button>
            </div>

            {previewError && (
              <div className="rounded-lg bg-rose-50 p-2.5 text-xs font-medium text-rose-700">
                {previewError}
              </div>
            )}

            {preview && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800">
                    {preview.totalMatching} Matching Schools in DB
                  </span>
                  <span className="text-slate-600">
                    Showing top {preview.rows.length} rows
                  </span>
                </div>

                {preview.missingWarnings?.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800">
                    <strong>Missing data notices:</strong> {preview.missingWarnings.join(' · ')}
                  </div>
                )}

                {preview.rows.length > 0 && (
                  <div className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                          {columns.map((c) => (
                            <th key={c.id} className="whitespace-nowrap px-3 py-2">
                              {c.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {preview.rows.map((r) => (
                          <tr key={r.id}>
                            {columns.map((c, ci) => (
                              <td key={`${r.id}-${c.id}`} className="px-3 py-1.5 text-slate-700">
                                {r.cells?.[ci]?.text || missingValueLabel}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {onSaveAsTemplate && (
              <button
                type="button"
                onClick={() => onSaveAsTemplate(buildPayload())}
                className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
              >
                Save as Reusable Template
              </button>
            )}
            {onSaveAsGroup && (
              <button
                type="button"
                onClick={() => onSaveAsGroup(buildPayload())}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Save as School Group
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onApply(buildPayload(), preview)}
              className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              ✓ Apply Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
