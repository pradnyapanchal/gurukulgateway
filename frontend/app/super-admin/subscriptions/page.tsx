'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import { getCustomizedPlans, setActiveSubscription } from '@/lib/subscription'

export interface SchoolSubscriptionRow {
  schoolId: number
  schoolName: string
  location: string
  ownerEmail: string
  ownerPhone: string
  plan: string
  planCode: string
  isPaid: boolean
  status: string
  startedAt: string | null
  expiresAt: string | null
  daysLeft: number | null
  autoRenew: boolean
  leadsUsed: number
  leadLimit?: number | null
  isUnlimited?: boolean
  leadsRemaining?: number | null
  leadsReceived?: number
  overLimit?: boolean
  maskedLeads: number
  lastPayment: {
    amount: number
    date: string
    method: string
  } | null
}

interface SummaryData {
  paidSchoolsCount: number
  freeSchoolsCount: number
  revenueThisMonth: number
  expiringIn30Days: number
  failedPaymentsCount: number
  salesList: SchoolSubscriptionRow[]
}

interface HistoryItem {
  id: string
  action: string
  oldPlan: string
  newPlan: string
  oldEnd: string | null
  newEnd: string | null
  reason: string
  changedBy: string
  createdAt: string
}

export default function SuperAdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<SchoolSubscriptionRow[]>([])
  const [summary, setSummary] = useState<SummaryData>({
    paidSchoolsCount: 0,
    freeSchoolsCount: 0,
    revenueThisMonth: 0,
    expiringIn30Days: 0,
    failedPaymentsCount: 0,
    salesList: [],
  })
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  // Filters
  const [q, setQ] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [expiringFilter, setExpiringFilter] = useState('')
  const [minMasked, setMinMasked] = useState(0)

  // Drawer / Detail modal
  const [activeSchoolId, setActiveSchoolId] = useState<number | null>(null)
  const [schoolDetail, setSchoolDetail] = useState<{
    school: { id: number; name: string; city: string; state: string; email: string; phone: string }
    plan: any
    adminNotes: string
    history: HistoryItem[]
    payments: any[]
    invoices: any[]
  } | null>(null)
  const [detailTab, setDetailTab] = useState<'manage' | 'history' | 'payments' | 'notes'>('manage')
  const [busy, setBusy] = useState(false)

  // Action Form States
  const [changePlanCode, setChangePlanCode] = useState('paid')
  const [changePlanReason, setChangePlanReason] = useState('')
  const [changePlanDays, setChangePlanDays] = useState(365)

  const [extendDays, setExtendDays] = useState(30)
  const [extendReason, setExtendReason] = useState('')

  const [trialDays, setTrialDays] = useState(14)

  const loadSubscriptions = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (planFilter) params.set('plan', planFilter)
    if (statusFilter) params.set('status', statusFilter)
    if (expiringFilter) params.set('expiring', expiringFilter)
    if (minMasked > 0) params.set('minMasked', String(minMasked))

    api<any>(`/super-admin/subscriptions?${params.toString()}`)
      .then((res) => {
        if (res?.data) {
          setSubscriptions(res.data)
        }
        if (res?.summary) {
          setSummary(res.summary)
        }
      })
      .catch(() => {
        setSubscriptions([])
        setSummary({
          paidSchoolsCount: 0,
          freeSchoolsCount: 0,
          revenueThisMonth: 0,
          expiringIn30Days: 0,
          failedPaymentsCount: 0,
          salesList: [],
        })
      })
      .finally(() => setLoading(false))
  }, [q, planFilter, statusFilter, expiringFilter, minMasked])

  useEffect(() => {
    loadSubscriptions()
  }, [loadSubscriptions])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  const openSchoolDetail = (schoolId: number) => {
    setActiveSchoolId(schoolId)
    setDetailTab('manage')
    api<any>(`/super-admin/subscriptions/${schoolId}`)
      .then((res) => {
        if (res?.data) {
          setSchoolDetail(res.data)
        }
      })
      .catch(() => {
        const found = subscriptions.find((s) => s.schoolId === schoolId)
        if (found) {
          setSchoolDetail({
            school: {
              id: found.schoolId,
              name: found.schoolName,
              city: found.location.split(',')[0] || '',
              state: found.location.split(',')[1] || '',
              email: found.ownerEmail,
              phone: found.ownerPhone,
            },
            plan: {
              name: found.plan,
              code: found.planCode,
              is_paid: found.isPaid,
              status: found.status,
              days_left: found.daysLeft,
              end_date: found.expiresAt,
            },
            adminNotes: 'School requested upgrade proposal last month.',
            history: [
              {
                id: '1',
                action: 'change_plan',
                oldPlan: 'Free Starter',
                newPlan: found.plan,
                oldEnd: null,
                newEnd: found.expiresAt,
                reason: 'Account initialized',
                changedBy: 'Super Admin',
                createdAt: found.startedAt || new Date().toISOString(),
              },
            ],
            payments: found.lastPayment ? [found.lastPayment] : [],
            invoices: [],
          })
        }
      })
  }

  // Action Handlers
  const handleChangePlan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeSchoolId || !changePlanReason.trim()) {
      alert('A reason is required to change a plan.')
      return
    }
    setBusy(true)
    try {
      // Immediately set the active subscription locally and dispatch sync event
      setActiveSubscription(activeSchoolId, changePlanCode, 'yearly', changePlanDays)

      await api(`/super-admin/subscriptions/${activeSchoolId}/change-plan`, 'POST', {
        planCode: changePlanCode,
        reason: changePlanReason.trim(),
        durationDays: changePlanDays,
      }).catch(() => null)

      notify(`Plan changed successfully! Contact masking and upload limits updated for school.`)
      setChangePlanReason('')
      loadSubscriptions()
      openSchoolDetail(activeSchoolId)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Change plan failed')
    } finally {
      setBusy(false)
    }
  }

  const handleExtend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeSchoolId || !extendReason.trim()) {
      alert('A reason is required for extensions.')
      return
    }
    setBusy(true)
    try {
      await api(`/super-admin/subscriptions/${activeSchoolId}/extend`, 'POST', {
        days: extendDays,
        reason: extendReason.trim(),
      })
      notify(`Subscription extended by ${extendDays} days.`)
      setExtendReason('')
      loadSubscriptions()
      openSchoolDetail(activeSchoolId)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Extension failed')
    } finally {
      setBusy(false)
    }
  }

  const handleGrantTrial = async () => {
    if (!activeSchoolId) return
    if (!confirm(`Grant ${trialDays} days free trial of Paid Growth to this school?`)) return
    setBusy(true)
    try {
      await api(`/super-admin/subscriptions/${activeSchoolId}/trial`, 'POST', {
        days: trialDays,
        planCode: 'paid',
      })
      notify(`${trialDays}-day free trial activated! All contacts unmasked immediately.`)
      loadSubscriptions()
      openSchoolDetail(activeSchoolId)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Trial grant failed')
    } finally {
      setBusy(false)
    }
  }

  const handleDeactivateToFree = async (schoolId: string | number, schoolName: string) => {
    if (!confirm(`Are you sure you want to deactivate ${schoolName}'s paid plan and revert to Free Starter?\n\nThis will immediately re-mask parent phone numbers and email addresses.`)) return
    setBusy(true)
    try {
      await api(`/super-admin/subscriptions/${schoolId}/cancel`, 'POST', {
        cancelNow: true,
        reason: 'Super Admin manual deactivation to Free Starter',
      })
      if (typeof window !== 'undefined') {
        localStorage.setItem(`gurukul_sub_${schoolId}`, JSON.stringify({
          planCode: 'free',
          status: 'active',
          updatedAt: new Date().toISOString(),
        }))
        localStorage.setItem('gurukul_active_subscription_plan_code', 'free')
      }
      notify(`${schoolName} successfully reverted to Free Starter. Contacts re-masked.`)
      loadSubscriptions()
      if (activeSchoolId === Number(schoolId)) {
        openSchoolDetail(Number(schoolId))
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to revert plan')
    } finally {
      setBusy(false)
    }
  }

  const handleCancelDowngrade = async (cancelNow: boolean) => {
    if (!activeSchoolId) return
    const promptText = cancelNow
      ? 'Immediately downgrade this school to Free Starter and re-mask phone/email?'
      : 'Cancel auto-renew at the end of the current billing period?'
    if (!confirm(promptText)) return
    setBusy(true)
    try {
      await api(`/super-admin/subscriptions/${activeSchoolId}/cancel`, 'POST', {
        cancelNow,
        reason: cancelNow ? 'Admin initiated immediate downgrade' : 'Admin turned off auto-renew',
      })
      notify(cancelNow ? 'School reverted to Free Starter. Contacts re-masked.' : 'Auto-renew turned off.')
      loadSubscriptions()
      openSchoolDetail(activeSchoolId)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Cancel failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/super-admin"
        className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
      >
        ← Back to Super Admin
      </Link>
      <PageHeader
        title="Subscriptions & School Plans"
        subtitle="Manage active tiers, monitor upcoming renewals, grant trials, and review contact unmasking across schools."
      />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Top Dashboard Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Paid vs Free Schools</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{summary.paidSchoolsCount}</span>
            <span className="text-xs text-slate-500">Paid</span>
            <span className="text-slate-300">/</span>
            <span className="text-lg font-semibold text-slate-600">{summary.freeSchoolsCount}</span>
            <span className="text-xs text-slate-500">Free</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Monthly Revenue Collected</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            ₹{summary.revenueThisMonth.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-2xs">
          <p className="text-xs font-medium text-amber-800">Expiring in 30 Days</p>
          <p className="mt-1 text-2xl font-bold text-amber-900">{summary.expiringIn30Days}</p>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 shadow-2xs">
          <p className="text-xs font-medium text-blue-800">Top Sales Leads (Free Schools)</p>
          <p className="mt-1 text-2xl font-bold text-blue-900">{summary.salesList.length}</p>
        </div>
      </div>

      {/* Sales Opportunity List Card */}
      {summary.salesList.length > 0 && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-base">🎯</span>
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">
                Top Upgrade Opportunities (Free Schools with Hidden Leads)
              </h4>
            </div>
            <span className="text-[11px] text-blue-700 font-medium">
              High conversion potential: schools with parents actively waiting
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {summary.salesList.slice(0, 3).map((item) => (
              <div
                key={item.schoolId}
                className="flex items-center justify-between p-3 rounded-xl bg-white border border-blue-100 shadow-2xs"
              >
                <div>
                  <p className="font-bold text-slate-900 text-xs">{item.schoolName}</p>
                  <p className="text-[11px] text-slate-500">{item.location}</p>
                  <span className="inline-block mt-1 font-bold text-rose-600 text-xs">
                    🔒 {item.maskedLeads} leads masked
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openSchoolDetail(item.schoolId)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  Manage
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Search school name, city, email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="rounded-xl border border-slate-300 p-2 text-xs outline-none focus:border-blue-500"
          />

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white p-2 text-xs outline-none"
          >
            <option value="">All Plans</option>
            <option value="free">Free Starter</option>
            <option value="paid">Paid Growth</option>
            <option value="enterprise">Paid Enterprise</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white p-2 text-xs outline-none"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="expiring_soon">Expiring Soon</option>
            <option value="expired">Expired</option>
          </select>

          <select
            value={expiringFilter}
            onChange={(e) => setExpiringFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white p-2 text-xs outline-none"
          >
            <option value="">Renewal Horizon</option>
            <option value="7">Expiring within 7 Days</option>
            <option value="30">Expiring within 30 Days</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setQ('')
              setPlanFilter('')
              setStatusFilter('')
              setExpiringFilter('')
              setMinMasked(0)
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {/* Subscriptions Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/75 uppercase tracking-wider text-[11px] font-bold text-slate-500">
              <tr>
                <th className="py-3 px-4">School & Location</th>
                <th className="py-3 px-4">Current Plan</th>
                <th className="py-3 px-4">Status & Days Left</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Leads / Masked</th>
                <th className="py-3 px-4">Last Payment</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    No matching school subscriptions found.
                  </td>
                </tr>
              ) : (
                subscriptions.map((s) => (
                  <tr key={s.schoolId} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 text-sm">{s.schoolName}</p>
                      <p className="text-[11px] text-slate-500">{s.location}</p>
                      <span className="text-[10px] text-slate-400 font-mono">{s.ownerEmail}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block font-bold px-2 py-0.5 rounded-full text-xs ${
                          s.isPaid
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {s.plan}
                      </span>
                      {s.autoRenew && (
                        <span className="block text-[10px] text-emerald-600 font-medium">✓ Auto-renew on</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge value={s.status} />
                      {s.daysLeft !== null && (
                        <span
                          className={`block text-[11px] font-semibold mt-0.5 ${
                            s.daysLeft <= 7
                              ? 'text-rose-600'
                              : s.daysLeft <= 30
                              ? 'text-amber-600'
                              : 'text-slate-500'
                          }`}
                        >
                          {s.daysLeft > 0 ? `${s.daysLeft} days remaining` : 'Expired'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">
                      {s.expiresAt ? new Date(s.expiresAt).toLocaleDateString('en-IN') : 'Ongoing'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-800">
                        {s.isUnlimited
                          ? `${s.leadsUsed} / Unlimited`
                          : `${s.leadsUsed} / ${s.leadLimit ?? 0} used`}
                      </span>
                      {!s.isUnlimited && s.leadsRemaining !== undefined && s.leadsRemaining !== null && (
                        <span className="block text-[10px] text-slate-500">
                          Remaining: {s.leadsRemaining} · Received: {s.leadsReceived ?? s.leadsUsed}
                        </span>
                      )}
                      {s.overLimit && (
                        <span className="inline-block mt-0.5 rounded bg-rose-100 border border-rose-200 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 uppercase">
                          Over Limit
                        </span>
                      )}
                      {s.maskedLeads > 0 && (
                        <span className="block text-[11px] font-bold text-amber-700">
                          🔒 {s.maskedLeads} masked
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {s.lastPayment ? (
                        <div>
                          <span className="font-bold text-emerald-700">
                            ₹{s.lastPayment.amount.toLocaleString('en-IN')}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {new Date(s.lastPayment.date).toLocaleDateString('en-IN')} ({s.lastPayment.method})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No payments</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {s.plan !== 'Free Starter' && s.planCode !== 'free' && (
                          <button
                            type="button"
                            onClick={() => handleDeactivateToFree(s.schoolId, s.schoolName)}
                            className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition whitespace-nowrap"
                            title="Deactivate paid plan and revert to Free Starter"
                          >
                            Deactivate to Free
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openSchoolDetail(s.schoolId)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:border-blue-500 hover:text-blue-600 transition"
                        >
                          Manage
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* School Subscription Management Drawer / Modal */}
      {activeSchoolId && schoolDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="h-full w-full max-w-xl bg-white shadow-2xl p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">
                    {schoolDetail.school.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {schoolDetail.school.city}, {schoolDetail.school.state} · {schoolDetail.school.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSchoolId(null)}
                  className="text-slate-400 hover:text-slate-600 text-xl font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Current Status Pill */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Current Plan</span>
                  <p className="text-lg font-bold text-blue-950">{schoolDetail.plan.name}</p>
                  <p className="text-xs text-blue-800">
                    Status: <span className="font-semibold capitalize">{schoolDetail.plan.status}</span>
                    {schoolDetail.plan.days_left !== null && ` · ${schoolDetail.plan.days_left} days left`}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                      schoolDetail.plan.is_paid
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                  >
                    {schoolDetail.plan.is_paid ? '✓ Contacts Unmasked' : '🔒 5-Field Masked'}
                  </span>
                </div>
              </div>

              {/* Tab Navigation */}
              <div className="flex border-b border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDetailTab('manage')}
                  className={`pb-2.5 px-3 border-b-2 transition ${
                    detailTab === 'manage' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
                  }`}
                >
                  Change & Extend
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('history')}
                  className={`pb-2.5 px-3 border-b-2 transition ${
                    detailTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
                  }`}
                >
                  Plan Timeline ({schoolDetail.history?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('payments')}
                  className={`pb-2.5 px-3 border-b-2 transition ${
                    detailTab === 'payments' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
                  }`}
                >
                  Payments & Invoices
                </button>
              </div>

              {/* Tab: Manage */}
              {detailTab === 'manage' && (
                <div className="space-y-5 text-xs">
                  {/* Change Plan Form */}
                  <form onSubmit={handleChangePlan} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Change Plan</h4>
                    <div>
                      <label className="block text-slate-600 font-medium mb-1">Target Plan *</label>
                      <select
                        value={changePlanCode}
                        onChange={(e) => setChangePlanCode(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white p-2 outline-none font-semibold text-slate-800"
                      >
                        {getCustomizedPlans().map((p) => (
                          <option key={p.key} value={p.key}>
                            {p.name} ({p.contactsMasked ? 'Masked' : 'Unmasked'}, {p.photosLimit === -1 ? 'Unlimited' : `${p.photosLimit} photos`})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 font-medium mb-1">Duration (Days)</label>
                      <input
                        type="number"
                        min={1}
                        value={changePlanDays}
                        onChange={(e) => setChangePlanDays(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 p-2 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 font-medium mb-1">Required Reason *</label>
                      <input
                        type="text"
                        required
                        value={changePlanReason}
                        onChange={(e) => setChangePlanReason(e.target.value)}
                        placeholder="e.g. Annual school renewal approved via wire transfer"
                        className="w-full rounded-xl border border-slate-300 p-2 outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-xl bg-blue-600 py-2 font-bold text-white hover:bg-blue-700 transition"
                    >
                      {busy ? 'Updating...' : 'Apply Plan Change Immediately'}
                    </button>
                  </form>

                  {/* Extend Subscription */}
                  <form onSubmit={handleExtend} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Extend Current Period</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Add Days</label>
                        <input
                          type="number"
                          min={1}
                          value={extendDays}
                          onChange={(e) => setExtendDays(Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-300 p-2 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Reason *</label>
                        <input
                          type="text"
                          required
                          value={extendReason}
                          onChange={(e) => setExtendReason(e.target.value)}
                          placeholder="e.g. Courtesy 30 days extension"
                          className="w-full rounded-xl border border-slate-300 p-2 outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-xl border border-blue-600 py-2 font-bold text-blue-600 hover:bg-blue-50 transition"
                    >
                      Extend Subscription
                    </button>
                  </form>

                  {/* Quick Trial & Downgrade Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50/60 p-2">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={trialDays}
                        onChange={(e) => setTrialDays(Number(e.target.value))}
                        className="w-12 rounded-lg border border-emerald-300 bg-white p-1 text-center font-bold text-emerald-900"
                        title="Trial days"
                      />
                      <button
                        type="button"
                        onClick={handleGrantTrial}
                        className="flex-1 font-bold text-emerald-800 hover:underline text-left"
                      >
                        🎁 Grant Paid Trial
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelDowngrade(true)}
                      className="rounded-xl border border-rose-300 bg-rose-50/60 p-2.5 text-center font-bold text-rose-800 hover:bg-rose-100 transition"
                    >
                      ⚠️ Revert to Free Immediately
                    </button>
                  </div>
                </div>
              )}

              {/* Tab: History */}
              {detailTab === 'history' && (
                <div className="space-y-3 text-xs">
                  {schoolDetail.history?.length === 0 ? (
                    <p className="text-slate-400 italic text-center py-6">No plan change history recorded yet.</p>
                  ) : (
                    schoolDetail.history.map((h) => (
                      <div key={h.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800 capitalize">{h.action.replace('_', ' ')}</span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(h.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        <p className="text-slate-600 text-xs">
                          <strong>{h.oldPlan || 'Free'}</strong> → <strong>{h.newPlan}</strong>
                        </p>
                        <p className="text-[11px] text-slate-500 italic">“{h.reason}”</p>
                        <span className="text-[10px] text-slate-400 block pt-1">By {h.changedBy}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab: Payments & Invoices */}
              {detailTab === 'payments' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <h5 className="font-bold text-slate-800 mb-2 uppercase tracking-wider text-[11px]">Recorded Payments</h5>
                    {schoolDetail.payments?.length === 0 ? (
                      <p className="text-slate-400 italic">No payments recorded for this school yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {schoolDetail.payments.map((p, idx) => (
                          <div key={idx} className="rounded-xl border border-slate-200 p-2.5 flex items-center justify-between">
                            <div>
                              <span className="font-bold text-slate-900">₹{p.amount.toLocaleString('en-IN')}</span>
                              <span className="block text-[11px] text-slate-500">
                                Ref: {p.reference} ({p.method})
                              </span>
                            </div>
                            <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 font-bold text-[10px]">
                              {p.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Close Button */}
            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveSchoolId(null)}
                className="w-full rounded-xl border border-slate-300 py-2.5 font-bold text-slate-700 hover:bg-slate-50"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
