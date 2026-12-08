'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

const SCHOOL_TYPES = ['Boarding School', 'Day School', 'Play School']

export default function DataReviewQueuePage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = typeFilter ? `?type=${encodeURIComponent(typeFilter)}` : ''
      const r = await api<{ data: any[] }>(`/super-admin/review-queue${qs}`)
      setRows(r.data || [])
    } finally {
      setLoading(false)
    }
  }, [typeFilter])

  useEffect(() => {
    void load()
  }, [load])

  const act = async (s: any, action: 'activate' | 'deactivate') => {
    await api(`/super-admin/schools-all/${s.id}/action`, 'POST', { action })
    setMsg(`${s.name} updated (${action}).`)
    await load()
  }

  const del = async (s: any) => {
    if (!confirm(`Delete flagged school "${s.name}"?`)) return
    await api(`/super-admin/schools-all/${s.id}/action`, 'DELETE')
    setMsg(`Deleted ${s.name}.`)
    await load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Review Queue ({rows.length})</h1>
          <p className="text-xs text-slate-500">Flagged Boarding, Day, and Play schools missing fee structures, descriptions, cover photos, or contact details.</p>
        </div>
        <DataActionsBar rows={rows} filename="gurukul_data_review_queue" title="Data Review Queue" onRefresh={() => void load()} />
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}

      <div className="flex items-center gap-2">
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
              <th className="px-4 py-3">Data Warnings</th>
              <th className="px-4 py-3">Completeness</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Scanning schools...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-emerald-600 font-semibold">All schools passed quality checks!</td></tr>
            ) : rows.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{s.name}</div>
                  <div className="text-[11px] text-slate-500">{s.city}, {s.state} · {s.status}</div>
                </td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">{s.type}</span></td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(s.warnings || []).map((w: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-medium">{w}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 font-bold text-slate-700">{s.completeness}%</td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <Link href={`/super-admin/schools/${s.id}`} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100">Fix / Edit</Link>
                  <button type="button" onClick={() => void act(s, 'activate')} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100 cursor-pointer">Approve</button>
                  <button type="button" onClick={() => void act(s, 'deactivate')} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer">Hide</button>
                  <button type="button" onClick={() => void del(s)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
