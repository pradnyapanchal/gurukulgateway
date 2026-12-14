'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { api } from '@/lib/admin-api'

interface OtpChangeRequest {
  id: number
  school_id: number
  school_name: string
  old_values: Record<string, unknown>
  new_values: Record<string, unknown>
  changed_fields: string[]
  status: 'PENDING_OTP' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'EXPIRED'
  otp_expires_at: string | null
  otp_attempts: number
  otp_max_attempts: number
  attempts_remaining: number
  otp_sent_to: string
  rejection_reason: string
  created_at: string
}

const EDITABLE_FIELDS: ReadonlyArray<{ key: string; label: string; placeholder: string }> = [
  { key: 'phone', label: 'Contact Phone', placeholder: '+91 98765 43210' },
  { key: 'email', label: 'Admissions Email', placeholder: 'admissions@school.edu' },
  { key: 'website', label: 'Official Website', placeholder: 'https://...' },
  { key: 'address', label: 'Campus Address', placeholder: 'Full school address' },
  { key: 'fee_min', label: 'Annual Fee Min (INR)', placeholder: 'e.g. 150000' },
  { key: 'fee_max', label: 'Annual Fee Max (INR)', placeholder: 'e.g. 350000' },
  { key: 'classes', label: 'Classes Offered', placeholder: 'e.g. Nursery - Class XII' },
  { key: 'description', label: 'School Description', placeholder: 'Overview of your school' },
]

const STATUS_BADGE: Record<string, string> = {
  PENDING_OTP: 'bg-amber-100 text-amber-800 border-amber-200',
  PENDING_APPROVAL: 'bg-blue-100 text-blue-800 border-blue-200',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  EXPIRED: 'bg-slate-100 text-slate-600 border-slate-200',
}

