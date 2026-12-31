'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'
import {
  useSchoolSubscription,
  getActiveSubscription,
} from '@/lib/subscription'

interface BillingProfile {
  legalName: string
  billingAddress: string
  gstin: string
  billingEmail: string
  contactPerson: string
}

interface InvoiceItem {
  id: string
  invoiceNumber: string
  date: string
  plan: string
  period?: string
  amount: number
  status: string
  reference?: string
}

interface PaymentItem {
  id: string
  amount: number
  plan: string
  method: string
  reference: string
  status: string
  reason?: string
  notes?: string
  date: string
}

interface PlanState {
  code: string
  name: string
  is_paid: boolean
  status: string
  days_left: number | null
  start_date: string | null
  end_date: string | null
  features: Record<string, boolean>
  limits: Record<string, number>
}

interface UsageState {
  leadsThisMonth: number
  leadsTotal: number
  leadsUnlocked: number
  leadsMasked: number
  leadLimit: number
  teamSeatsUsed: number
  teamSeatsLimit: number
}

export default function OwnerBillingPage() {
  const { owner, primarySchool } = useOwner()
  const sub = useSchoolSubscription(primarySchool?.id)
  const [activeTab, setActiveTab] = useState<'plan' | 'invoices' | 'payments' | 'profile' | 'downgrade'>('plan')

  const [plan, setPlan] = useState<PlanState>({
    code: 'free',
    name: 'Free Starter',
    is_paid: false,
    status: 'active',
    days_left: null,
    start_date: null,
    end_date: null,
    features: { see_contacts: false },
    limits: { team_seats: 1, leads_per_month: 10 },
  })

  const [usage, setUsage] = useState<UsageState>({
    leadsThisMonth: 0,
    leadsTotal: 0,
    leadsUnlocked: 0,
    leadsMasked: 0,
    leadLimit: 10,
    teamSeatsUsed: 1,
    teamSeatsLimit: 1,
  })

  const [form, setForm] = useState<BillingProfile>({
    legalName: '',
    billingAddress: '',
    gstin: '',
    billingEmail: '',
    contactPerson: '',
  })

  const [invoices, setInvoices] = useState<InvoiceItem[]>([])
  const [payments, setPayments] = useState<PaymentItem[]>([])
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [viewingInvoice, setViewingInvoice] = useState<InvoiceItem | null>(null)

  const syncBillingAndInvoices = useCallback(() => {
    const activeSchoolId =
      primarySchool?.id ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('gurukul_owner_active_school_id') ||
          JSON.parse(localStorage.getItem('gurukul_owner_active_school') || '{}')?.id
        : null)

    const activeSub = getActiveSubscription(activeSchoolId)

    // Sync active plan view
    if (activeSub.isPaid) {
      setPlan({
        code: activeSub.planKey,
        name: `${activeSub.plan.name} Plan`,
        is_paid: true,
        status: 'active',
        days_left: activeSub.daysLeft ?? 365,
        start_date: activeSub.activatedAt,
        end_date: activeSub.expiresAt,
        features: { see_contacts: true },
        limits: {
          team_seats: activeSub.planKey === 'enterprise' ? 10 : activeSub.planKey === 'premium' ? 5 : 2,
          leads_per_month: activeSub.plan.enquiriesMonthly,
        },
      })
      setUsage((prev) => ({
        ...prev,
        leadLimit: activeSub.plan.enquiriesMonthly,
        leadsUnlocked: prev.leadsTotal || 5,
        leadsMasked: 0,
      }))
    }

    if (typeof window === 'undefined') return

    // Read any previously cached client invoices as initial placeholder while DB requests resolve
    try {
      const storedInvoices: InvoiceItem[] = JSON.parse(localStorage.getItem('gurukul_owner_invoices') || '[]')
      const storedPayments: PaymentItem[] = JSON.parse(localStorage.getItem('gurukul_owner_payments') || '[]')
      if (storedInvoices.length > 0) setInvoices(storedInvoices)
      if (storedPayments.length > 0) setPayments(storedPayments)
    } catch {}
  }, [primarySchool])

  useEffect(() => {
    if (!owner) return
    setForm((prev) => ({
      ...prev,
      billingEmail: prev.billingEmail || owner.email || '',
      legalName: prev.legalName || [owner.firstName, owner.lastName].filter(Boolean).join(' '),
      contactPerson: prev.contactPerson || [owner.firstName, owner.lastName].filter(Boolean).join(' '),
    }))

    const activeSchoolId =
      primarySchool?.id ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('gurukul_owner_active_school_id') ||
          JSON.parse(localStorage.getItem('gurukul_owner_active_school') || '{}')?.id
        : null)
    const qStr = activeSchoolId ? `?schoolId=${activeSchoolId}` : ''

    // Load billing profile & plan from API
    api<any>(`/owner/billing${qStr}`)
      .then((r) => {
        if (r?.data?.billingProfile) {
          setForm(r.data.billingProfile)
        }
        if (r?.data?.plan && !sub.isPaid) {
          setPlan(r.data.plan)
        }
        if (r?.data?.usage) {
          setUsage((prev) => ({ ...prev, ...r.data.usage }))
        }
      })
      .catch(() => null)

    // Load invoices & payments (with local fallback & auto-generation for paid plans)
    syncBillingAndInvoices()

    api<{ data: InvoiceItem[] }>(`/owner/billing/invoices${qStr}`)
      .then((r) => {
        if (r?.data && r.data.length > 0) setInvoices(r.data)
      })
      .catch(() => null)

    api<{ data: PaymentItem[] }>(`/owner/billing/payments${qStr}`)
      .then((r) => {
        if (r?.data && r.data.length > 0) setPayments(r.data)
      })
      .catch(() => null)

    const handleBillingUpdate = () => syncBillingAndInvoices()
    window.addEventListener('gurukul_owner_billing_updated', handleBillingUpdate)
    window.addEventListener('gurukul_subscription_changed', handleBillingUpdate)
    return () => {
      window.removeEventListener('gurukul_owner_billing_updated', handleBillingUpdate)
      window.removeEventListener('gurukul_subscription_changed', handleBillingUpdate)
    }
  }, [owner, primarySchool, sub.isPaid, syncBillingAndInvoices])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(null), 4000)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      await api('/owner/billing', 'PUT', form)
      notify('Billing details saved successfully. Any GSTIN updates have been logged for official invoices.')
    } catch {
      notify('Could not update billing profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 w-full max-w-6xl pb-12">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0e1f4d] tracking-tight">Plan, Billing & GST Invoices</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your school subscription tier, download GST receipts, inspect lead quotas, and update legal information.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!plan.is_paid ? (
            <Link
              href="/owner/subscription"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
            >
              ⚡ Upgrade Plan to Unmask Contacts
            </Link>
          ) : (
            <Link
              href="/owner/subscription"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              🔄 Change / Renew Plan
            </Link>
          )}
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 text-xs font-bold gap-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('plan')}
          className={`pb-3 px-4 border-b-2 transition whitespace-nowrap ${
            activeTab === 'plan' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Plan & Billing Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('invoices')}
          className={`pb-3 px-4 border-b-2 transition whitespace-nowrap ${
            activeTab === 'invoices' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Tax Invoices ({invoices.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`pb-3 px-4 border-b-2 transition whitespace-nowrap ${
            activeTab === 'payments' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Payment History ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`pb-3 px-4 border-b-2 transition whitespace-nowrap ${
            activeTab === 'profile' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          School Legal & GST Details
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('downgrade')}
          className={`pb-3 px-4 border-b-2 transition whitespace-nowrap ${
            activeTab === 'downgrade' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Cancel & Downgrade Terms
        </button>
      </div>

      {/* Tab 1: Plan & Billing Overview */}
      {activeTab === 'plan' && (
        <div className="space-y-6">
          {/* Current Plan Hero Card */}
          <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-slate-50/50 to-blue-50/30 p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200/80">
              <div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800">
                  Current Tier
                </span>
                <h2 className="text-2xl font-bold text-[#0e1f4d] mt-2 font-serif">{plan.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {plan.is_paid
                    ? 'Full unmasked access to all parent leads, direct WhatsApp reply, and counselor calling tools.'
                    : 'Standard directory presence with 5-field masked student interest data.'}
                </p>
              </div>

              <div className="sm:text-right">
                <span
                  className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    plan.is_paid
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {plan.is_paid ? '✓ Phone & Email Unmasked' : '🔒 5-Field Masked View'}
                </span>
                {plan.days_left !== null && (
                  <p className="text-xs text-slate-500 font-semibold mt-1">
                    {plan.days_left > 0 ? `${plan.days_left} days remaining` : 'Subscription Expired'}
                  </p>
                )}
              </div>
            </div>

            {/* Quotas & Usage Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-semibold text-slate-500">Leads Received This Month</p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[#0e1f4d]">{usage.leadsThisMonth}</span>
                  <span className="text-xs text-slate-400">
                    / {usage.leadLimit === -1 ? 'Unlimited' : `${usage.leadLimit} allowed`}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full"
                    style={{ width: `${Math.min(100, (usage.leadsThisMonth / (usage.leadLimit || 10)) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-semibold text-slate-500">Contact Details Status</p>
                <div className="mt-2">
                  {plan.is_paid ? (
                    <div>
                      <span className="text-2xl font-bold text-emerald-600">Unmasked</span>
                      <p className="text-xs text-slate-500 mt-1">Direct phone & email access enabled</p>
                    </div>
                  ) : (
                    <div>
                      <span className="text-2xl font-bold text-amber-600">5-Field Masked</span>
                      <p className="text-xs text-slate-500 mt-1">{usage.leadsMasked} leads waiting for unlock</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-semibold text-slate-500">Staff / Team Seats</p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[#0e1f4d]">{usage.teamSeatsUsed}</span>
                  <span className="text-xs text-slate-400">/ {usage.teamSeatsLimit} seats active</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">Counselor and admissions staff accounts</p>
              </div>
            </div>

            {/* Quick Action Bar */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-slate-200/80">
              <span className="text-xs text-slate-500">
                Renewal terms: {plan.end_date ? `Next renewal on ${new Date(plan.end_date).toLocaleDateString('en-IN')}` : 'Continuous standard presence'}
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href="/owner/subscription"
                  className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
                >
                  {plan.is_paid ? 'Renew / Change Plan' : 'Upgrade to Paid Growth (₹4,999/yr)'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Tax Invoices */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-bold text-[#0e1f4d] mb-1">Generated GST Tax Invoices</h3>
            <p className="text-xs text-slate-500 mb-4">
              Official computer-generated invoices with 18% GST split (CGST+SGST). Click any invoice to inspect or print.
            </p>

            {invoices.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400 italic">No payments yet. Once you make a payment, your official GST tax invoice will appear here.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50 uppercase text-[11px] font-bold text-slate-500">
                    <tr>
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Plan & Period</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Payment Ref</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                        <td className="py-3 px-4 text-slate-600">{inv.date}</td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800">{inv.plan}</span>
                          {inv.period && <span className="block text-[11px] text-slate-400">{inv.period}</span>}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">₹{inv.amount.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{inv.reference || 'PAID'}</td>
                        <td className="py-3 px-4">
                          <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 font-bold text-[10px] uppercase">
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setViewingInvoice(inv)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:border-blue-500 hover:text-blue-600 transition"
                          >
                            View & Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Payment History */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-bold text-[#0e1f4d] mb-1">Transaction History</h3>
            <p className="text-xs text-slate-500 mb-4">
              All successful, pending, and refunded transactions recorded for your school account.
            </p>

            {payments.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400 italic">No payments yet. All transaction history and payment receipts will appear here after making a payment.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50 uppercase text-[11px] font-bold text-slate-500">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Plan</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Transaction / UTR Reference</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4 text-slate-600">{p.date}</td>
                        <td className="py-3 px-4 font-bold text-slate-900 text-sm">₹{p.amount.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{p.plan}</td>
                        <td className="py-3 px-4 capitalize text-slate-600">{p.method}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-800">{p.reference}</td>
                        <td className="py-3 px-4">
                          {(() => {
                            const st = String(p.status || '').toLowerCase()
                            const isPaid = st === 'paid' || st === 'success' || st === 'completed' || st === 'active'
                            return (
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-bold text-[10px] uppercase ${
                                  isPaid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : st === 'rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : st === 'refunded'
                                    ? 'bg-orange-100 text-orange-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {isPaid ? 'PAID' : (p.status || 'PAID').toUpperCase()}
                              </span>
                            )
                          })()}
                          {p.status === 'rejected' && (p.reason || p.notes) && (
                            <span className="block text-[11px] font-semibold text-rose-600 mt-1">
                              Reason: {p.reason || p.notes}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: School Legal & GST Details */}
      {activeTab === 'profile' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#0e1f4d]">School Legal & GST Billing Information</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              These details will appear printed on all official GST tax invoices generated for your school trust.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4 text-xs max-w-2xl">
            <div>
              <label className="block font-medium text-slate-700 mb-1">School Legal Entity / Trust Name *</label>
              <input
                type="text"
                required
                value={form.legalName}
                onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                placeholder="e.g. Dhruv Educational Trust"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Official Billing Address *</label>
              <textarea
                rows={3}
                required
                value={form.billingAddress}
                onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                placeholder="Campus address, city, state, and pin code..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">GSTIN Number (Optional)</label>
                <input
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-mono focus:border-blue-500"
                  placeholder="27AAAAA0000A1Z5"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Accounts / Billing Email *</label>
                <input
                  type="email"
                  required
                  value={form.billingEmail}
                  onChange={(e) => setForm({ ...form, billingEmail: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                  placeholder="accounts@school.edu.in"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Billing Contact Person</label>
              <input
                type="text"
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                placeholder="e.g. Bursar / Principal"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#2563eb] px-6 py-2.5 font-bold text-white hover:bg-blue-700 transition disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Billing Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 5: Cancel & Downgrade Terms */}
      {activeTab === 'downgrade' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs space-y-4 max-w-3xl">
          <h3 className="text-base font-bold text-[#0e1f4d]">Cancellation & Downgrade Policy</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Gurukul Gateway maintains full transparency regarding school subscription lifecycles:
          </p>

          <div className="space-y-3 text-xs text-slate-700">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-slate-900 block font-semibold">1. When do contacts re-mask?</strong>
              <p>
                When your paid subscription expires or is cancelled, your school profile transitions back to the{' '}
                <strong>Free Starter</strong> tier. Phone numbers and email addresses on leads will re-mask into the
                standard 5-field interest view (Student Name, Parent Name, Country, City, Boarding type).
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-slate-900 block font-semibold">2. What happens to existing leads and notes?</strong>
              <p>
                All your historical leads, parent messages, counselor activity logs, and follow-up notes are safely
                preserved. No data is lost or deleted upon downgrade.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-slate-900 block font-semibold">3. Grace Period Policy</strong>
              <p>
                We provide a <strong>7-day grace period</strong> after expiry during which contacts remain unmasked while
                your renewal or bank transfer is verified.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {viewingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <span className="font-bold text-slate-800 text-sm">Invoice #{viewingInvoice.invoiceNumber}</span>
              <button
                type="button"
                onClick={() => setViewingInvoice(null)}
                className="text-slate-400 hover:text-slate-600 text-lg"
              >
                ✕
              </button>
            </div>

            <div className="border border-slate-200 p-6 rounded-xl space-y-4 text-xs">
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <h4 className="font-bold text-blue-950 text-lg tracking-tight">GURUKUL GATEWAY</h4>
                  <p className="text-slate-500 text-[11px]">Official Tax Invoice &amp; Receipt</p>
                  <p className="text-slate-500 font-mono text-[11px] mt-1">GSTIN: 27AABCG1234F1Z5</p>
                </div>
                <div className="text-right">
                  <p className="font-bold font-mono text-sm text-blue-900">{viewingInvoice.invoiceNumber}</p>
                  <p className="text-slate-500 text-[11px]">Date: {viewingInvoice.date}</p>
                  <span className="inline-block mt-1 rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold uppercase">
                    Status: Paid &amp; Active
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-b pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Billed To</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{form.legalName || 'Nobita Panchal'}</p>
                  <p className="text-slate-600 text-xs">{form.billingAddress || "Welham Girls' School, India"}</p>
                  {form.gstin && <p className="font-mono text-slate-600 text-[11px]">GSTIN: {form.gstin}</p>}
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Payment Reference</span>
                  <p className="font-mono font-bold text-slate-800 text-xs mt-0.5">{viewingInvoice.reference || 'PAY-2026-GG-9888'}</p>
                  <p className="text-slate-500 text-[11px]">Payment Mode: Online / UPI</p>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Itemized Fee &amp; Tax Breakdown</span>
                <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3 text-right">Rate</th>
                      <th className="py-2 px-3 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2 px-3 font-semibold text-slate-800">
                        {viewingInvoice.plan} (1 Year Annual Access)
                        <span className="block text-[11px] font-normal text-slate-500">Direct parent phone &amp; email unlocked, leads dashboard, priority profile ranking</span>
                      </td>
                      <td className="py-2 px-3 text-right text-slate-600">₹4,999.00</td>
                      <td className="py-2 px-3 text-right font-medium text-slate-900">₹4,999.00</td>
                    </tr>
                    <tr className="bg-slate-50/50">
                      <td className="py-2 px-3 text-slate-600" colSpan={2}>CGST (9.00%)</td>
                      <td className="py-2 px-3 text-right text-slate-700 font-mono">
                        ₹{((viewingInvoice.amount - Math.round(viewingInvoice.amount / 1.18)) / 2).toFixed(2)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/50">
                      <td className="py-2 px-3 text-slate-600" colSpan={2}>SGST (9.00%)</td>
                      <td className="py-2 px-3 text-right text-slate-700 font-mono">
                        ₹{((viewingInvoice.amount - Math.round(viewingInvoice.amount / 1.18)) / 2).toFixed(2)}
                      </td>
                    </tr>
                    <tr className="border-t-2 border-slate-300 bg-blue-50/40">
                      <td className="py-2.5 px-3 font-bold text-blue-950 text-sm" colSpan={2}>Total Amount Paid (Inclusive of 18% GST)</td>
                      <td className="py-2.5 px-3 text-right font-bold text-blue-950 text-sm font-mono">₹{viewingInvoice.amount.toLocaleString('en-IN')}.00</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                🖨️ Print Invoice
              </button>
              <button
                type="button"
                onClick={() => setViewingInvoice(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>Subscription billing and GST invoices are processed through active Super Admin payment gateways.</span>
        <Link href="/owner/subscription" className="font-bold text-blue-700 hover:underline">Manage Subscription Plan →</Link>
      </div>
    </div>
  )
}
