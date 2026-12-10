'use client'

import { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

const SCHOOL_TYPES = ['Boarding School', 'Day School', 'Play School']

export default function RankSchoolsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [draftRanks, setDraftRanks] = useState<Record<number, string>>({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (typeFilter) params.set('type', typeFilter)
      if (q.trim()) params.set('q', q.trim())
      const r = await api<{ data: any[] }>(`/super-admin/rank-schools?${params.toString()}`)
      const list = r.data || []
      setRows(list)
      const map: Record<number, string> = {}
      list.forEach((s) => {
        map[s.id] = s.manualRank ? String(s.manualRank) : ''
      })
      setDraftRanks(map)
    } finally {
      setLoading(false)
    }
  }, [typeFilter, q])

  useEffect(() => {
    void load()
  }, [load])

  const [err, setErr] = useState('')

  const saveRow = async (s: any, overrides?: Record<string, any>) => {
    setMsg('')
    setErr('')
    const mr = overrides && 'manualRank' in overrides ? overrides.manualRank : draftRanks[s.id]
    try {
      await api('/super-admin/rank-schools', 'POST', {
        id: s.id,
        manualRank: mr ? Number(mr) : null,
        pinRecommended: overrides?.pinRecommended ?? s.pinRecommended,
        partner: overrides?.partner ?? s.partner,
      })
      setMsg(`Updated rank for ${s.name}.`)
      await load()
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Could not update rank.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Rank Schools (Boarding · Day · Play Schools)</h1>
          <p className="text-xs text-slate-500">Assign manual display priority ranks, Recommended pins, and Partner status across Boarding, Day, and Play schools.</p>
        </div>
        <DataActionsBar rows={rows} filename="gurukul_school_rankings" title="School Rankings" onRefresh={() => void load()} sqlScope="schools" />
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">{err}</div>}

      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search school, city, state..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs w-64" />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All School Types (Boarding / Day / Play)</option>
          {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">School</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">City / State</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Manual Rank (#)</th>
              <th className="px-4 py-3">Badges</th>
              <th className="px-4 py-3 text-right">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Loading schools...</td></tr>
            ) : rows.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900">{s.name}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">{s.type}</span></td>
                <td className="px-4 py-3 text-slate-600">{s.city}, {s.state}</td>
                <td className="px-4 py-3 text-amber-600 font-semibold">{s.rating || 0} ★ ({s.reviews || 0})</td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={1}
                    placeholder="Auto"
                    value={draftRanks[s.id] ?? ''}
                    onChange={(e) => setDraftRanks((prev) => ({ ...prev, [s.id]: e.target.value }))}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                  />
                </td>
                <td className="px-4 py-3 space-x-1.5 whitespace-nowrap">
                  <button type="button" onClick={() => void saveRow(s, { pinRecommended: !s.pinRecommended })} className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${s.pinRecommended ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {s.pinRecommended ? '★ Pinned' : 'Pin'}
                  </button>
                  <button type="button" onClick={() => void saveRow(s, { partner: !s.partner })} className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${s.partner ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {s.partner ? 'Partner' : 'Non-Partner'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button type="button" onClick={() => void saveRow(s)} className="px-3 py-1 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 cursor-pointer">
                    Save Rank
                  </button>
                  {(s.manualRank || s.pinRecommended) && (
                    <button
                      type="button"
                      onClick={() => void saveRow(s, { manualRank: null, pinRecommended: false })}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer"
                    >
                      Remove Rank
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
