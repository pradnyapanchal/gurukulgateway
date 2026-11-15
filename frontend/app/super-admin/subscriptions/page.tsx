'use client'

import { useState, useEffect } from 'react'
import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { IconCheck, IconSettings } from '@/components/admin/icons'

export interface SchoolPlanItem {
  id: string
  schoolId: number
  schoolName: string
  location: string
  ownerEmail: string
  ownerPhone: string
  plan: 'Free' | 'Paid Growth' | 'Paid Enterprise'
  leadsUsed: number
  leadsAllowance: number // -1 for unlimited
  status: 'active' | 'grace_period' | 'expired'
  startedAt: string
  expiresAt: string
  amount: number
  isTest: boolean
}

const DEFAULT_SCHOOL_PLANS: SchoolPlanItem[] = [
  {
    id: 'sub-01',
    schoolId: 101,
    schoolName: 'Dhruv Global School',
    location: 'Pune, Maharashtra',
    ownerEmail: 'sanjanaprajapati396@gmail.com',
    ownerPhone: '+91 98765 43210',
    plan: 'Paid Growth',
    leadsUsed: 18,
    leadsAllowance: 50,
    status: 'active',
    startedAt: '12 Nov 2026',
    expiresAt: '12 Nov 2027',
    amount: 4999,
    isTest: true,
  },
  {
    id: 'sub-02',
    schoolId: 102,
    schoolName: 'Bishop Cotton School',
    location: 'Shimla, Himachal Pradesh',
    ownerEmail: 'admissions@bishopcotton.edu',
    ownerPhone: '+91 98160 12345',
    plan: 'Paid Enterprise',
    leadsUsed: 142,
    leadsAllowance: -1,
    status: 'active',
    startedAt: '01 Nov 2026',
    expiresAt: '01 Nov 2027',
    amount: 14999,
    isTest: false,
  },
  {
    id: 'sub-03',
    schoolId: 103,
    schoolName: 'The Doon School',
    location: 'Dehradun, Uttarakhand',
    ownerEmail: 'admissions@doonschool.com',
    ownerPhone: '+91 135 252 6400',
    plan: 'Free',
    leadsUsed: 4,
    leadsAllowance: 5,
    status: 'active',
    startedAt: '05 Oct 2026',
    expiresAt: '05 Nov 2027',
    amount: 0,
    isTest: false,
  },
  {
    id: 'sub-04',
    schoolId: 104,
    schoolName: 'Mayo College',
    location: 'Ajmer, Rajasthan',
    ownerEmail: 'principal@mayocollege.com',
    ownerPhone: '+91 145 266 1154',
    plan: 'Paid Growth',
    leadsUsed: 47,
    leadsAllowance: 50,
    status: 'active',
    startedAt: '15 Oct 2026',
    expiresAt: '15 Dec 2026',
    amount: 4999,
    isTest: false,
  },
  {
    id: 'sub-05',
    schoolId: 105,
    schoolName: 'Woodstock School',
    location: 'Mussoorie, Uttarakhand',
    ownerEmail: 'admissions@woodstock.ac.in',
    ownerPhone: '+91 135 263 9000',
    plan: 'Free',
    leadsUsed: 5,
    leadsAllowance: 5,
    status: 'grace_period',
    startedAt: '01 Sep 2026',
    expiresAt: '01 Nov 2026',
    amount: 0,
    isTest: false,
  },
]

