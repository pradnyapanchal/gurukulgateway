'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

const SCHOOL_TYPES = ['Boarding School', 'Day School', 'Play School']
const STATUSES = ['approved', 'published', 'pending', 'draft', 'hidden', 'suspended', 'archived', 'rejected', 'info_requested']

export default function AllSchoolsFullDataPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (typeFilter) params.set('type', typeFilter)
      if (statusFilter) params.set('status', statusFilter)
      if (q.trim()) params.set('q', q.trim())
      const r = await api<{ data: any[] }>(`/super-admin/schools-all?${params.toString()}`)
      setRows(r.data || [])
    } finally {
      setLoading(false)
    }
  }, [typeFilter, statusFilter, q])

  useEffect(() => {
    void load()
  }, [load])

  const doAction = async (s: any, action: 'activate' | 'deactivate' | 'suspend' | 'archive' | 'verify') => {
    setMsg('')
    await api(`/super-admin/schools-all/${s.id}/action`, 'POST', { action })
    setMsg(`${s.name}: ${action} completed.`)
    await load()
  }

  const doDelete = async (s: any) => {
    if (!confirm(`Permanently DELETE "${s.name}"? This cannot be undone.`)) return
    await api(`/super-admin/schools-all/${s.id}/action`, 'DELETE')
    setMsg(`Deleted "${s.name}".`)
    await load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">All Schools Data (Incl. Hidden &amp; Drafts)</h1>
          <p className="text-xs text-slate-500">Full database view across Boarding, Day, and Play schools including hidden, draft, suspended, and archived listings.</p>
        </div>
        <DataActionsBar rows={rows} filename="gurukul_all_schools_full" title="All Schools Full Data" onRefresh={() => void load()} sqlScope="schools" />
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}

      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, slug, city, state..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs w-64" />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All School Types (Boarding / Day / Play)</option>
          {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All Statuses</option>
          {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">ID / School</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3 text-right">Actions (Activate · Deactivate · Delete)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading all schools...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No schools matched.</td></tr>
            ) : rows.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">#{s.id} · {s.name}</div>
                  <div className="text-[11px] text-slate-500">/{s.slug}</div>
                </td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">{s.type}</span></td>
                <td className="px-4 py-3 text-slate-600">{s.city}, {s.state}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${['approved', 'published'].includes(s.status) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                    {s.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500 text-[11px]">{s.ownerEmail || 'Unclaimed'}</td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <Link href={`/super-admin/schools/${s.id}`} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200">Edit</Link>
                  {['approved', 'published'].includes(s.status) ? (
                    <button type="button" onClick={() => void doAction(s, 'deactivate')} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer">Deactivate</button>
                  ) : (
                    <button type="button" onClick={() => void doAction(s, 'activate')} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100 cursor-pointer">Activate</button>
                  )}
                  <button type="button" onClick={() => void doAction(s, 'suspend')} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 cursor-pointer">Suspend</button>
                  <button type="button" onClick={() => void doDelete(s)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
