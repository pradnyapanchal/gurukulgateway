'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'

interface OtpChangeRequest {
  id: number
  school_id: number
  school_name: string
  owner_name: string
  owner_email: string
  old_values: Record<string, unknown>
  new_values: Record<string, unknown>
  changed_fields: string[]
  status: 'PENDING_OTP' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'EXPIRED'
  otp_verified_at: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  rejection_reason: string
  created_at: string
}

const STATUS_BADGE: Record<string, string> = {
  PENDING_OTP: 'bg-amber-100 text-amber-800 border-amber-200',
  PENDING_APPROVAL: 'bg-blue-100 text-blue-800 border-blue-200',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  EXPIRED: 'bg-slate-100 text-slate-600 border-slate-200',
}

export function OtpChangeRequestsAdmin() {
  const [items, setItems] = useState<OtpChangeRequest[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [statusFilter, setStatusFilter] = useState<string>('PENDING_APPROVAL')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const load = async (st = statusFilter) => {
    setLoading(true)
    try {
      const q = st && st !== 'ALL' ? `?status=${encodeURIComponent(st)}` : ''
      const res = await api<{ results?: OtpChangeRequest[]; counts?: Record<string, number> }>(
        `/otp-change-requests${q}`
      )
      setItems(Array.isArray(res?.results) ? res.results : [])
      setCounts(res?.counts ?? {})
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(statusFilter)
  }, [statusFilter])

  const handleApprove = async (id: number) => {
    setBusyId(id)
    setFeedback(null)
    try {
      const res = await api<{ message?: string }>(`/otp-change-requests/${id}/decide`, 'POST', {
        action: 'approve',
      })
      setFeedback({ ok: true, text: res?.message ?? 'Change request approved and applied live!' })
      await load(statusFilter)
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Failed to approve request.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleReject = async (id: number) => {
    if (!rejectReason.trim()) {
      setFeedback({ ok: false, text: 'Please enter a rejection reason so the owner knows why.' })
      return
    }
    setBusyId(id)
    setFeedback(null)
    try {
      const res = await api<{ message?: string }>(`/otp-change-requests/${id}/decide`, 'POST', {
        action: 'reject',
        reason: rejectReason.trim(),
      })
      setFeedback({ ok: true, text: res?.message ?? 'Change request rejected and owner notified.' })
      setRejectingId(null)
      setRejectReason('')
      await load(statusFilter)
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Failed to reject request.' })
    } finally {
      setBusyId(null)
    }
  }

  const totalCount = Object.values(counts).reduce((a, b) => a + b, 0)
  const tabs = [
    { key: 'PENDING_APPROVAL', label: 'Waiting for Approval', count: counts['PENDING_APPROVAL'] ?? 0 },
    { key: 'PENDING_OTP', label: 'Awaiting Owner OTP', count: counts['PENDING_OTP'] ?? 0 },
    { key: 'APPROVED', label: 'Approved', count: counts['APPROVED'] ?? 0 },
    { key: 'REJECTED', label: 'Rejected', count: counts['REJECTED'] ?? 0 },
    { key: 'EXPIRED', label: 'Expired', count: counts['EXPIRED'] ?? 0 },
    { key: 'ALL', label: 'All Requests', count: totalCount },
  ]

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900">OTP-Verified Owner Change Requests</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review Old vs. New values submitted by OTP-verified school owners. Approving applies changes immediately; rejecting notifies the owner with your reason.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load(statusFilter)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {feedback && (
        <div
          className={`mt-3 px-4 py-2.5 rounded-xl text-xs font-semibold border ${
            feedback.ok
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatusFilter(t.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              statusFilter === t.key
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {t.label} <span className="ml-1 opacity-80">({t.count})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-500">Loading OTP-verified change requests...</div>
      ) : items.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500">No owner change requests in this status.</div>
      ) : (
        <div className="mt-4 space-y-4">
          {items.map((req) => (
            <div key={req.id} className="rounded-xl border border-slate-200 p-4 bg-slate-50/40">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">{req.school_name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[req.status] ?? 'bg-slate-100 text-slate-700'}`}>
                      {req.status.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-slate-500">#{req.id}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    Owner: <strong>{req.owner_name || req.owner_email}</strong> ({req.owner_email}) · Submitted{' '}
                    {new Date(req.created_at).toLocaleString()}
                    {req.otp_verified_at && (
                      <span className="ml-2 text-emerald-700 font-semibold">
                        ✓ OTP Verified {new Date(req.otp_verified_at).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                </div>

                {req.status === 'PENDING_APPROVAL' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleApprove(req.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Approve &amp; Apply
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => {
                        setRejectingId(rejectingId === req.id ? null : req.id)
                        setRejectReason('')
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <th className="px-3 py-2 w-44">Field</th>
                      <th className="px-3 py-2 text-red-700">Old Value</th>
                      <th className="px-3 py-2 text-emerald-700">New Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(req.changed_fields?.length ? req.changed_fields : Object.keys(req.new_values ?? {})).map((field) => (
                      <tr key={field}>
                        <td className="px-3 py-2 font-semibold text-slate-700">{field.replace(/_/g, ' ')}</td>
                        <td className="px-3 py-2 bg-red-50/40 text-red-900 break-words">
                          {String(req.old_values?.[field] ?? '—')}
                        </td>
                        <td className="px-3 py-2 bg-emerald-50/40 text-emerald-900 font-semibold break-words">
                          {String(req.new_values?.[field] ?? '—')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {rejectingId === req.id && (
                <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Enter rejection reason (sent to owner via email & panel notification)..."
                    className="flex-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReject(req.id)}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                  >
                    Confirm Reject
                  </button>
                </div>
              )}

              {req.status === 'REJECTED' && req.rejection_reason && (
                <div className="mt-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <strong>Rejection Reason:</strong> {req.rejection_reason}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
