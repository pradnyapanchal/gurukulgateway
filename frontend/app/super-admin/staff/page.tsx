'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

const PERMISSION_OPTIONS = [
  { id: '/super-admin', label: 'Dashboard' },
  { id: '/super-admin/submissions', label: 'Approvals & Edits' },
  { id: '/super-admin/school-registrations', label: 'Registrations & Claims' },
  { id: '/super-admin/review-queue', label: 'Data Review Queue' },
  { id: '/super-admin/photos', label: 'Photos & Media' },
  { id: '/super-admin/reviews', label: 'Reviews' },
  { id: '/super-admin/schools', label: 'Schools Directory' },
  { id: '/super-admin/all-schools', label: 'All Data (Incl. Hidden)' },
  { id: '/super-admin/rank-schools', label: 'Rank Schools' },
  { id: '/super-admin/owners', label: 'Owners' },
  { id: '/super-admin/users', label: 'Parents & Students' },
  { id: '/super-admin/support', label: 'Support Tickets' },
  { id: '/super-admin/enquiries', label: 'Parent Enquiries & Leads' },
  { id: '/super-admin/bdm-leads', label: 'BDM Lead Generation' },
  { id: '/super-admin/counsellor-leads', label: 'Counsellor Lead CRM' },
  { id: '/super-admin/admissions', label: 'Applications' },
  { id: '/super-admin/plans', label: 'Plans & Billing' },
  { id: '/super-admin/seo', label: 'Listing SEO' },
  { id: '/super-admin/seo-health', label: 'SEO Health & CWV' },
  { id: '/super-admin/notifications', label: 'Notification History' },
  { id: '/super-admin/email-templates', label: 'Email Templates & Logs' },
  { id: '/super-admin/homepage-brand', label: 'Homepage Brand & Banners' },
  { id: '/super-admin/audit', label: 'Audit Logs' },
]

export default function StaffRbacPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    staffRoleLabel: 'Operations Staff',
    permissions: [] as string[],
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api<{ data: any[] }>('/super-admin/staff')
      setRows(r.data || [])
    } catch (e: any) {
      setErr(e?.message || 'Failed to load staff')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const togglePerm = (id: string) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(id)
        ? prev.permissions.filter((p) => p !== id)
        : [...prev.permissions, id],
    }))
  }

  const resetForm = () => {
    setEditingId(null)
    setForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      staffRoleLabel: 'Operations Staff',
      permissions: [],
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    try {
      if (editingId) {
        await api(`/super-admin/staff/${editingId}`, 'PATCH', form)
        setMsg('Staff member updated.')
      } else {
        await api('/super-admin/staff', 'POST', form)
        setMsg('New staff member created.')
      }
      resetForm()
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Could not save staff member')
    }
  }

  const toggleStatus = async (r: any) => {
    setErr('')
    setMsg('')
    const nextStatus = r.status === 'active' ? 'suspended' : 'active'
    try {
      await api(`/super-admin/staff/${r.id}`, 'PATCH', { status: nextStatus })
      setMsg(`${r.email} ${nextStatus === 'active' ? 'activated' : 'deactivated'}.`)
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Failed to change status')
    }
  }

  const handleDelete = async (r: any) => {
    if (!confirm(`Permanently delete staff account ${r.email}?`)) return
    setErr('')
    setMsg('')
    try {
      await api(`/super-admin/staff/${r.id}`, 'DELETE')
      setMsg(`Deleted ${r.email}.`)
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Delete failed')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Staff &amp; Roles (RBAC)</h1>
          <p className="text-xs text-slate-500">Create internal Super Admin staff accounts and control exact sidebar section permissions. Leave permissions empty for full Super Admin access.</p>
        </div>
        <DataActionsBar rows={rows} filename="gurukul_admin_staff" title="Gurukul Admin Staff & RBAC" onRefresh={() => void load()} sqlScope="users" />
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">{err}</div>}

      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">{editingId ? 'Edit Staff Member' : 'Add Staff Member'}</h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input required placeholder="First Name *" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input required={!editingId} disabled={!!editingId} type="email" placeholder="Email Address *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-100" />
          <input placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input placeholder="Role Label (e.g. BDM Lead, SEO Editor)" value={form.staffRoleLabel} onChange={(e) => setForm({ ...form, staffRoleLabel: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          <input required={!editingId} type="password" placeholder={editingId ? 'New Password (optional)' : 'Password (min 8 chars) *'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-700 mb-2">Allowed Sections ({form.permissions.length === 0 ? 'All Sections — Full Root Access' : `${form.permissions.length} selected`})</p>
          <div className="flex flex-wrap gap-1.5">
            {PERMISSION_OPTIONS.map((p) => {
              const on = form.permissions.includes(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePerm(p.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition ${
                    on ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {on ? '✓ ' : ''}{p.label}
                </button>
              )
            })}
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
          {editingId ? 'Update Staff Account' : 'Create Staff Account'}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">Staff Member</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Permissions</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Loading staff...</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{r.firstName} {r.lastName}</div>
                  <div className="text-[11px] text-slate-500">{r.email} {r.phone ? `· ${r.phone}` : ''}</div>
                </td>
                <td className="px-4 py-3 text-slate-700">{r.staffRoleLabel}</td>
                <td className="px-4 py-3 text-slate-600">
                  {r.isSuperRoot ? <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">Full Access</span> : `${r.permissions?.length || 0} section(s)`}
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(r.id)
                      setForm({
                        firstName: r.firstName || '',
                        lastName: r.lastName || '',
                        email: r.email || '',
                        phone: r.phone || '',
                        password: '',
                        staffRoleLabel: r.staffRoleLabel || '',
                        permissions: r.permissions || [],
                      })
                    }}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleStatus(r)}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer"
                  >
                    {r.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(r)}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer"
                  >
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