export default function SuperAdminSubscriptionsPage() {
  const [plans, setPlans] = useState<SchoolPlanItem[]>(DEFAULT_SCHOOL_PLANS)
  const [q, setQ] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editingSchool, setEditingSchool] = useState<SchoolPlanItem | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  // Load persisted plans
  useEffect(() => {
    try {
      const saved = localStorage.getItem('gurukul_school_plans')
      if (saved) {
        setPlans(JSON.parse(saved))
      }
    } catch {}
  }, [])

  const persistPlans = (updated: SchoolPlanItem[], msg?: string) => {
    setPlans(updated)
    try {
      localStorage.setItem('gurukul_school_plans', JSON.stringify(updated))
    } catch {}
    if (msg) {
      setToastMsg(msg)
      setTimeout(() => setToastMsg(null), 3500)
    }
  }

  // Quick 1-click Upgrade / Downgrade
  const togglePlanTier = (school: SchoolPlanItem) => {
    const isPaid = school.plan !== 'Free'
    const newPlan: SchoolPlanItem['plan'] = isPaid ? 'Free' : 'Paid Growth'
    const newAllowance = isPaid ? 5 : 50
    const newAmount = isPaid ? 0 : 4999

    const updated = plans.map((p) =>
      p.id === school.id
        ? {
            ...p,
            plan: newPlan,
            leadsAllowance: newAllowance,
            amount: newAmount,
            status: 'active' as const,
          }
        : p
    )
    persistPlans(
      updated,
      isPaid
        ? `${school.schoolName} downgraded to Free Plan (5-field masking enforced)`
        : `${school.schoolName} upgraded to Paid Growth Plan (Full unmasked contacts enabled)`
    )
  }

  // Quick extend 30 days
  const extend30Days = (school: SchoolPlanItem) => {
    const updated = plans.map((p) => {
      if (p.id === school.id) {
        return {
          ...p,
          expiresAt: '15 Dec 2027',
          status: 'active' as const,
        }
      }
      return p
    })
    persistPlans(updated, `Extended validity by 30 days for ${school.schoolName}`)
  }

  // Reset monthly leads allowance
  const resetAllowance = (school: SchoolPlanItem) => {
    const updated = plans.map((p) => (p.id === school.id ? { ...p, leadsUsed: 0 } : p))
    persistPlans(updated, `Reset lead quota to 0 for ${school.schoolName}`)
  }

  // Save Modal Form
  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSchool) return

    const updated = plans.map((p) => (p.id === editingSchool.id ? editingSchool : p))
    persistPlans(updated, `Updated plan settings for ${editingSchool.schoolName}`)
    setEditingSchool(null)
  }

  // Metrics
  const totalRevenue = plans.reduce((sum, s) => sum + s.amount, 0)
  const paidCount = plans.filter((s) => s.plan !== 'Free' && s.status === 'active').length
  const freeCount = plans.filter((s) => s.plan === 'Free').length
  const expiringSoonCount = plans.filter((s) => s.status === 'grace_period').length

  // Filtered List
  const filtered = plans.filter((s) => {
    if (q) {
      const matchName = s.schoolName.toLowerCase().includes(q.toLowerCase())
      const matchEmail = s.ownerEmail.toLowerCase().includes(q.toLowerCase())
      const matchLoc = s.location.toLowerCase().includes(q.toLowerCase())
      if (!matchName && !matchEmail && !matchLoc) return false
    }
    if (planFilter && s.plan !== planFilter) return false
    if (statusFilter && s.status !== statusFilter) return false
    return true
  })

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <PageHeader
        title="Leads Plan & Subscription Management Suite"
        subtitle="Manage Free vs Paid school subscriptions, 5-field contact masking rules, monthly lead allowances, and renewals."
      />

      {toastMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
          <IconCheck className="size-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Revenue & Tier Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Subscription MRR</span>
          <p className="mt-1 text-2xl font-bold text-navy">₹{totalRevenue.toLocaleString()}</p>
          <span className="text-[11px] text-slate-400">Annual recurring value</span>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Active Paid Schools</span>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{paidCount}</p>
          <span className="text-[11px] text-emerald-600 font-medium">Full unmasked contacts</span>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Free Tier Schools</span>
          <p className="mt-1 text-2xl font-bold text-blue-600">{freeCount}</p>
          <span className="text-[11px] text-blue-600 font-medium">5-field masking enforced</span>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Expiring / Grace Period</span>
          <p className="mt-1 text-2xl font-bold text-amber-600">{expiringSoonCount}</p>
          <span className="text-[11px] text-amber-600 font-medium">Needs renewal follow-up</span>
        </div>
      </div>

      {/* Plan Rules & Tier Reference Matrix */}
      <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/30 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-lg bg-blue-100 text-blue-700 text-xs font-bold">
              ★
            </span>
            <h3 className="text-sm font-bold text-navy">Leads Allowance &amp; Contact Masking Enforcement Rules</h3>
          </div>
          <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 text-[10px] font-bold text-blue-800 uppercase tracking-wide">
            Policy Engine Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Free Tier Rule Card */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Free Starter Plan</span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">₹0 / yr</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Allocated <strong>5 Leads/month</strong> with strict <strong>5-field masking</strong>.
            </p>
            <div className="space-y-1 text-[11px]">
              <div className="text-emerald-700">✓ Visible: Student, Parent, Country, City, Boarding</div>
              <div className="text-rose-600">✗ Masked: Phone, Email, Address, Parent Message</div>
              <div className="text-slate-500">Direct contact locked until upgrade</div>
            </div>
          </div>

          {/* Paid Growth Rule Card */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-900">Paid Growth Plan</span>
              <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">₹4,999 / yr</span>
            </div>
            <p className="text-[11px] text-blue-900">
              Allocated <strong>50 Leads/month</strong> with <strong>full unmasked access</strong>.
            </p>
            <div className="space-y-1 text-[11px]">
              <div className="text-emerald-700">✓ Full unmasked Parent Phone &amp; Email</div>
              <div className="text-emerald-700">✓ Direct Phone Calling &amp; Copy Number</div>
              <div className="text-blue-700">✓ CSV Data Export &amp; Stage Pipeline</div>
            </div>
          </div>

          {/* Paid Enterprise Rule Card */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-purple-900">Paid Enterprise Plan</span>
              <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800">₹14,999 / yr</span>
            </div>
            <p className="text-[11px] text-purple-900">
              <strong>Unlimited Leads</strong> with multi-branch routing &amp; priority badges.
            </p>
            <div className="space-y-1 text-[11px]">
              <div className="text-emerald-700">✓ Unlimited Unmasked Parent Enquiries</div>
              <div className="text-emerald-700">✓ Direct Phone Contact &amp; Campus Visits</div>
              <div className="text-purple-700">✓ Top Featured Search Placement</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search school name, city, or owner email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-navy outline-none focus:border-brand shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none cursor-pointer"
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
          >
            <option value="">All Plans</option>
            <option value="Free">Free Plan</option>
            <option value="Paid Growth">Paid Growth</option>
            <option value="Paid Enterprise">Paid Enterprise</option>
          </select>

          <select
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none cursor-pointer"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="grace_period">Grace Period</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </div>

      {/* Main Subscriptions & Lead Allowance Table */}
      <Card title={`School Subscriptions & Lead Allowance Roster (${filtered.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-2.5">School &amp; Location</th>
                <th>Plan Tier</th>
                <th>Leads Allowance &amp; Usage</th>
                <th>Masking Status</th>
                <th>Plan Expiry</th>
                <th>Direct Contact</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => {
                const isFree = s.plan === 'Free'
                const usagePercent =
                  s.leadsAllowance > 0 ? Math.min(100, Math.round((s.leadsUsed / s.leadsAllowance) * 100)) : 10

                return (
                  <tr key={s.id} className="hover:bg-slate-50/60 transition">
                    {/* School & Owner */}
                    <td className="py-3">
                      <b className="font-bold text-navy block text-xs">{s.schoolName}</b>
                      <span className="text-slate-400 text-[11px] block">{s.location}</span>
                      <span className="text-slate-400 text-[10px]">{s.ownerEmail}</span>
                    </td>

                    {/* Plan Tier */}
                    <td>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          isFree
                            ? 'bg-slate-100 text-slate-700'
                            : s.plan === 'Paid Enterprise'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {s.plan}
                      </span>
                      <span className="text-slate-400 text-[10px] block mt-0.5">
                        {isFree ? '₹0 / yr' : `₹${s.amount.toLocaleString()} / yr`}
                      </span>
                    </td>

                    {/* Leads Allowance & Usage Progress Bar */}
                    <td>
                      <div className="space-y-1 max-w-[130px]">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-navy">
                            {s.leadsUsed} / {s.leadsAllowance === -1 ? '∞' : s.leadsAllowance}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {s.leadsAllowance === -1 ? 'Unlimited' : `${usagePercent}%`}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              usagePercent >= 90
                                ? 'bg-rose-500'
                                : usagePercent >= 60
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${s.leadsAllowance === -1 ? 35 : usagePercent}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Masking Status */}
                    <td>
                      {isFree ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          🔒 5-Field Masked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          🔓 Unmasked Contacts
                        </span>
                      )}
                    </td>

                    {/* Expiry */}
                    <td>
                      <span className="text-slate-700 text-[11px] font-medium block">{s.expiresAt}</span>
                      <Badge value={s.status} />
                    </td>

                    {/* Direct Contact Phone (No WhatsApp API) */}
                    <td>
                      <a
                        href={`tel:${s.ownerPhone}`}
                        className="text-[11px] font-mono font-semibold text-blue-600 hover:underline block"
                        title="Direct phone call to owner"
                      >
                        {s.ownerPhone}
                      </a>
                      <span className="text-[10px] text-slate-400">Direct Contact</span>
                    </td>

                    {/* Actions */}
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => togglePlanTier(s)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            isFree
                              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-2xs'
                              : 'border border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {isFree ? 'Upgrade to Paid' : 'Downgrade to Free'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingSchool(s)}
                          className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 hover:text-navy transition cursor-pointer"
                          title="Edit plan & lead quota"
                        >
                          <IconSettings className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Edit School Plan Modal */}
      {editingSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-navy">Edit Subscription &amp; Quota</h3>
                <p className="text-xs text-slate-500">{editingSchool.schoolName}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSchool(null)}
                className="size-7 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Subscription Plan</label>
                <select
                  value={editingSchool.plan}
                  onChange={(e) => {
                    const plan = e.target.value as SchoolPlanItem['plan']
                    const leadsAllowance = plan === 'Free' ? 5 : plan === 'Paid Growth' ? 50 : -1
                    const amount = plan === 'Free' ? 0 : plan === 'Paid Growth' ? 4999 : 14999
                    setEditingSchool({ ...editingSchool, plan, leadsAllowance, amount })
                  }}
                  className="w-full h-8.5 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none"
                >
                  <option value="Free">Free Starter (5 Leads, Masked Phone/Email)</option>
                  <option value="Paid Growth">Paid Growth (50 Leads, Unmasked Contacts)</option>
                  <option value="Paid Enterprise">Paid Enterprise (Unlimited Leads, Unmasked)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Monthly Lead Allowance (-1 for ∞)
                  </label>
                  <input
                    type="number"
                    value={editingSchool.leadsAllowance}
                    onChange={(e) =>
                      setEditingSchool({ ...editingSchool, leadsAllowance: parseInt(e.target.value, 10) || 0 })
                    }
                    className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-navy outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Leads Consumed</label>
                  <input
                    type="number"
                    value={editingSchool.leadsUsed}
                    onChange={(e) =>
                      setEditingSchool({ ...editingSchool, leadsUsed: parseInt(e.target.value, 10) || 0 })
                    }
                    className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-navy outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Subscription Expiry Date</label>
                <input
                  type="text"
                  value={editingSchool.expiresAt}
                  onChange={(e) => setEditingSchool({ ...editingSchool, expiresAt: e.target.value })}
                  placeholder="e.g. 12 Nov 2027"
                  className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-navy outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => resetAllowance(editingSchool)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Reset Consumed Quota to 0
                </button>
                <button
                  type="button"
                  onClick={() => extend30Days(editingSchool)}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                >
                  +30 Days Grace
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSchool(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-2xs"
                >
                  Save Subscription Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
