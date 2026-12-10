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
}

export function DisplayCountsEditor() {
  const [schools, setSchools] = useState<SchoolCountRow[]>([])
  const [featuredIds, setFeaturedIds] = useState<number[]>([])
  const [overrides, setOverrides] = useState<Record<string, { views?: string; reviews?: string }>>({})
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [mode, setMode] = useState<'featured' | 'selected'>('featured')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await api<{
        data: {
          overrides: Record<string, { views?: number; reviews?: number }>
          featured_ids: number[]
          schools: SchoolCountRow[]
        }
      }>('/super-admin/display-counts')
      const d = res?.data
      if (d) {
        setSchools(d.schools || [])
        setFeaturedIds(d.featured_ids || [])
        const mapped: Record<string, { views?: string; reviews?: string }> = {}
        const sel = new Set<number>()
        for (const [k, v] of Object.entries(d.overrides || {})) {
          mapped[k] = {
            views: v.views !== undefined ? String(v.views) : '',
            reviews: v.reviews !== undefined ? String(v.reviews) : '',
          }
          sel.add(Number(k))
        }
        setOverrides(mapped)
        setSelectedIds(sel)
      }
    } catch {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const visibleSchools = useMemo(() => {
    const q = search.trim().toLowerCase()
    return schools.filter((s) => {
      if (mode === 'featured' && !featuredIds.includes(s.id) && !s.pin_recommended && !selectedIds.has(s.id)) {
        return false
      }
      if (q && !`${s.name} ${s.city} ${s.state}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [schools, featuredIds, mode, search, selectedIds])

  const handleSave = async () => {
    setSaving(true)
    setMsg('')
    try {
      const payload: Record<string, { views?: number; reviews?: number }> = {}
      selectedIds.forEach((id) => {
        const entry = overrides[String(id)]
        if (!entry) return
        const row: { views?: number; reviews?: number } = {}
        if (entry.views !== undefined && entry.views.trim() !== '') row.views = Number(entry.views)
        if (entry.reviews !== undefined && entry.reviews.trim() !== '') row.reviews = Number(entry.reviews)
        if (Object.keys(row).length > 0) payload[String(id)] = row
      })
      await api('/super-admin/display-counts', 'PUT', { overrides: payload })
      setMsg('✓ Display views and review counts saved! Only selected schools use manual numbers; all others use real counts.')
    } catch {
      setMsg('Could not save display counts.')
    } finally {
      setSaving(false)
    }
  }

  const toggleTick = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-(--ad-ink)">Views &amp; Review Counts (Display Numbers)</h2>
          <p className="text-xs text-(--ad-muted) mt-0.5">
            Choose <strong>Featured Schools</strong> or <strong>Select from List</strong> (search, tick, edit, save). Unselected schools automatically show their real database counts.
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
          Featured Schools
        </button>
        <button
          type="button"
          onClick={() => setMode('selected')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${mode === 'selected' ? 'bg-[#0e1f4d] text-white' : 'border border-(--ad-line) bg-white text-slate-700'}`}
        >
          All Schools (Search &amp; Tick)
        </button>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search school by name or city..."
          className="flex-1 min-w-[200px] rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 text-xs"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-(--ad-line)">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-bold border-b border-(--ad-line)">
            <tr>
              <th className="px-3 py-2.5 w-10">Use</th>
              <th className="px-3 py-2.5">School</th>
              <th className="px-3 py-2.5">Real Counts</th>
              <th className="px-3 py-2.5">Manual Views</th>
              <th className="px-3 py-2.5">Manual Reviews Count</th>
              <th className="px-3 py-2.5 text-right">Reset</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {loading ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">Loading schools...</td></tr>
            ) : visibleSchools.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">No matching schools found. Switch to &ldquo;All Schools&rdquo; to search all schools.</td></tr>
            ) : (
              visibleSchools.slice(0, 80).map((s) => {
                const ticked = selectedIds.has(s.id)
                const ov = overrides[String(s.id)] || {}
                return (
                  <tr key={s.id} className={ticked ? 'bg-blue-50/40' : 'hover:bg-slate-50'}>
                    <td className="px-3 py-2">
                      <input type="checkbox" checked={ticked} onChange={() => toggleTick(s.id)} className="cursor-pointer" />
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-900">{s.name}</div>
                      <div className="text-[11px] text-slate-500">{s.city}, {s.state} · {s.type}</div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                      {s.views} views · {s.reviews} reviews
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={ov.views ?? ''}
                        onChange={(e) => {
                          if (!selectedIds.has(s.id)) toggleTick(s.id)
                          setOverrides((prev) => ({
                            ...prev,
                            [String(s.id)]: { ...prev[String(s.id)], views: e.target.value },
                          }))
                        }}
                        placeholder={String(s.views)}
                        className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={ov.reviews ?? ''}
                        onChange={(e) => {
                          if (!selectedIds.has(s.id)) toggleTick(s.id)
                          setOverrides((prev) => ({
                            ...prev,
                            [String(s.id)]: { ...prev[String(s.id)], reviews: e.target.value },
                          }))
                        }}
                        placeholder={String(s.reviews)}
                        className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      {ticked && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleTick(s.id)
                            setOverrides((prev) => {
                              const next = { ...prev }
                              delete next[String(s.id)]
                              return next
                            })
                          }}
                          className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Use Real
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
