'use client'

import { useEffect, useState } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface CareerOpening {
  id: string
  title: string
  dept: string
  loc: string
  type: string
  desc: string
  active: boolean
}

interface CareerApplication {
  id: string
  name: string
  email: string
  phone?: string
  role: string
  experience?: string
  portfolioUrl?: string
  message?: string
  recipientEmail?: string
  submittedAt: string
}

export default function SuperAdminCareersPage() {
  const [tab, setTab] = useState<'openings' | 'applications'>('openings')
  const [openings, setOpenings] = useState<CareerOpening[]>([])
  const [applications, setApplications] = useState<CareerApplication[]>([])
  const [recipientEmail, setRecipientEmail] = useState('support@gurukulgateway.com')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Omit<CareerOpening, 'id'>>({
    title: '',
    dept: '',
    loc: '',
    type: 'Full-time',
    desc: '',
    active: true,
  })

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await api<{
        openings: CareerOpening[]
        recipientEmail: string
        applications: CareerApplication[]
      }>('/admin/site/careers')
      setOpenings(Array.isArray(res.openings) ? res.openings : [])
      setRecipientEmail(res.recipientEmail || 'support@gurukulgateway.com')
      setApplications(Array.isArray(res.applications) ? res.applications : [])
    } catch {
      notify('Could not load careers settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const saveAll = async (nextOpenings: CareerOpening[], nextEmail = recipientEmail) => {
    setSaving(true)
    try {
      await api('/admin/site/careers', 'POST', {
        openings: nextOpenings,
        recipientEmail: nextEmail.trim() || 'support@gurukulgateway.com',
      })
      notify('Saved careers configuration to database')
    } catch {
      notify('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!recipientEmail.trim()) return
    await saveAll(openings, recipientEmail)
  }

  const handleSaveOpening = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.title.trim()) return
    let next: CareerOpening[]
    if (editingId) {
      next = openings.map((o) => (o.id === editingId ? { ...draft, id: editingId } : o))
    } else {
      next = [{ ...draft, id: `career-${Date.now()}` }, ...openings]
    }
    setOpenings(next)
    setEditingId(null)
    setDraft({ title: '', dept: '', loc: '', type: 'Full-time', desc: '', active: true })
    await saveAll(next)
  }

  const startEdit = (o: CareerOpening) => {
    setEditingId(o.id)
    setDraft({
      title: o.title,
      dept: o.dept,
      loc: o.loc,
      type: o.type,
      desc: o.desc,
      active: o.active !== false,
    })
  }

  const toggleActive = async (id: string) => {
    const next = openings.map((o) => (o.id === id ? { ...o, active: !o.active } : o))
    setOpenings(next)
    await saveAll(next)
  }

  const deleteOpening = async (id: string) => {
    if (!confirm('Delete this career opening?')) return
    const next = openings.filter((o) => o.id !== id)
    setOpenings(next)
    await saveAll(next)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Careers & Hiring Manager"
        subtitle="Configure the Super Admin email that receives applications and manage open roles shown on /careers."
      />

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          {toast}
        </div>
      )}

      {/* Recipient Email Config */}
      <Card>
        <form onSubmit={handleSaveEmail} className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Career Applications Recipient Email (Super Admin Email)
            </label>
            <input
              type="email"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="careers@gurukulgateway.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-[#2563eb]"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              All candidate applications and direct email links on /careers will route to this email address.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60 cursor-pointer shrink-0"
          >
            {saving ? 'Saving...' : 'Save Recipient Email'}
          </button>
        </form>
      </Card>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('openings')}
          className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === 'openings'
              ? 'bg-[#0e1f4d] text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Career Openings ({openings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('applications')}
          className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === 'applications'
              ? 'bg-[#0e1f4d] text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Applications Received ({applications.length})
        </button>
      </div>

      {loading ? (
        <Card>
          <p className="py-8 text-center text-xs text-slate-500">Loading careers data...</p>
        </Card>
      ) : tab === 'openings' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create / Edit Opening Form */}
          <div className="lg:col-span-5">
          <Card>
            <h3 className="text-sm font-extrabold text-[#0e1f4d] mb-4">
              {editingId ? 'Edit Career Opening' : 'Add New Career Opening'}
            </h3>
            <form onSubmit={handleSaveOpening} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Role Title *</label>
                <input
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Admissions Counselor"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
                  <input
                    value={draft.dept}
                    onChange={(e) => setDraft({ ...draft, dept: e.target.value })}
                    placeholder="Advisory / Engineering"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Employment Type</label>
                  <select
                    value={draft.type}
                    onChange={(e) => setDraft({ ...draft, type: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Location</label>
                <input
                  value={draft.loc}
                  onChange={(e) => setDraft({ ...draft, loc: e.target.value })}
                  placeholder="Pune / Remote"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Role Description</label>
                <textarea
                  rows={3}
                  value={draft.desc}
                  onChange={(e) => setDraft({ ...draft, desc: e.target.value })}
                  placeholder="Responsibilities and qualifications..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                />
                Visible on public /careers page
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8] cursor-pointer"
                >
                  {editingId ? 'Update Role' : 'Add Role'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null)
                      setDraft({ title: '', dept: '', loc: '', type: 'Full-time', desc: '', active: true })
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </Card>
          </div>

          {/* Openings List */}
          <div className="lg:col-span-7 space-y-3">
            {openings.length === 0 ? (
              <Card>
                <p className="py-6 text-center text-xs text-slate-500">
                  No career openings added yet. Use the form to create one.
                </p>
              </Card>
            ) : (
              openings.map((o) => (
                <Card key={o.id}>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-extrabold text-[#0e1f4d]">{o.title}</h4>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            o.active !== false
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {o.active !== false ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {o.dept} • {o.loc} • {o.type}
                      </p>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">{o.desc}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleActive(o.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {o.active !== false ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(o)}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563eb] hover:bg-blue-100 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOpening(o.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.length === 0 ? (
            <Card>
              <p className="py-8 text-center text-xs text-slate-500">
                No career applications received yet.
              </p>
            </Card>
          ) : (
            applications.map((app) => (
              <Card key={app.id}>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-sm font-extrabold text-[#0e1f4d]">
                      {app.name}{' '}
                      <span className="font-semibold text-[#2563eb]">({app.role})</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {app.email} {app.phone ? `• ${app.phone}` : ''}{' '}
                      {app.experience ? `• Exp: ${app.experience}` : ''}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(app.submittedAt).toLocaleString()}
                  </span>
                </div>
                {app.portfolioUrl && (
                  <p className="mt-2 text-xs">
                    <span className="font-bold text-slate-600">Resume / Link: </span>
                    <a
                      href={app.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2563eb] hover:underline"
                    >
                      {app.portfolioUrl} ↗
                    </a>
                  </p>
                )}
                {app.message && (
                  <p className="mt-2 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {app.message}
                  </p>
                )}
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  )
}
