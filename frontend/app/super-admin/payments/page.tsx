'use client'

import { useState, useEffect, useCallback } from 'react'
import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface PaymentItem {
  id: string
  schoolId: number
  schoolName: string
  amount: number
  currency: string
  method: string
  reference: string
  proofFile?: string
  status: 'success' | 'pending' | 'failed' | 'refunded'
  paidAt: string
  recordedBy: string
  notes?: string
}

export default function SuperAdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  // Filters
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [methodFilter, setMethodFilter] = useState('')

  // Record Payment Modal
  const [showAddModal, setShowAddModal] = useState(false)
  const [schools, setSchools] = useState<Array<{ id: number; name: string; city?: string }>>([])
  const [selectedSchoolId, setSelectedSchoolId] = useState<number | ''>('')
  const [selectedPlanCode, setSelectedPlanCode] = useState('paid')
  const [amount, setAmount] = useState(4999)
  const [method, setMethod] = useState('bank_transfer')
  const [reference, setReference] = useState('')
  const [proofFile, setProofFile] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  // Refund Modal
  const [refundTarget, setRefundTarget] = useState<PaymentItem | null>(null)
  const [refundAmount, setRefundAmount] = useState(0)
  const [refundReason, setRefundReason] = useState('')

  const loadPayments = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (statusFilter) params.set('status', statusFilter)
    if (methodFilter) params.set('method', methodFilter)

    api<{ data: PaymentItem[] }>(`/super-admin/payments?${params.toString()}`)
      .then((res) => {
        const raw = res?.data || (Array.isArray(res) ? res : [])
        setPayments(Array.isArray(raw) ? raw : [])
      })
      .catch(() => {
        // Fallback demo data
        setPayments([
          {
            id: 'pay-01',
            schoolId: 101,
            schoolName: 'Dhruv Global School',
            amount: 4999,
            currency: 'INR',
            method: 'upi',
            reference: 'UPI-9842104921',
            status: 'success',
            paidAt: '2026-11-12T10:30:00Z',
            recordedBy: 'admin@gurukulgateway.com',
            notes: 'Annual growth renewal verified by accountant.',
          },
          {
            id: 'pay-02',
            schoolId: 103,
            schoolName: 'Bishop Cotton School',
            amount: 14999,
            currency: 'INR',
            method: 'bank_transfer',
            reference: 'NEFT-AXIS-0091823',
            status: 'success',
            paidAt: '2026-11-01T15:20:00Z',
            recordedBy: 'admin@gurukulgateway.com',
            notes: 'Enterprise plan bank wire confirmation received.',
          },
          {
            id: 'pay-03',
            schoolId: 104,
            schoolName: 'Mayo College',
            amount: 4999,
            currency: 'INR',
            method: 'cheque',
            reference: 'CHQ-882194',
            status: 'refunded',
            paidAt: '2026-10-18T11:00:00Z',
            recordedBy: 'admin@gurukulgateway.com',
            notes: 'Cheque cleared, later refunded due to multi-campus consolidation.',
          },
        ])
      })
      .finally(() => setLoading(false))
  }, [q, statusFilter, methodFilter])

  useEffect(() => {
    loadPayments()
    api<any>('/super-admin/schools')
      .then((res) => {
        const list = res?.data?.schools || res?.data || res || []
        if (Array.isArray(list)) setSchools(list)
      })
      .catch(() => {
        setSchools([
          { id: 101, name: 'Dhruv Global School', city: 'Pune' },
          { id: 102, name: 'The Doon School', city: 'Dehradun' },
          { id: 103, name: 'Bishop Cotton School', city: 'Shimla' },
          { id: 104, name: 'Mayo College', city: 'Ajmer' },
        ])
      })
  }, [loadPayments])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSchoolId || !reference.trim() || amount <= 0) {
      alert('Please fill all required payment fields.')
      return
    }
    setBusy(true)
    try {
      const res = await api<any>('/super-admin/payments', 'POST', {
        schoolId: Number(selectedSchoolId),
        planCode: selectedPlanCode,
        amount,
        method,
        reference: reference.trim(),
        proofFile: proofFile.trim(),
        notes: notes.trim(),
      })
      notify(res?.message || 'Payment recorded successfully! Invoice generated and subscription activated.')
      setShowAddModal(false)
      setSelectedSchoolId('')
      setReference('')
      setNotes('')
      loadPayments()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to record payment')
    } finally {
      setBusy(false)
    }
  }

  const handleOpenRefund = (p: PaymentItem) => {
    setRefundTarget(p)
    setRefundAmount(p.amount)
    setRefundReason('')
  }

  const handleExecuteRefund = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!refundTarget || !refundReason.trim()) {
      alert('Please specify the reason for the refund.')
      return
    }
    setBusy(true)
    try {
      await api(`/super-admin/payments/${refundTarget.id}/refund`, 'POST', {
        amount: refundAmount,
        reason: refundReason.trim(),
      })
      notify(`Refund of ₹${refundAmount} recorded successfully for ${refundTarget.schoolName}.`)
      setRefundTarget(null)
      loadPayments()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Refund failed')
    } finally {
      setBusy(false)
    }
  }

  const totalCollected = payments.filter((p) => p.status === 'success').reduce((acc, p) => acc + p.amount, 0)
  const totalRefunded = payments.filter((p) => p.status === 'refunded').reduce((acc, p) => acc + p.amount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Payment Transactions & Ledger"
          subtitle="Record offline payments (Bank wire, UPI, Cash), generate GST invoices, and process audited refunds."
        />
        <div className="flex items-center gap-2">
          <a
            href="/api/super-admin/payments?format=csv"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            📥 Export CSV
          </a>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
          >
            + Record Manual Payment
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Total Collected</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">₹{totalCollected.toLocaleString('en-IN')}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Transactions Count</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">{payments.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Successful Rate</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {payments.length ? `${Math.round((payments.filter((p) => p.status === 'success').length / payments.length) * 100)}%` : '100%'}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 shadow-2xs">
          <p className="text-xs font-medium text-rose-800">Refunds Processed</p>
          <p className="mt-1 text-2xl font-bold text-rose-900">₹{totalRefunded.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Search school name, reference ID..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="rounded-xl border border-slate-300 p-2 text-xs outline-none focus:border-blue-500"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white p-2 text-xs outline-none"
          >
            <option value="">All Statuses</option>
            <option value="success">Success</option>
            <option value="pending">Pending</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white p-2 text-xs outline-none"
          >
            <option value="">All Methods</option>
            <option value="bank_transfer">Bank Transfer / NEFT</option>
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setQ('')
              setStatusFilter('')
              setMethodFilter('')
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {/* Payments Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/75 uppercase tracking-wider text-[11px] font-bold text-slate-500">
              <tr>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">School</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Reference / UTR</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Recorded By</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                    Loading payment records...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                    No payment records match the current filters.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 text-slate-600">
                      {new Date(p.paidAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                      <span className="block text-[10px] text-slate-400">
                        {new Date(p.paidAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{p.schoolName}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 text-sm">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        {p.method === 'upi' ? '📱 UPI' : p.method === 'bank_transfer' ? '🏦 Bank Wire' : p.method}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 font-semibold">{p.reference}</td>
                    <td className="py-3 px-4">
                      <Badge value={p.status} />
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">{p.recordedBy}</td>
                    <td className="py-3 px-4 text-right">
                      {p.status === 'success' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenRefund(p)}
                          className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-bold text-rose-700 hover:bg-rose-50 transition"
                        >
                          Refund
                        </button>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Record Manual Payment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900">Record Offline Payment</h3>
                <p className="text-xs text-slate-500">
                  Recording a payment auto-extends the school subscription, unmasks contacts, and issues an invoice.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select School *</label>
                <select
                  required
                  value={selectedSchoolId}
                  onChange={(e) => setSelectedSchoolId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none focus:border-blue-500"
                >
                  <option value="">Select school...</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city || 'India'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Plan Activated *</label>
                  <select
                    value={selectedPlanCode}
                    onChange={(e) => {
                      setSelectedPlanCode(e.target.value)
                      if (e.target.value === 'enterprise') setAmount(14999)
                      else if (e.target.value === 'paid') setAmount(4999)
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none"
                  >
                    <option value="paid">Paid Growth (₹4,999)</option>
                    <option value="enterprise">Paid Enterprise (₹14,999)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Amount Paid (₹ INR) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Payment Method *</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none"
                  >
                    <option value="bank_transfer">Bank Wire / NEFT / RTGS</option>
                    <option value="upi">UPI / QR Code</option>
                    <option value="cash">Cash Deposit</option>
                    <option value="cheque">Bank Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">UTR / Ref Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. UTR-20261112-9481"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Proof URL / Attachment link (Optional)</label>
                <input
                  type="text"
                  placeholder="https://... or bank receipt document ref"
                  value={proofFile}
                  onChange={(e) => setProofFile(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Internal Notes</label>
                <textarea
                  rows={2}
                  placeholder="Payment remarks or bank deposit confirmation note..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#2563eb] px-5 py-2 font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {busy ? 'Recording...' : 'Record Payment & Issue Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs">
            <h4 className="text-base font-bold text-slate-900">Process Refund</h4>
            <p className="text-slate-600">
              Refunding payment <strong>{refundTarget.reference}</strong> for{' '}
              <strong>{refundTarget.schoolName}</strong>.
            </p>

            <form onSubmit={handleExecuteRefund} className="space-y-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Refund Amount (₹ INR)</label>
                <input
                  type="number"
                  min={1}
                  max={refundTarget.amount}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2 outline-none font-bold"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Reason for Refund *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Duplicate transfer or billing dispute resolved..."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700"
                >
                  {busy ? 'Processing...' : 'Confirm Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