export function OtpChangeApprovalPanel({ schoolId }: { schoolId?: number }) {
  const [requests, setRequests] = useState<OtpChangeRequest[]>([])
  const [locked, setLocked] = useState(false)
  const [loading, setLoading] = useState(true)
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [activeOtpReq, setActiveOtpReq] = useState<OtpChangeRequest | null>(null)
  const [otpInput, setOtpInput] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api<{ results?: OtpChangeRequest[]; has_pending_approval?: boolean }>(
        '/otp-change-requests'
      )
      const list = Array.isArray(res?.results) ? res.results : []
      setRequests(list)
      setLocked(Boolean(res?.has_pending_approval))
      const pendingOtp = list.find((r) => r.status === 'PENDING_OTP')
      if (pendingOtp && !activeOtpReq) {
        setActiveOtpReq(pendingOtp)
      }
    } catch {
      setRequests([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const handleSubmitChanges = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(null)
    const changes: Record<string, string> = {}
    for (const [k, v] of Object.entries(formValues)) {
      if (v.trim()) changes[k] = v.trim()
    }
    if (!Object.keys(changes).length) {
      setMsg({ ok: false, text: 'Enter at least one field you want to change.' })
      return
    }
    setSubmitting(true)
    try {
      const body: Record<string, unknown> = { changes }
      if (schoolId !== undefined) body['school_id'] = schoolId
      const res = await api<{ request: OtpChangeRequest; message?: string }>(
        '/otp-change-requests',
        'POST',
        body
      )
      setActiveOtpReq(res.request)
      setOtpInput('')
      setFormValues({})
      setMsg({ ok: true, text: res.message ?? '6-digit OTP sent to your registered email.' })
      await load()
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not submit change request.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerifyOtp = async (reqId: number) => {
    if (otpInput.trim().length !== 6) {
      setMsg({ ok: false, text: 'Please enter the 6-digit OTP code from your email.' })
      return
    }
    setVerifying(true)
    setMsg(null)
    try {
      const res = await api<{ request: OtpChangeRequest; message?: string }>(
        `/otp-change-requests/${reqId}/verify-otp`,
        'POST',
        { otp: otpInput.trim() }
      )
      setActiveOtpReq(null)
      setOtpInput('')
      setMsg({ ok: true, text: res.message ?? 'OTP verified! Your request is now Waiting for Super Admin Approval.' })
      await load()
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Invalid or expired OTP.' })
      await load()
    } finally {
      setVerifying(false)
    }
  }

  const handleResendOtp = async (reqId: number) => {
    setResending(true)
    setMsg(null)
    try {
      const res = await api<{ request: OtpChangeRequest; message?: string }>(
        `/otp-change-requests/${reqId}/resend-otp`,
        'POST',
        {}
      )
      setActiveOtpReq(res.request)
      setOtpInput('')
      setMsg({ ok: true, text: res.message ?? 'A fresh 6-digit OTP has been emailed to you.' })
      await load()
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to resend OTP.' })
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="space-y-5 mb-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">OTP-Verified School Change Requests</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes are saved as pending, verified via a 6-digit email OTP (5-min expiry), and reviewed by Super Admin before going live.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {msg && (
          <div
            className={`mt-3 px-4 py-2.5 rounded-xl text-xs font-semibold border ${
              msg.ok
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {msg.text}
          </div>
        )}

        {activeOtpReq && (activeOtpReq.status === 'PENDING_OTP' || activeOtpReq.status === 'EXPIRED') && (
          <div className="mt-4 rounded-xl border-2 border-blue-300 bg-blue-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-blue-950">
                Verify 6-Digit OTP for Request #{activeOtpReq.id} ({activeOtpReq.school_name})
              </div>
              <span className="text-[11px] font-semibold text-blue-700">
                Sent to {activeOtpReq.otp_sent_to} · Attempts left: {activeOtpReq.attempts_remaining}/{activeOtpReq.otp_max_attempts}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                className="w-48 rounded-xl border border-blue-300 bg-white px-3 py-2 text-sm font-mono font-bold tracking-[0.25em] text-center text-slate-900"
              />
              <button
                type="button"
                disabled={verifying || activeOtpReq.status === 'EXPIRED'}
                onClick={() => void handleVerifyOtp(activeOtpReq.id)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
              >
                {verifying ? 'Verifying...' : 'Verify OTP & Submit'}
              </button>
              <button
                type="button"
                disabled={resending}
                onClick={() => void handleResendOtp(activeOtpReq.id)}
                className="px-3 py-2 rounded-xl border border-blue-300 bg-white text-blue-700 text-xs font-bold hover:bg-blue-50 disabled:opacity-50"
              >
                {resending ? 'Sending...' : 'Resend OTP'}
              </button>
            </div>
          </div>
        )}

        {locked ? (
          <div className="mt-4 rounded-xl bg-blue-50 border border-blue-200 p-4">
            <div className="text-sm font-bold text-blue-950">Status: Waiting for Super Admin Approval</div>
            <p className="text-xs text-blue-800 mt-0.5">
              Your OTP-verified change request is currently in review. Editing is locked until Super Admin approves or rejects it.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitChanges} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {EDITABLE_FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{f.label}</label>
                  <input
                    type="text"
                    value={formValues[f.key] ?? ''}
                    onChange={(e) => setFormValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Sending OTP...' : 'Submit Changes & Send 6-Digit OTP'}
            </button>
          </form>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Your OTP Change Request History</h3>
        {loading ? (
          <div className="text-xs text-slate-500 py-4">Loading history...</div>
        ) : requests.length === 0 ? (
          <div className="text-xs text-slate-500 py-4">No OTP change requests submitted yet.</div>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">#{r.id} · {r.school_name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[r.status] ?? ''}`}>
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">{new Date(r.created_at).toLocaleString()}</span>
                    {(r.status === 'PENDING_OTP' || r.status === 'EXPIRED') && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOtpReq(r)
                          if (r.status === 'EXPIRED') void handleResendOtp(r.id)
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700"
                      >
                        {r.status === 'EXPIRED' ? 'Resend OTP' : 'Enter OTP'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-2 text-slate-600">
                  Fields: <strong>{(r.changed_fields ?? []).join(', ')}</strong>
                </div>
                {r.status === 'PENDING_APPROVAL' && (
                  <div className="mt-1.5 text-blue-700 font-semibold">Waiting for Super Admin Approval</div>
                )}
                {r.status === 'APPROVED' && (
                  <div className="mt-1.5 text-emerald-700 font-semibold">Approved &amp; Applied Live</div>
                )}
                {r.status === 'REJECTED' && (
                  <div className="mt-1.5 text-red-700 font-semibold">
                    Rejected: {r.rejection_reason || 'No reason provided'}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
