'use client'

import { useState } from 'react'
import { Badge, btn, Card, PageHeader } from '@/components/admin/ui'

interface SubscriptionItem {
  id: string
  schoolName: string
  ownerEmail: string
  plan: 'Basic' | 'Premium' | 'Enterprise'
  term: 'monthly' | 'yearly'
  amount: number
  status: 'active' | 'grace_period' | 'expired'
  startedAt: string
  expiresAt: string
  isTest: boolean
}

const SAMPLE_SUBS: SubscriptionItem[] = [
  {
    id: 'sub-01',
    schoolName: 'Dhruv Global School',
    ownerEmail: 'sanjanaprajapati396@gmail.com',
    plan: 'Basic',
    term: 'yearly',
    amount: 5899,
    status: 'active',
    startedAt: '12 Nov 2026',
    expiresAt: '12 Nov 2027',
    isTest: true,
  },
  {
    id: 'sub-02',
    schoolName: 'Bishop Cotton School',
    ownerEmail: 'ananya@example.com',
    plan: 'Premium',
    term: 'yearly',
    amount: 17699,
    status: 'active',
    startedAt: '01 Nov 2026',
    expiresAt: '01 Nov 2027',
    isTest: false,
  },
]

export default function SuperAdminSubscriptionsPage() {
  const [subs] = useState<SubscriptionItem[]>(SAMPLE_SUBS)
  const [filter, setFilter] = useState('')

  const totalRevenue = subs.reduce((sum, s) => sum + s.amount, 0)
  const activeCount = subs.filter((s) => s.status === 'active').length

  const shown = subs.filter((s) => !filter || s.status === filter)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subscriptions & Revenue Management"
        subtitle="Manage active school plans, billing terms, test mode transactions, and subscription renewals."
        actions={
          <select
            className="rounded-xl border border-(--ad-line-strong) bg-white px-3 py-1.5 text-xs text-navy"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="grace_period">In Grace Period</option>
            <option value="expired">Expired</option>
          </select>
        }
      />

      {/* Revenue Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Total Revenue (MRR/ARR)</span>
          <p className="mt-1 text-2xl font-bold text-navy">₹{totalRevenue.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Active Paid Schools</span>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Expiring in 30 Days</span>
          <p className="mt-1 text-2xl font-bold text-amber-600">0</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Gateway Mode</span>
          <p className="mt-1 text-sm font-bold text-brand flex items-center gap-1">
            <span>🧪 PAYMENT_MODE=test</span>
          </p>
        </div>
      </div>

      {/* Subscriptions Table */}
      <Card title={`Active & Recent Subscriptions (${shown.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-2.5">School / Owner</th>
                <th>Plan & Term</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Mode</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((s) => (
                <tr key={s.id}>
                  <td className="py-3">
                    <b className="font-bold text-navy block">{s.schoolName}</b>
                    <span className="text-slate-400 text-[11px]">{s.ownerEmail}</span>
                  </td>
                  <td>
                    <span className="font-semibold text-slate-800">{s.plan}</span>
                    <span className="text-slate-400 text-[11px] block capitalize">{s.term}</span>
                  </td>
                  <td className="font-bold text-navy">₹{s.amount.toLocaleString()}</td>
                  <td>
                    <Badge value={s.status} />
                  </td>
                  <td className="text-slate-500 text-[11px]">
                    {s.startedAt} → {s.expiresAt}
                  </td>
                  <td>
                    {s.isTest ? (
                      <span className="rounded-xs bg-amber-100 px-1 py-0.5 text-[9px] font-black text-amber-900">
                        TEST
                      </span>
                    ) : (
                      <span className="rounded-xs bg-emerald-100 px-1 py-0.5 text-[9px] font-black text-emerald-900">
                        LIVE
                      </span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => alert(`Extending grace period for ${s.schoolName}`)}
                      className={`${btn} text-[11px] py-1 px-2`}
                    >
                      Extend Grace
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
