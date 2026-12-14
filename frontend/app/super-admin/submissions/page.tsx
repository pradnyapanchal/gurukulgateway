'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { api, type OwnerSchool } from '@/lib/admin-api'
import { triggerGlobalToast } from '@/components/common/GlobalToast'
import { OtpChangeRequestsAdmin } from '@/components/super-admin/OtpChangeRequestsAdmin'

type ApprovalTab = 'pending' | 'approved' | 'rejected' | 'revision_requested' | 'history'

interface FieldApprovalRecord {
  id: number
  schoolId: number
  schoolName: string
  schoolSlug: string
  city: string
  state: string
  ownerId: number | null
  ownerName: string
  ownerEmail: string
  batchId: string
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

interface SchoolGroup {
  schoolId: number
  schoolName: string
  schoolSlug: string
  city: string
  state: string
  ownerName: string
  ownerEmail: string
  latestSubmittedAt: string
  pendingCount: number
  records: FieldApprovalRecord[]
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
  if (Array.isArray(v)) {
    if (v.length === 0) return '—'
    return v.map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item))).join(', ')
  }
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

export default function ApprovalsAndSubmissionsPage() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const rawTab = searchParams.get('tab') || 'edits'
  const deepSchoolId = searchParams.get('schoolId') || ''
  const [topTab, setTopTab] = useState<'edits' | 'submissions'>(rawTab === 'submissions' ? 'submissions' : 'edits')

  const [tab, setTab] = useState<ApprovalTab>('pending')
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [fieldFilter, setFieldFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [summary, setSummary] = useState<SummaryCounts>({
    pending: 0,
    approved: 0,
    rejected: 0,
    revisionRequested: 0,
    total: 0,
  })
  const [records, setRecords] = useState<FieldApprovalRecord[]>([])
  const [schools, setSchools] = useState<SchoolGroup[]>([])
  const [submissions, setSubmissions] = useState<OwnerSchool[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null)

  const [expandedSchools, setExpandedSchools] = useState<Record<number, boolean>>({})
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  // Remarks modal for reject / revision_requested (single or bulk)
  const [remarksModal, setRemarksModal] = useState<{
    ids: number[]
    decision: 'reject' | 'revision_requested'
    title: string
  } | null>(null)
  const [remarksInput, setRemarksInput] = useState('')

  useEffect(() => {
    setTopTab(rawTab === 'submissions' ? 'submissions' : 'edits')
  }, [rawTab])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      qs.set('status', tab)
      if (search.trim()) qs.set('q', search.trim())
      if (cityFilter.trim()) qs.set('city', cityFilter.trim())
      if (fieldFilter.trim()) qs.set('field', fieldFilter.trim())
      if (dateFrom) qs.set('dateFrom', dateFrom)
      if (dateTo) qs.set('dateTo', dateTo)
      if (deepSchoolId) qs.set('schoolId', deepSchoolId)

      const [faRes, subRes] = await Promise.all([
        api<{
          summary: SummaryCounts
          data: FieldApprovalRecord[]
          schools: SchoolGroup[]
        }>(`/super-admin/field-approvals?${qs.toString()}`),
        api<{ data: OwnerSchool[] }>('/admin/submissions').catch(() => ({ data: [] as OwnerSchool[] })),
      ])

      if (faRes?.summary) setSummary(faRes.summary)
      const list = Array.isArray(faRes?.data) ? faRes.data : []
      const grouped = Array.isArray(faRes?.schools) ? faRes.schools : []
      setRecords(list)
      setSchools(grouped)
      setSubmissions(Array.isArray(subRes?.data) ? subRes.data : [])

      // Auto-expand targeted school or first school group
      setExpandedSchools((prev) => {
        if (deepSchoolId) {
          return { ...prev, [Number(deepSchoolId)]: true }
        }
        if (Object.keys(prev).length === 0 && grouped.length > 0) {
          return { [grouped[0]!.schoolId]: true }
        }
        return prev
      })
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Failed to load approvals.' })
    } finally {
      setLoading(false)
    }
  }, [tab, search, cityFilter, fieldFilter, dateFrom, dateTo, deepSchoolId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const pendingRecordIds = useMemo(
    () => records.filter((r) => r.status === 'pending').map((r) => r.id),
    [records]
  )

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectGroup = (group: SchoolGroup) => {
    const groupPendingIds = group.records.filter((r) => r.status === 'pending').map((r) => r.id)
    const allSelected = groupPendingIds.length > 0 && groupPendingIds.every((id) => selectedIds.has(id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const id of groupPendingIds) {
        if (allSelected) next.delete(id)
        else next.add(id)
      }
      return next
    })
  }

  const executeDecision = async (
    ids: number[],
    decision: 'approve' | 'reject' | 'revision_requested',
    remarks = ''
  ) => {
    if (!ids.length || busy) return
    setBusy(true)
    setBanner(null)
    try {
      const res = await api<{ message?: string; decidedCount?: number }>('/super-admin/field-approvals/decide', 'POST', {
        ids,
        decision,
        remarks: remarks.trim(),
      })
      const text =
        res?.message ||
        `${ids.length} field(s) marked as ${decision.replace('_', ' ')}.`
      setBanner({ ok: true, text })
      triggerGlobalToast({
        type: decision === 'approve' ? 'success' : 'info',
        title:
          decision === 'approve'
            ? 'FIELD APPROVED & SAVED LIVE'
            : decision === 'reject'
            ? 'FIELD REJECTED'
            : 'REVISION REQUESTED',
        description: text,
      })
      setSelectedIds(new Set())
      setRemarksModal(null)
      setRemarksInput('')
      await loadData()
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Decision failed. Live school profile was not modified.'
      setBanner({ ok: false, text: errText })
      triggerGlobalToast({ type: 'error', title: 'APPROVAL ACTION FAILED', description: errText })
    } finally {
      setBusy(false)
    }
  }

  const decideNewSchoolSubmission = async (schoolId: number, decision: 'approve' | 'reject') => {
    const note = decision === 'reject' ? (prompt('Enter rejection reason for this school submission:') || '') : ''
    if (decision === 'reject' && !note.trim()) return
    setBusy(true)
    try {
      await api(`/admin/submissions/${schoolId}/decide`, 'POST', { decision, note })
      setBanner({ ok: true, text: `School submission ${decision === 'approve' ? 'approved' : 'rejected'}.` })
      await loadData()
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Failed to process submission.' })
    } finally {
      setBusy(false)
    }
  }

  const fieldOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const r of records) map.set(r.fieldName, r.fieldLabel)
    return Array.from(map.entries())
  }, [records])

  return (
    <div className="space-y-5 pb-16 max-w-[1400px] mx-auto text-(--ad-ink)">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-(--ad-ink)">
            School Approval Management
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-(--ad-muted)">
            Review only the specific profile fields modified by school owners. Approved changes are saved permanently to the live database.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            ↻ Refresh
          </button>
          <Link
            href="/super-admin/school-registrations"
            className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
          >
            Claim Requests →
          </Link>
        </div>
      </div>

      {/* Top Mode Switch: Field-Level Profile Approvals vs New School Submissions */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 text-xs sm:text-sm font-semibold">
        <button
          type="button"
          onClick={() => {
            setTopTab('edits')
            router.push('/super-admin/submissions?tab=edits')
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 transition cursor-pointer ${
            topTab === 'edits' ? 'bg-[#0e1f4d] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>Field-Level Profile Approvals</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${topTab === 'edits' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'}`}>
            {summary.pending}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTopTab('submissions')
            router.push('/super-admin/submissions?tab=submissions')
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 transition cursor-pointer ${
            topTab === 'submissions' ? 'bg-[#0e1f4d] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>New School Submissions</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${topTab === 'submissions' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
            {submissions.length}
          </span>
        </button>
      </div>

      {banner && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 ${
            banner.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      <OtpChangeRequestsAdmin />

      {topTab === 'submissions' ? (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">School Name</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                      No new school submissions waiting for review.
                    </td>
                  </tr>
                ) : (
                  submissions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-[#0e1f4d]">{s.name}</td>
                      <td className="px-4 py-3 text-slate-600">{s.city}, {s.state}</td>
                      <td className="px-4 py-3 text-slate-600">{s.type}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 uppercase">
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decideNewSchoolSubmission(s.id, 'approve')}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decideNewSchoolSubmission(s.id, 'reject')}
                          className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(
              [
                ['pending', 'Pending Approvals', summary.pending, 'border-amber-200 bg-amber-50/60 text-amber-800'],
                ['approved', 'Approved', summary.approved, 'border-emerald-200 bg-emerald-50/60 text-emerald-800'],
                ['rejected', 'Rejected', summary.rejected, 'border-rose-200 bg-rose-50/60 text-rose-800'],
                ['revision_requested', 'Revision Requested', summary.revisionRequested, 'border-blue-200 bg-blue-50/60 text-blue-800'],
                ['history', 'Approval History', summary.total, 'border-slate-200 bg-white text-[#0e1f4d]'],
              ] as const
            ).map(([key, label, count, tone]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key)
                  setSelectedIds(new Set())
                }}
                className={`rounded-2xl border p-4 text-left transition cursor-pointer ${tone} ${
                  tab === key ? 'ring-2 ring-blue-600 shadow-xs' : 'hover:brightness-98'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">{label}</div>
                <div className="mt-1 text-2xl font-black">{count}</div>
              </button>
            ))}
          </div>

          {/* 5 Clear Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2 text-xs font-bold">
            {(
              [
                ['pending', `Pending Approvals (${summary.pending})`],
                ['approved', `Approved (${summary.approved})`],
                ['rejected', `Rejected (${summary.rejected})`],
                ['revision_requested', `Revision Requested (${summary.revisionRequested})`],
                ['history', `Approval History (${summary.total})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key)
                  setSelectedIds(new Set())
                }}
                className={`rounded-xl px-3.5 py-2 transition cursor-pointer ${
                  tab === key
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Search & Filters + Bulk Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search school, owner, or field..."
                className="h-9 min-w-[200px] flex-1 max-w-xs rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
              />
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="City"
                className="h-9 w-32 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
              />
              <select
                value={fieldFilter}
                onChange={(e) => setFieldFilter(e.target.value)}
                className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs outline-none"
              >
                <option value="">All changed fields</option>
                {fieldOptions.map(([k, lbl]) => (
                  <option key={k} value={k}>{lbl}</option>
                ))}
              </select>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                title="From date"
                className="h-9 rounded-xl border border-slate-300 px-2.5 text-xs outline-none"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                title="To date"
                className="h-9 rounded-xl border border-slate-300 px-2.5 text-xs outline-none"
              />
              {(search || cityFilter || fieldFilter || dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setCityFilter('')
                    setFieldFilter('')
                    setDateFrom('')
                    setDateTo('')
                  }}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>

            {/* Bulk Actions for Selected Pending Fields */}
            {tab === 'pending' && pendingRecordIds.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-semibold">
                  {selectedIds.size} selected
                </span>
                <button
                  type="button"
                  disabled={busy || selectedIds.size === 0}
                  onClick={() => void executeDecision(Array.from(selectedIds), 'approve')}
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                >
                  ✓ Approve Selected
                </button>
                <button
                  type="button"
                  disabled={busy || selectedIds.size === 0}
                  onClick={() => {
                    setRemarksInput('')
                    setRemarksModal({
                      ids: Array.from(selectedIds),
                      decision: 'reject',
                      title: `Reject ${selectedIds.size} Selected Field Change(s)`,
                    })
                  }}
                  className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                >
                  ✕ Reject Selected
                </button>
              </div>
            )}
          </div>

          {/* Expandable School Rows Table */}
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
              Loading field-level approval records…
            </div>
          ) : schools.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
              No field approval records found for <strong>{tab.replace('_', ' ')}</strong>.
            </div>
          ) : (
            <div className="space-y-3">
              {schools.map((group) => {
                const isExpanded = Boolean(expandedSchools[group.schoolId])
                const groupPendingIds = group.records.filter((r) => r.status === 'pending').map((r) => r.id)
                const allGroupSelected =
                  groupPendingIds.length > 0 && groupPendingIds.every((id) => selectedIds.has(id))

                return (
                  <div
                    key={group.schoolId}
                    className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden"
                  >
                    {/* School Row Header */}
                    <div
                      onClick={() =>
                        setExpandedSchools((prev) => ({ ...prev, [group.schoolId]: !prev[group.schoolId] }))
                      }
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 bg-slate-50/80 hover:bg-slate-100/70 cursor-pointer border-b border-slate-100"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-bold text-slate-500 w-4">
                          {isExpanded ? '▾' : '▸'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-sm text-[#0e1f4d] truncate">{group.schoolName}</h3>
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                              {group.records.length} Changed Field{group.records.length === 1 ? '' : 's'}
                            </span>
                            {group.pendingCount > 0 && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                {group.pendingCount} Pending
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {[group.city, group.state].filter(Boolean).join(', ')} · Owner: <strong>{group.ownerName || 'School Owner'}</strong>
                            {group.ownerEmail ? ` (${group.ownerEmail})` : ''} · Submitted {fmtDate(group.latestSubmittedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        {group.schoolSlug && (
                          <Link
                            href={`/schools/${group.schoolSlug}`}
                            target="_blank"
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View Live Page
                          </Link>
                        )}
                        {groupPendingIds.length > 0 && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void executeDecision(groupPendingIds, 'approve')}
                            className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            ✓ Approve All ({groupPendingIds.length})
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded Field-Level Diff Table (ONLY Changed Fields) */}
                    {isExpanded && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-white border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                            <tr>
                              {tab === 'pending' && (
                                <th className="px-3 py-2.5 w-8">
                                  <input
                                    type="checkbox"
                                    checked={allGroupSelected}
                                    onChange={() => toggleSelectGroup(group)}
                                    aria-label={`Select all fields for ${group.schoolName}`}
                                    className="size-3.5 rounded accent-blue-600 cursor-pointer"
                                  />
                                </th>
                              )}
                              <th className="px-4 py-2.5">Field</th>
                              <th className="px-4 py-2.5">Previous Value</th>
                              <th className="px-4 py-2.5">Submitted Value</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-4 py-2.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {group.records.map((rec) => (
                              <tr key={rec.id} className="hover:bg-slate-50/50 align-top">
                                {tab === 'pending' && (
                                  <td className="px-3 py-3">
                                    {rec.status === 'pending' && (
                                      <input
                                        type="checkbox"
                                        checked={selectedIds.has(rec.id)}
                                        onChange={() => toggleSelect(rec.id)}
                                        aria-label={`Select ${rec.fieldLabel}`}
                                        className="size-3.5 rounded accent-blue-600 cursor-pointer"
                                      />
                                    )}
                                  </td>
                                )}
                                <td className="px-4 py-3">
                                  <p className="font-bold text-[#0e1f4d]">{rec.fieldLabel}</p>
                                  <span className="text-[10px] text-slate-400">
                                    Rev #{rec.revisionNumber} · {fmtDate(rec.submittedAt)}
                                  </span>
                                </td>
                                <td className="px-4 py-3 max-w-xs">
                                  <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 text-slate-600 break-words whitespace-pre-wrap">
                                    {formatVal(rec.previousValue)}
                                  </div>
                                </td>
                                <td className="px-4 py-3 max-w-xs">
                                  <div className="rounded-lg bg-blue-50/70 border border-blue-200 px-2.5 py-1.5 font-semibold text-blue-950 break-words whitespace-pre-wrap">
                                    {formatVal(rec.submittedValue)}
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${STATUS_BADGE[rec.status]}`}
                                  >
                                    {STATUS_LABEL[rec.status]}
                                  </span>
                                  {rec.reviewedBy && (
                                    <p className="mt-1 text-[10px] text-slate-500">
                                      By {rec.reviewedBy}
                                      {rec.reviewedAt ? ` · ${fmtDate(rec.reviewedAt)}` : ''}
                                    </p>
                                  )}
                                  {rec.adminRemarks && (
                                    <p className="mt-1 rounded bg-amber-50 border border-amber-200 px-2 py-1 text-[11px] text-amber-900">
                                      Note: {rec.adminRemarks}
                                    </p>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  {rec.status === 'pending' ? (
                                    <div className="flex flex-wrap justify-end gap-1.5">
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void executeDecision([rec.id], 'approve')}
                                        className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => {
                                          setRemarksInput('')
                                          setRemarksModal({
                                            ids: [rec.id],
                                            decision: 'revision_requested',
                                            title: `Request Revision: ${rec.fieldLabel} (${rec.schoolName})`,
                                          })
                                        }}
                                        className="rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-800 hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                                      >
                                        Request Revision
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => {
                                          setRemarksInput('')
                                          setRemarksModal({
                                            ids: [rec.id],
                                            decision: 'reject',
                                            title: `Reject Change: ${rec.fieldLabel} (${rec.schoolName})`,
                                          })
                                        }}
                                        className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-slate-400">Logged in history</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Mandatory Remarks Modal for Reject / Request Revision */}
      {remarksModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-[#0e1f4d]">{remarksModal.title}</h3>
            <p className="text-xs text-slate-600">
              {remarksModal.decision === 'reject'
                ? 'The current approved value will remain unchanged on the live school profile. Explain why this change is rejected:'
                : 'Tell the school owner what needs to be corrected before resubmitting this field:'}
            </p>
            <textarea
              rows={3}
              value={remarksInput}
              onChange={(e) => setRemarksInput(e.target.value)}
              placeholder="Enter clear admin remarks for the school owner..."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs outline-none focus:border-blue-600"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemarksModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !remarksInput.trim()}
                onClick={() => void executeDecision(remarksModal.ids, remarksModal.decision, remarksInput)}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer ${
                  remarksModal.decision === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {busy ? 'Saving…' : remarksModal.decision === 'reject' ? 'Confirm Reject' : 'Send Revision Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
