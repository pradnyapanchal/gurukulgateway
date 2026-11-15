'use client'

import { useState, useEffect } from 'react'
import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface PlanItem {
  id: string
  code: string
  name: string
  price: number
  currency: string
  durationDays: number
  description: string
  features: Record<string, boolean>
  limits: Record<string, number>
  visibleFields: string[]
  active: boolean
  sortOrder: number
  schoolsCount: number
}

const AVAILABLE_FIELDS = [
  { key: 'student_name', label: 'Student Name' },
  { key: 'parent_name', label: 'Parent Name' },
  { key: 'country', label: 'Country' },
  { key: 'city', label: 'City' },
  { key: 'boarding_type', label: 'Boarding Type' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'email', label: 'Email Address' },
  { key: 'message', label: 'Parent Message' },
  { key: 'address', label: 'Full Address' },
]

export default function SuperAdminPlansPage() {
  const [plans, setPlans] = useState<PlanItem[]>([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [editingPlan, setEditingPlan] = useState<Partial<PlanItem> | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [busy, setBusy] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const loadPlans = () => {
    setLoading(true)
    api<{ data: PlanItem[] }>('/super-admin/plans')
      .then((res) => {
        const raw = res?.data || (Array.isArray(res) ? res : [])
        setPlans(Array.isArray(raw) ? raw : [])
      })
      .catch(() => {
        // Fallback default plans
        setPlans([
          {
            id: '1',
            code: 'free',
            name: 'Free Starter',
            price: 0,
            currency: 'INR',
            durationDays: 0,
            description: 'Standard directory presence with essential 5-field student interest data.',
            features: { see_contacts: false, reply_tools: false, csv_export: false, team_members: false, full_reports: false },
            limits: { team_seats: 1, leads_per_month: 10, export_row_cap: 0 },
            visibleFields: ['student_name', 'parent_name', 'country', 'city', 'boarding_type'],
            active: true,
            sortOrder: 0,
            schoolsCount: 42,
          },
          {
            id: '2',
            code: 'paid',
            name: 'Paid Growth',
            price: 4999,
            currency: 'INR',
            durationDays: 365,
            description: 'Full contact unmasking, direct calling, WhatsApp reply templates, and monthly reports.',
            features: { see_contacts: true, reply_tools: true, csv_export: true, team_members: true, full_reports: true },
            limits: { team_seats: 5, leads_per_month: 50, export_row_cap: 1000 },
            visibleFields: ['all'],
            active: true,
            sortOrder: 1,
            schoolsCount: 6,
          },
          {
            id: '3',
            code: 'enterprise',
            name: 'Paid Enterprise',
            price: 14999,
            currency: 'INR',
            durationDays: 365,
            description: 'Unlimited lead unlocking, multi-staff team seats, priority search placement, and advanced analytics.',
            features: { see_contacts: true, reply_tools: true, csv_export: true, team_members: true, full_reports: true },
            limits: { team_seats: 20, leads_per_month: -1, export_row_cap: 10000 },
            visibleFields: ['all'],
            active: true,
            sortOrder: 2,
            schoolsCount: 2,
          },
        ])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadPlans()
  }, [])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  const handleOpenEdit = (plan: PlanItem) => {
    setIsNew(false)
    setEditingPlan({ ...plan })
  }

  const handleOpenCreate = () => {
    setIsNew(true)
    setEditingPlan({
      code: '',
      name: '',
      price: 2999,
      currency: 'INR',
      durationDays: 365,
      description: '',
      features: { see_contacts: true, reply_tools: true, csv_export: true, team_members: true, full_reports: true },
      limits: { team_seats: 3, leads_per_month: 25, export_row_cap: 500 },
      visibleFields: ['all'],
      active: true,
      sortOrder: plans.length,
      schoolsCount: 0,
    })
  }

  const handlePreSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPlan?.name || !editingPlan?.code) {
      alert('Plan code and name are required.')
      return
    }
    if (!isNew && (editingPlan.schoolsCount ?? 0) > 0) {
      setShowConfirm(true)
    } else {
      executeSave()
    }
  }

  const executeSave = async () => {
    setShowConfirm(false)
    if (!editingPlan) return
    setBusy(true)
    try {
      if (isNew) {
        await api('/super-admin/plans', 'POST', editingPlan)
        notify(`New plan "${editingPlan.name}" created successfully.`)
      } else {
        await api(`/super-admin/plans/${editingPlan.code || editingPlan.id}`, 'PUT', editingPlan)
        notify(`Plan "${editingPlan.name}" updated successfully.`)
      }
      setEditingPlan(null)
      loadPlans()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save plan')
    } finally {
      setBusy(false)
    }
  }

  const handleToggleField = (fieldKey: string) => {
    if (!editingPlan) return
    let current = editingPlan.visibleFields || []
    if (current.includes('all')) {
      current = ['student_name', 'parent_name', 'country', 'city', 'boarding_type', 'phone', 'email', 'message', 'address']
    }
    const updated = current.includes(fieldKey)
      ? current.filter((k) => k !== fieldKey)
      : [...current, fieldKey]
    setEditingPlan({ ...editingPlan, visibleFields: updated })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Plans & Pricing Manager"
          subtitle="Configure Free and Paid tiers, contact unmasking rules, visible lead fields, and limits."
        />
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
        >
          + Create New Plan
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Plans List Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/75 uppercase tracking-wider text-[11px] font-bold text-slate-500">
              <tr>
                <th className="py-3 px-4">Plan Name & Code</th>
                <th className="py-3 px-4">Price / Duration</th>
                <th className="py-3 px-4">Active Schools</th>
                <th className="py-3 px-4">Contact Unmasking</th>
                <th className="py-3 px-4">Lead Limits</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    Loading subscription plans...
                  </td>
                </tr>
              ) : plans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    No plans found.
                  </td>
                </tr>
              ) : (
                plans.map((p) => (
                  <tr key={p.code} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 text-sm">{p.name}</p>
                      <code className="text-[10px] text-slate-500 font-mono">code: {p.code}</code>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900">
                        {p.price === 0 ? 'Free' : `₹${p.price.toLocaleString('en-IN')}`}
                      </span>
                      <span className="text-slate-500 block text-[11px]">
                        {p.durationDays === 0 ? 'Ongoing / Lifetime' : `${p.durationDays} Days (Yearly)`}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                        🏛️ {p.schoolsCount} schools
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {p.features?.see_contacts ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          ✓ Full Contacts Unmasked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                          🔒 5-Field Masked View
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.limits?.leads_per_month === -1
                        ? 'Unlimited leads'
                        : `${p.limits?.leads_per_month || 10} leads / mo`}
                      <span className="block text-[11px] text-slate-400">
                        {p.limits?.team_seats || 1} team seat(s)
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge value={p.active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(p)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:border-blue-400 hover:text-blue-600 transition"
                      >
                        Edit Plan
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Edit / Create Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  {isNew ? 'Create New Plan' : `Edit Plan: ${editingPlan.name}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Changes take effect immediately and dynamically enforce lead masking across all subscribed schools.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="text-slate-400 hover:text-slate-600 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePreSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Plan Name *</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.name || ''}
                    onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                    placeholder="e.g. Paid Growth"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Plan Code (Key) *</label>
                  <input
                    type="text"
                    required
                    disabled={!isNew || editingPlan.code === 'free'}
                    value={editingPlan.code || ''}
                    onChange={(e) => setEditingPlan({ ...editingPlan, code: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-mono disabled:bg-slate-100"
                    placeholder="e.g. paid_growth"
                  />
                  {editingPlan.code === 'free' && (
                    <span className="text-[10px] text-slate-400 italic">The "free" plan code is permanent.</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Price (₹ INR) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    disabled={editingPlan.code === 'free'}
                    value={editingPlan.price ?? 0}
                    onChange={(e) => setEditingPlan({ ...editingPlan, price: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Duration (Days)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingPlan.durationDays ?? 365}
                    onChange={(e) => setEditingPlan({ ...editingPlan, durationDays: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                    placeholder="365 for 1 Year, 0 for Ongoing"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={editingPlan.sortOrder ?? 0}
                    onChange={(e) => setEditingPlan({ ...editingPlan, sortOrder: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Description (Shown on Owner Pricing)</label>
                <textarea
                  rows={2}
                  value={editingPlan.description || ''}
                  onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                  placeholder="Summary of advantages and lead access..."
                />
              </div>

              {/* Feature Switches */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Features & Permissions</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer bg-white p-2 rounded-xl border border-slate-200">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPlan.features?.see_contacts)}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          features: { ...editingPlan.features, see_contacts: e.target.checked },
                        })
                      }
                      className="rounded"
                    />
                    <span className="font-semibold text-slate-800">Unmask Phone & Email Contacts</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer bg-white p-2 rounded-xl border border-slate-200">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPlan.features?.reply_tools)}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          features: { ...editingPlan.features, reply_tools: e.target.checked },
                        })
                      }
                      className="rounded"
                    />
                    <span className="font-semibold text-slate-800">Direct WhatsApp / Email Reply</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer bg-white p-2 rounded-xl border border-slate-200">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPlan.features?.csv_export)}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          features: { ...editingPlan.features, csv_export: e.target.checked },
                        })
                      }
                      className="rounded"
                    />
                    <span className="font-semibold text-slate-800">Export Leads to CSV</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer bg-white p-2 rounded-xl border border-slate-200">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPlan.features?.full_reports)}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          features: { ...editingPlan.features, full_reports: e.target.checked },
                        })
                      }
                      className="rounded"
                    />
                    <span className="font-semibold text-slate-800">Full Lead Conversion Reports</span>
                  </label>
                </div>
              </div>

              {/* Limits */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Leads Allowance / Month (-1 = Unlimited)</label>
                  <input
                    type="number"
                    value={editingPlan.limits?.leads_per_month ?? 50}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        limits: { ...editingPlan.limits, leads_per_month: Number(e.target.value) },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Staff / Team Seats</label>
                  <input
                    type="number"
                    min={1}
                    value={editingPlan.limits?.team_seats ?? 5}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        limits: { ...editingPlan.limits, team_seats: Number(e.target.value) },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                  />
                </div>
              </div>

              {/* Visible Fields Checklist */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                    Visible Fields on Leads (Masking Rule)
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingPlan({
                        ...editingPlan,
                        visibleFields: editingPlan.visibleFields?.includes('all')
                          ? ['student_name', 'parent_name', 'country', 'city', 'boarding_type']
                          : ['all'],
                      })
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    {editingPlan.visibleFields?.includes('all') ? 'Customize fields' : 'Select all fields'}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AVAILABLE_FIELDS.map((f) => {
                    const isChecked =
                      editingPlan.visibleFields?.includes('all') ||
                      editingPlan.visibleFields?.includes(f.key)
                    return (
                      <label
                        key={f.key}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                          isChecked ? 'bg-blue-50 border-blue-200 text-blue-900 font-semibold' : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(isChecked)}
                          onChange={() => handleToggleField(f.key)}
                        />
                        <span>{f.label}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={editingPlan.code === 'free'}
                    checked={Boolean(editingPlan.active)}
                    onChange={(e) => setEditingPlan({ ...editingPlan, active: e.target.checked })}
                  />
                  <span>Plan is active and available to assign</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#2563eb] px-5 py-2 font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save Plan Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h4 className="text-base font-bold text-slate-900">⚠️ Confirm Plan Update</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              This update will immediately affect <strong>{editingPlan?.schoolsCount} active schools</strong> currently
              subscribed to <strong>{editingPlan?.name}</strong>. Their visible lead fields and limits will synchronize
              instantly.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={executeSave}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Yes, Update All {editingPlan?.schoolsCount} Schools
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
