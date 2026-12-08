'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

const SCHOOL_TYPES = ['Boarding School', 'Day School', 'Play School']
const STAGES = [
  { id: 'fresh_client', label: 'Fresh Client' },
  { id: 'not_responding', label: 'Not Responding' },
  { id: 'proposal_sent', label: 'Proposal Sent' },
  { id: 'positive_call', label: 'Positive Call' },
  { id: 'hot_call', label: 'Hot Call' },
  { id: 'converted', label: 'Converted' },
  { id: 'with_client', label: 'With Client' },
]

export default function BdmLeadsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    schoolName: '',
    schoolType: 'Boarding School',
    contactName: '',
    phone: '',
    email: '',
    city: '',
    state: '',
    stage: 'fresh_client',
    assignedTo: '',
    notes: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (typeFilter) params.set('schoolType', typeFilter)
      if (stageFilter) params.set('stage', stageFilter)
      if (q.trim()) params.set('q', q.trim())
      const r = await api<{ data: any[] }>(`/super-admin/bdm-leads?${params.toString()}`)
      setRows(r.data || [])
    } catch (e: any) {
      setErr(e?.message || 'Failed to load BDM leads')
    } finally {
      setLoading(false)
    }
  }, [typeFilter, stageFilter, q])

  useEffect(() => {
    void load()
  }, [load])

  const resetForm = () => {
    setEditingId(null)
    setForm({
      schoolName: '',
      schoolType: 'Boarding School',
      contactName: '',
      phone: '',
      email: '',
      city: '',
      state: '',
      stage: 'fresh_client',
      assignedTo: '',
      notes: '',
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    try {
      if (editingId) {
        await api(`/super-admin/bdm-leads/${editingId}`, 'PATCH', form)
        setMsg('BDM lead updated.')
      } else {
        await api('/super-admin/bdm-leads', 'POST', form)
        setMsg('BDM lead added.')
      }
      resetForm()
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Could not save BDM lead')
    }
  }

  const quickStage = async (id: string, stage: string) => {
    try {
      await api(`/super-admin/bdm-leads/${id}`, 'PATCH', { stage })
      await load()
    } catch {}
  }

  const toggleActive = async (r: any) => {
    try {
      await api(`/super-admin/bdm-leads/${r.id}`, 'PATCH', { isActive: !r.isActive })
      setMsg(`${r.schoolName} ${!r.isActive ? 'activated' : 'deactivated'}.`)
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Failed to update')
    }
  }

  const handleDelete = async (r: any) => {
    if (!confirm(`Delete BDM lead "${r.schoolName}"?`)) return
    try {
      await api(`/super-admin/bdm-leads/${r.id}`, 'DELETE')
      setMsg(`Deleted ${r.schoolName}.`)
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Delete failed')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">BDM Lead Generation (Boarding · Day · Play Schools)</h1>
          <p className="text-xs text-slate-500">B2B school onboarding and subscription sales pipeline across Boarding, Day, and Play schools.</p>
        </div>
        <DataActionsBar rows={rows} filename="gurukul_bdm_leads" title="BDM Lead Generation" onRefresh={() => void load()} sqlScope="bdm" />
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">{err}</div>}

      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">{editingId ? 'Edit BDM Lead' : 'Add New B2B School Lead'}</h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-500 underline cursor-pointer">Cancel</button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input required placeholder="School Name *" value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <select value={form.schoolType} onChange={(e) => setForm({ ...form, schoolType: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
            {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input placeholder="Contact Person" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
            {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <input placeholder="Assigned BDM" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="lg:col-span-3 rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        </div>
        <button type="submit" className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
          {editingId ? 'Update BDM Lead' : 'Add BDM Lead'}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search school, contact, city..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs w-60" />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All School Types (Boarding / Day / Play)</option>
          {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All Stages</option>
          {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">School &amp; Category</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading BDM leads...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No BDM leads found.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{r.schoolName}</div>
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">{r.schoolType}</span>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  <div>{r.contactName || '—'}</div>
                  <div className="text-[11px] text-slate-500">{r.phone} {r.email ? `· ${r.email}` : ''}</div>
                </td>
                <td className="px-4 py-3 text-slate-600">{[r.city, r.state].filter(Boolean).join(', ') || '—'}</td>
                <td className="px-4 py-3">
                  <select value={r.stage} onChange={(e) => void quickStage(r.id, e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]">
                    {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {r.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button type="button" onClick={() => { setEditingId(r.id); setForm({ schoolName: r.schoolName, schoolType: r.schoolType, contactName: r.contactName, phone: r.phone, email: r.email, city: r.city, state: r.state, stage: r.stage, assignedTo: r.assignedTo, notes: r.notes }) }} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer">Edit</button>
                  <button type="button" onClick={() => void toggleActive(r)} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer">{r.isActive ? 'Deactivate' : 'Activate'}</button>
                  <button type="button" onClick={() => void handleDelete(r)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
