'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'
import { OtpChangeApprovalPanel } from '@/components/owner/OtpChangeApprovalPanel'

type OwnerTab = 'pending' | 'approved' | 'rejected' | 'revision_requested' | 'history'

interface FieldApprovalRecord {
  id: number
  schoolId: number
  schoolName: string
  fieldName: string
  fieldLabel: string
  previousValue: unknown
  submittedValue: unknown
  revisionNumber: number
  status: 'pending' | 'approved' | 'rejected' | 'revision_requested'
  reviewedBy: string
  reviewedAt: string | null
  adminRemarks: string
  submittedAt: string
}

interface SummaryCounts {
  pending: number
  approved: number
  rejected: number
  revisionRequested: number
  total: number
}

function formatVal(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (Array.isArray(v)) return v.length ? v.join(', ') : '—'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function fmtDate(iso?: string | null): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

const STATUS_BADGE: Record<FieldApprovalRecord['status'], string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  revision_requested: 'bg-blue-50 text-blue-800 border-blue-200',
}

const STATUS_LABEL: Record<FieldApprovalRecord['status'], string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  revision_requested: 'Revision Requested',
}

export default function OwnerApprovalsPage() {
  const { owner, primarySchool } = useOwner()
  const [tab, setTab] = useState<OwnerTab>('history')
  const [records, setRecords] = useState<FieldApprovalRecord[]>([])
  const [summary, setSummary] = useState<SummaryCounts>({
    pending: 0,
    approved: 0,
    rejected: 0,
    revisionRequested: 0,
    total: 0,
  })
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null)

  // Inline resubmission modal for rejected / revision_requested records
  const [resubmitTarget, setResubmitTarget] = useState<FieldApprovalRecord | null>(null)
  const [resubmitValue, setResubmitValue] = useState('')
  const [busy, setBusy] = useState(false)

  const loadApprovals = useCallback(async () => {
    if (!owner) return
    setLoading(true)
    try {
      const qs = new URLSearchParams({ status: tab })
      if (primarySchool?.id) qs.set('schoolId', String(primarySchool.id))
      const res = await api<{ summary: SummaryCounts; data: FieldApprovalRecord[] }>(
        `/owner/field-approvals?${qs.toString()}`
      )
      if (res?.summary) setSummary(res.summary)
      setRecords(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Failed to load approval history.' })
    } finally {
      setLoading(false)
    }
  }, [owner, primarySchool?.id, tab])

  useEffect(() => {
    void loadApprovals()
  }, [loadApprovals])

  const openResubmit = (rec: FieldApprovalRecord) => {
    setResubmitTarget(rec)
    setResubmitValue(formatVal(rec.submittedValue) === '—' ? '' : formatVal(rec.submittedValue))
  }

  const handleResubmit = async () => {
    if (!resubmitTarget || busy) return
    setBusy(true)
    setBanner(null)
    try {
      let parsedValue: unknown = resubmitValue
      if (Array.isArray(resubmitTarget.submittedValue)) {
        parsedValue = resubmitValue.split(',').map((x) => x.trim()).filter(Boolean)
      } else if (typeof resubmitTarget.submittedValue === 'number') {
        const num = Number(resubmitValue)
        if (!Number.isNaN(num)) parsedValue = num
      } else if (typeof resubmitTarget.submittedValue === 'boolean') {
        parsedValue = ['true', 'yes', '1'].includes(resubmitValue.trim().toLowerCase())
      }

      const res = await api<{ message?: string }>(
        `/owner/field-approvals/${resubmitTarget.id}/resubmit`,
        'POST',
        { value: parsedValue }
      )
      setBanner({
        ok: true,
        text: res?.message || `Revised "${resubmitTarget.fieldLabel}" submitted for Super Admin review.`,
      })
      setResubmitTarget(null)
      setResubmitValue('')
      await loadApprovals()
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Resubmission failed.' })
    } finally {
      setBusy(false)
    }
  }

  const shown = records.filter((r) => {
    if (!q.trim()) return true
    const needle = q.toLowerCase()
    return (
      r.fieldLabel.toLowerCase().includes(needle) ||
      r.schoolName.toLowerCase().includes(needle) ||
      formatVal(r.submittedValue).toLowerCase().includes(needle) ||
      (r.adminRemarks || '').toLowerCase().includes(needle)
    )
  })

  if (!owner) return null

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0e1f4d] tracking-tight">
            Field Approvals &amp; Change History
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Only the profile fields you modified are sent for Super Admin approval. Previous versions and admin remarks are permanently preserved.
          </p>
        </div>
        <Link
          href="/owner/dashboard"
          className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition self-start sm:self-auto"
        >
          Edit School Profile →
        </Link>
      </div>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between ${
            banner.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {primarySchool?.id !== undefined ? (
        <OtpChangeApprovalPanel schoolId={primarySchool.id} />
      ) : (
        <OtpChangeApprovalPanel />
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(
          [
            ['pending', 'Pending', summary.pending, 'border-amber-200 bg-amber-50/50 text-amber-800'],
            ['approved', 'Approved', summary.approved, 'border-emerald-200 bg-emerald-50/50 text-emerald-800'],
            ['rejected', 'Rejected', summary.rejected, 'border-rose-200 bg-rose-50/50 text-rose-800'],
            ['revision_requested', 'Revision Needed', summary.revisionRequested, 'border-blue-200 bg-blue-50/50 text-blue-800'],
            ['history', 'Total History', summary.total, 'border-slate-200 bg-white text-[#0e1f4d]'],
          ] as const
        ).map(([key, label, count, cls]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-2xl border p-4 text-left transition cursor-pointer ${cls} ${
              tab === key ? 'ring-2 ring-blue-600' : ''
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">{label}</div>
            <div className="mt-1 text-2xl font-black">{count}</div>
          </button>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['history', 'All History'],
                ['pending', 'Pending'],
                ['approved', 'Approved'],
                ['rejected', 'Rejected'],
                ['revision_requested', 'Revision Requested'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  tab === k ? 'bg-[#0e1f4d] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search field or remark..."
            className="h-8.5 w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading your field approval records…</div>
        ) : shown.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No field approval records found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">Field &amp; School</th>
                  <th className="py-2.5 px-3">Previous Value</th>
                  <th className="py-2.5 px-3">Submitted Value</th>
                  <th className="py-2.5 px-3">Status &amp; Remarks</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((rec) => (
                  <tr key={rec.id} className="align-top">
                    <td className="py-3 pr-3">
                      <p className="font-bold text-[#0e1f4d]">{rec.fieldLabel}</p>
                      <p className="text-[11px] text-slate-500">{rec.schoolName}</p>
                      <span className="text-[10px] text-slate-400">
                        Rev #{rec.revisionNumber} · {fmtDate(rec.submittedAt)}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-[200px] text-slate-600 break-words whitespace-pre-wrap">
                      {formatVal(rec.previousValue)}
                    </td>
                    <td className="py-3 px-3 max-w-[200px] font-semibold text-blue-950 break-words whitespace-pre-wrap">
                      {formatVal(rec.submittedValue)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${STATUS_BADGE[rec.status]}`}
                      >
                        {STATUS_LABEL[rec.status]}
                      </span>
                      {rec.reviewedBy && (
                        <p className="mt-1 text-[10px] text-slate-500">
                          Reviewed by {rec.reviewedBy} · {fmtDate(rec.reviewedAt)}
                        </p>
                      )}
                      {rec.adminRemarks && (
                        <p className="mt-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 text-[11px] text-amber-900">
                          Admin Note: {rec.adminRemarks}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      {(rec.status === 'rejected' || rec.status === 'revision_requested') ? (
                        <button
                          type="button"
                          onClick={() => openResubmit(rec)}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          Edit &amp; Resubmit
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {rec.status === 'approved' ? 'Live on profile' : 'Awaiting review'}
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

      {/* Inline Resubmit Modal */}
      {resubmitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-[#0e1f4d]">
              Resubmit {resubmitTarget.fieldLabel} (Rev #{resubmitTarget.revisionNumber + 1})
            </h3>
            {resubmitTarget.adminRemarks && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Admin Remarks:</strong> {resubmitTarget.adminRemarks}
              </div>
            )}
            <div className="text-xs space-y-1">
              <label className="block font-semibold text-slate-700">New Value to Submit</label>
              <textarea
                rows={3}
                value={resubmitValue}
                onChange={(e) => setResubmitValue(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-3 text-xs outline-none focus:border-blue-600"
              />
              <p className="text-[11px] text-slate-500">
                This creates a new revision record in approval history without erasing previous submissions.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResubmitTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !resubmitValue.trim()}
                onClick={() => void handleResubmit()}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Submitting…' : 'Submit Revised Value'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
