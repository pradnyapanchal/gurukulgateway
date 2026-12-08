'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

const SCHOOL_TYPES = ['Boarding School', 'Day School', 'Play School']
const STAGES = ['new', 'contacted', 'qualified', 'visit_scheduled', 'application_submitted', 'admitted', 'lost']

export default function CounsellorLeadsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [staff, setStaff] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    parentName: '',
    phone: '',
    email: '',
    childName: '',
    classApplying: '',
    message: '',
    stage: 'new',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (typeFilter) params.set('schoolType', typeFilter)
      if (stageFilter) params.set('stage', stageFilter)
      if (q.trim()) params.set('q', q.trim())
      const r = await api<{ data: any[]; staff?: any[] }>(`/super-admin/counsellor-leads?${params.toString()}`)
      setRows(r.data || [])
      setStaff(r.staff || [])
    } catch (e: any) {
      setErr(e?.message || 'Failed to load counsellor leads')
    } finally {
      setLoading(false)
    }
  }, [typeFilter, stageFilter, q])

  useEffect(() => {
    void load()
  }, [load])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    try {
      await api('/super-admin/counsellor-leads', 'POST', form)
      setForm({ parentName: '', phone: '', email: '', childName: '', classApplying: '', message: '', stage: 'new' })
      setMsg('Counsellor lead added & bell notified.')
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Failed to add lead')
    }
  }

  const updateLead = async (id: string, patch: Record<string, any>) => {
    try {
      await api(`/super-admin/counsellor-leads/${id}`, 'PATCH', patch)
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Update failed')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this counsellor lead permanently?')) return
    try {
      await api(`/super-admin/counsellor-leads/${id}`, 'DELETE')
      setMsg('Counsellor lead deleted.')
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Delete failed')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Counsellor Lead CRM (Boarding · Day · Play Schools)</h1>
          <p className="text-xs text-slate-500">Assign parent/student leads to counsellors, schedule follow-ups, and track admissions across all school types.</p>
        </div>
        <DataActionsBar rows={rows} filename="gurukul_counsellor_leads" title="Counsellor Lead CRM" onRefresh={() => void load()} sqlScope="leads" />
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">{err}</div>}

      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
        <h2 className="text-sm font-bold text-slate-800">Add Counsellor Lead</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input required placeholder="Parent / Student Name *" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Child Name" value={form.childName} onChange={(e) => setForm({ ...form, childName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Class Applying (e.g. Class 5, Nursery)" value={form.classApplying} onChange={(e) => setForm({ ...form, classApplying: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Counselling Notes" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        </div>
        <button type="submit" className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
          Add Counsellor Lead
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search parent, child, school, phone..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs w-64" />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All School Types (Boarding / Day / Play)</option>
          {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All Stages</option>
          {STAGES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">Parent &amp; Student</th>
              <th className="px-4 py-3">School &amp; Type</th>
              <th className="px-4 py-3">Assigned Counsellor</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading counsellor leads...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No leads found.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{r.parentName} {r.childName ? `(${r.childName})` : ''}</div>
                  <div className="text-[11px] text-slate-500">{r.phone} {r.email ? `· ${r.email}` : ''} {r.classApplying ? `· ${r.classApplying}` : ''}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-800">{r.schoolName || '—'}</div>
                  {r.schoolType && <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">{r.schoolType}</span>}
                </td>
                <td className="px-4 py-3">
                  <select value={r.assignedToId || ''} onChange={(e) => void updateLead(r.id, { assignedToId: e.target.value || null })} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]">
                    <option value="">Unassigned</option>
                    {staff.map((u) => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select value={r.stage} onChange={(e) => void updateLead(r.id, { stage: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]">
                    {STAGES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {r.isActive ? 'Active' : 'Archived'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button type="button" onClick={() => void updateLead(r.id, { isActive: !r.isActive })} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer">
                    {r.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button type="button" onClick={() => void handleDelete(r.id)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
