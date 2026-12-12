'use client'

import { useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/admin-api'

interface SchoolCountRow {
  id: number
  name: string
  city: string
  state: string
  type: string
  views: number
  reviews: number
  pin_recommended?: boolean
  partner?: boolean
}

interface OverrideRow {
  views?: string
  views_mode?: 'dynamic' | 'manual'
  reviews?: string
  reviews_mode?: 'dynamic' | 'manual'
}

const PAGE_SIZE = 50

export function DisplayCountsEditor() {
  const [schools, setSchools] = useState<SchoolCountRow[]>([])
  const [featuredIds, setFeaturedIds] = useState<Set<number>>(new Set())
  const [overrides, setOverrides] = useState<Record<string, OverrideRow>>({})
  const [mode, setMode] = useState<'featured' | 'all'>('featured')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showAllRows, setShowAllRows] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [msg, setMsg] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await api<{
        data: {
          overrides: Record<string, { views?: number; views_mode?: 'dynamic' | 'manual'; reviews?: number; reviews_mode?: 'dynamic' | 'manual' }>
          featured_ids: number[]
          schools: SchoolCountRow[]
          total_schools?: number
        }
      }>('/super-admin/display-counts')
      const d = res?.data
      if (d) {
        setSchools(d.schools || [])
        const fset = new Set<number>(d.featured_ids || [])
        ;(d.schools || []).forEach((s) => {
          if (s.pin_recommended || s.partner) fset.add(s.id)
        })
        setFeaturedIds(fset)
        const mapped: Record<string, OverrideRow> = {}
        for (const [k, v] of Object.entries(d.overrides || {})) {
          mapped[k] = {
            views: v.views !== undefined ? String(v.views) : '',
            views_mode: v.views_mode === 'dynamic' ? 'dynamic' : v.views !== undefined ? 'manual' : 'dynamic',
            reviews: v.reviews !== undefined ? String(v.reviews) : '',
            reviews_mode: v.reviews_mode === 'dynamic' ? 'dynamic' : v.reviews !== undefined ? 'manual' : 'dynamic',
          }
        }
        setOverrides(mapped)
      }
    } catch {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [mode, search])

  const visibleSchools = useMemo(() => {
    const q = search.trim().toLowerCase()
    return schools.filter((s) => {
      if (mode === 'featured' && !featuredIds.has(s.id)) return false
      if (q && !`${s.name} ${s.city} ${s.state}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [schools, featuredIds, mode, search])

  const totalPages = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedSchools = useMemo(() => {
    if (showAllRows) return visibleSchools
    const start = (safePage - 1) * PAGE_SIZE
    return visibleSchools.slice(start, start + PAGE_SIZE)
  }, [visibleSchools, safePage, showAllRows])

  const toggleFeatured = async (s: SchoolCountRow) => {
    const nextFeat = !featuredIds.has(s.id)
    setTogglingId(s.id)
    setMsg('')
    try {
      const res = await api<{ data?: { featured_ids?: number[] } }>('/super-admin/display-counts', 'POST', {
        action: 'toggle_featured',
        school_id: s.id,
        is_featured: nextFeat,
      })
      setSchools((prev) =>
        prev.map((row) =>
          row.id === s.id ? { ...row, pin_recommended: nextFeat, partner: nextFeat } : row
        )
      )
      setFeaturedIds((prev) => {
        const next = new Set(res?.data?.featured_ids ?? prev)
        if (nextFeat) next.add(s.id)
        else next.delete(s.id)
        return next
      })
      setMsg(`✓ ${s.name} marked as ${nextFeat ? 'Featured ★' : 'Standard (Unfeatured)'}.`)
    } catch {
      setMsg('Could not update featured status.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setMsg('')
    try {
      const payload: Record<string, { views?: number; views_mode?: 'dynamic' | 'manual'; reviews?: number; reviews_mode?: 'dynamic' | 'manual' }> = {}
      Object.entries(overrides).forEach(([idStr, entry]) => {
        if (!entry) return
        const isFeat = featuredIds.has(Number(idStr))
        const row: { views?: number; views_mode?: 'dynamic' | 'manual'; reviews?: number; reviews_mode?: 'dynamic' | 'manual' } = {}
        if (entry.views !== undefined && entry.views.trim() !== '') row.views = Number(entry.views)
        if (entry.reviews !== undefined && entry.reviews.trim() !== '') row.reviews = Number(entry.reviews)
        row.views_mode = isFeat && entry.views_mode === 'manual' && row.views !== undefined ? 'manual' : 'dynamic'
        row.reviews_mode = isFeat && entry.reviews_mode === 'manual' && row.reviews !== undefined ? 'manual' : 'dynamic'
        if (row.views !== undefined || row.reviews !== undefined) payload[idStr] = row
      })
      await api('/super-admin/display-counts', 'PUT', { overrides: payload })
      setMsg('✓ Saved! Real dynamic views keep counting in PostgreSQL; Manipulated counts apply to Featured schools only.')
    } catch {
      setMsg('Could not save display counts.')
    } finally {
      setSaving(false)
    }
  }

  const rangeStart = visibleSchools.length === 0 ? 0 : showAllRows ? 1 : (safePage - 1) * PAGE_SIZE + 1
  const rangeEnd = showAllRows ? visibleSchools.length : Math.min(safePage * PAGE_SIZE, visibleSchools.length)

  return (
    <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-(--ad-ink)">Views &amp; Reviews — Real Dynamic vs. Manipulated (Featured Only)</h2>
          <p className="text-xs text-(--ad-muted) mt-0.5">
            Real views keep counting in the background even when Manipulated mode is active. Switching back to <strong>Real Dynamic</strong> immediately shows the live DB count while preserving your previous manual number.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-xl bg-(--ad-primary) px-4 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Display Counts'}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('featured')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${mode === 'featured' ? 'bg-[#0e1f4d] text-white' : 'border border-(--ad-line) bg-white text-slate-700'}`}
        >
          Featured Schools ({featuredIds.size})
        </button>
        <button
          type="button"
          onClick={() => setMode('all')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${mode === 'all' ? 'bg-[#0e1f4d] text-white' : 'border border-(--ad-line) bg-white text-slate-700'}`}
        >
          All Schools ({schools.length.toLocaleString('en-IN')})
        </button>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search school by name, city, or state..."
          className="flex-1 min-w-[200px] rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 text-xs"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-(--ad-line)">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-bold border-b border-(--ad-line)">
            <tr>
              <th className="px-3 py-2.5">School &amp; Featured Status</th>
              <th className="px-3 py-2.5">Views Mode &amp; Count</th>
              <th className="px-3 py-2.5">Reviews Mode &amp; Count</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {loading ? (
              <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-400">Loading all database schools...</td></tr>
            ) : pagedSchools.length === 0 ? (
              <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-400">No schools found. Switch to &ldquo;All Schools&rdquo; to mark schools as Featured.</td></tr>
            ) : (
              pagedSchools.map((s) => {
                const key = String(s.id)
                const isFeat = featuredIds.has(s.id)
                const ov = overrides[key] || {}
                const viewsMode = isFeat && ov.views_mode === 'manual' ? 'manual' : 'dynamic'
                const reviewsMode = isFeat && ov.reviews_mode === 'manual' ? 'manual' : 'dynamic'
                return (
                  <tr key={s.id} className={isFeat ? 'bg-amber-50/25' : 'hover:bg-slate-50'}>
                    <td className="px-3 py-2.5 align-top">
                      <div className="font-bold text-slate-900">{s.name}</div>
                      <div className="text-[11px] text-slate-500">{s.city}, {s.state} · {s.type}</div>
                      <div className="mt-1.5">
                        <button
                          type="button"
                          disabled={togglingId === s.id}
                          onClick={() => void toggleFeatured(s)}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold border cursor-pointer ${
                            isFeat
                              ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {isFeat ? '★ Featured (Click to Unfeature)' : '☆ Standard (Make Featured)'}
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 align-top space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setOverrides((prev) => ({ ...prev, [key]: { ...prev[key], views_mode: 'dynamic' } }))}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                            viewsMode === 'dynamic'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Real Dynamic ({Number(s.views ?? 0).toLocaleString('en-IN')})
                        </button>
                        <button
                          type="button"
                          disabled={!isFeat}
                          title={!isFeat ? 'Mark school as Featured first to use manipulated views' : 'Display manual views while real dynamic views keep counting'}
                          onClick={() =>
                            setOverrides((prev) => ({
                              ...prev,
                              [key]: { ...prev[key], views_mode: 'manual', views: prev[key]?.views ?? String(s.views ?? 0) },
                            }))
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            !isFeat
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              : viewsMode === 'manual'
                                ? 'bg-blue-600 text-white border-blue-600 cursor-pointer'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          Manipulated (Manual)
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          disabled={!isFeat}
                          value={ov.views ?? ''}
                          onChange={(e) =>
                            setOverrides((prev) => ({ ...prev, [key]: { ...prev[key], views: e.target.value, views_mode: 'manual' } }))
                          }
                          placeholder={isFeat ? 'Manual views...' : 'Featured only'}
                          className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-xs disabled:bg-slate-100 disabled:text-slate-400"
                        />
                        <span className="text-[10px] text-slate-500">
                          {viewsMode === 'dynamic' && ov.views
                            ? `Prev manual: ${Number(ov.views).toLocaleString('en-IN')}`
                            : `Live DB: ${Number(s.views ?? 0).toLocaleString('en-IN')}`}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 align-top space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setOverrides((prev) => ({ ...prev, [key]: { ...prev[key], reviews_mode: 'dynamic' } }))}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                            reviewsMode === 'dynamic'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Real Dynamic ({Number(s.reviews ?? 0).toLocaleString('en-IN')})
                        </button>
                        <button
                          type="button"
                          disabled={!isFeat}
                          title={!isFeat ? 'Mark school as Featured first to use manipulated reviews count' : 'Display manual reviews while real reviews keep counting'}
                          onClick={() =>
                            setOverrides((prev) => ({
                              ...prev,
                              [key]: { ...prev[key], reviews_mode: 'manual', reviews: prev[key]?.reviews ?? String(s.reviews ?? 0) },
                            }))
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            !isFeat
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              : reviewsMode === 'manual'
                                ? 'bg-blue-600 text-white border-blue-600 cursor-pointer'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          Manipulated (Manual)
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          disabled={!isFeat}
                          value={ov.reviews ?? ''}
                          onChange={(e) =>
                            setOverrides((prev) => ({ ...prev, [key]: { ...prev[key], reviews: e.target.value, reviews_mode: 'manual' } }))
                          }
                          placeholder={isFeat ? 'Manual reviews...' : 'Featured only'}
                          className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-xs disabled:bg-slate-100 disabled:text-slate-400"
                        />
                        <span className="text-[10px] text-slate-500">
                          {reviewsMode === 'dynamic' && ov.reviews
                            ? `Prev manual: ${Number(ov.reviews).toLocaleString('en-IN')}`
                            : `Live DB: ${Number(s.reviews ?? 0).toLocaleString('en-IN')}`}
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && visibleSchools.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
          <span>
            Showing <strong>{rangeStart.toLocaleString('en-IN')}–{rangeEnd.toLocaleString('en-IN')}</strong> of{' '}
            <strong>{visibleSchools.length.toLocaleString('en-IN')}</strong> schools
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {!showAllRows && totalPages > 1 && (
              <>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  ← Prev
                </button>
                <span className="font-semibold">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next →
                </button>
              </>
            )}
            {visibleSchools.length > PAGE_SIZE && (
              <button
                type="button"
                onClick={() => setShowAllRows((v) => !v)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {showAllRows ? `Paginate (${PAGE_SIZE}/page)` : `Show All (${visibleSchools.length.toLocaleString('en-IN')})`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
