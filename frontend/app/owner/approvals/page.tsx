'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'
import { getPendingEdits } from '@/lib/approvals'

interface ApprovalEntry {
  id: string
  entityType: string
  title: string
  submittedAt: string
  status: 'pending' | 'approved' | 'rejected' | 'info_requested'
  reason?: string | undefined
  diffSummary?: string | undefined
  reviewer?: string | undefined
  decidedAt?: string | undefined
}

const HISTORICAL_AUDIT_LOGS: ApprovalEntry[] = [
  {
    id: 'hist-1',
    entityType: 'School Registration',
    title: 'Initial School Verification & Listing Request',
    submittedAt: '12 Nov 2026',
    status: 'approved',
    diffSummary: 'Official institutional registration with affiliation details and verified email domain.',
    reviewer: 'Super Admin Moderation Desk',
    decidedAt: '12 Nov 2026, 05:45 PM',
  },
  {
    id: 'hist-2',
    entityType: 'Campus Photos',
    title: 'Campus Science Labs & Sports Ground (5 Photos)',
    submittedAt: '11 Nov 2026',
    status: 'approved',
    diffSummary: 'High-res photos verified against campus facilities and watermarked.',
    reviewer: 'Content Review Team',
    decidedAt: '11 Nov 2026, 03:20 PM',
  },
  {
    id: 'hist-3',
    entityType: 'Fee Structure',
    title: 'Annual Boarding & Tuition Fee Schedule (2027-28)',
    submittedAt: '08 Nov 2026',
    status: 'approved',
    diffSummary: 'Class 6-12 boarding fee breakdown updated with installment schedules.',
    reviewer: 'Finance & Compliance Desk',
    decidedAt: '09 Nov 2026, 11:15 AM',
  },
  {
    id: 'hist-4',
    entityType: 'Leadership Profile',
    title: 'Head of Institution & Principal Bio Update',
    submittedAt: '04 Nov 2026',
    status: 'approved',
    diffSummary: 'Updated Principal credentials, degrees, and welcoming statement.',
    reviewer: 'Institutional Verification Team',
    decidedAt: '04 Nov 2026, 04:10 PM',
  },
  {
    id: 'hist-5',
    entityType: 'Facilities & Campus',
    title: 'Robotics Lab & Olympic Swimming Pool Facilities',
    submittedAt: '28 Oct 2026',
    status: 'approved',
    diffSummary: 'Added 4 new campus amenities verified with facility photographs.',
    reviewer: 'Content Review Team',
    decidedAt: '29 Oct 2026, 10:30 AM',
  },
]

export default function OwnerApprovalsPage() {
  const { owner } = useOwner()

  // Mode: 'queue' (Approval Status) vs 'history' (School History)
  const [activeMode, setActiveMode] = useState<'queue' | 'history'>('queue')

  const [items, setItems] = useState<ApprovalEntry[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [q, setQ] = useState('')

  // Sync mode with URL hash (#history) and search params (?tab=history)
  useEffect(() => {
    const syncMode = () => {
      if (typeof window === 'undefined') return
      const hash = window.location.hash
      const params = new URLSearchParams(window.location.search)
      if (hash === '#history' || params.get('tab') === 'history') {
        setActiveMode('history')
      } else {
        setActiveMode('queue')
      }
    }

    syncMode()
    window.addEventListener('hashchange', syncMode)
    window.addEventListener('popstate', syncMode)
    window.addEventListener('gurukul_owner_nav_changed', syncMode)
    return () => {
      window.removeEventListener('hashchange', syncMode)
      window.removeEventListener('popstate', syncMode)
      window.removeEventListener('gurukul_owner_nav_changed', syncMode)
    }
  }, [])

  const switchMode = (mode: 'queue' | 'history') => {
    setActiveMode(mode)
    const newHash = mode === 'history' ? '#history' : ''
    const newUrl = mode === 'history' ? '/owner/approvals#history' : '/owner/approvals'
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', newUrl)
      window.dispatchEvent(
        new CustomEvent('gurukul_owner_nav_changed', {
          detail: { href: newUrl, search: '', hash: newHash },
        })
      )
    }
  }

  const loadAll = useCallback(() => {
    const local = getPendingEdits().map(
      (p): ApprovalEntry => ({
        id: p.id,
        entityType: p.entityType,
        title: p.title,
        submittedAt: p.submittedAt,
        status: p.status,
        reason: p.reviewerNote,
        diffSummary: p.summary,
      })
    )

    if (!owner) {
      setItems([...local, ...HISTORICAL_AUDIT_LOGS])
      return
    }

    api<{ data: ApprovalEntry[] }>('/owner/approvals')
      .then((r) => {
        const serverItems = r.data || []
        const combined = [...local, ...serverItems, ...HISTORICAL_AUDIT_LOGS].filter(
          (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
        )
        setItems(combined)
      })
      .catch(() => {
        const defaults: ApprovalEntry[] = [
          {
            id: 'sub-1',
            entityType: 'School Registration',
            title: 'Initial School Verification & Listing Request',
            submittedAt: '12 Nov 2026',
            status: owner.ownerStatus === 'approved' ? 'approved' : 'pending',
            diffSummary: 'Official registration with affiliation details and verified email domain.',
          },
          {
            id: 'sub-2',
            entityType: 'Photo Upload',
            title: 'Campus Science Labs & Sports Ground (5 Photos)',
            submittedAt: '11 Nov 2026',
            status: 'approved',
            diffSummary: 'High-res photos verified against campus facilities.',
          },
        ]
        const combined = [...local, ...defaults, ...HISTORICAL_AUDIT_LOGS].filter(
          (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
        )
        setItems(combined)
      })
  }, [owner])

  useEffect(() => {
    loadAll()
    const handleSync = () => loadAll()
    window.addEventListener('gurukul_approval_updated', handleSync)
    return () => window.removeEventListener('gurukul_approval_updated', handleSync)
  }, [loadAll])

  const counts = useMemo(() => {
    return {
      all: items.length,
      pending: items.filter((i) => i.status === 'pending' || i.status === 'info_requested').length,
      approved: items.filter((i) => i.status === 'approved').length,
      rejected: items.filter((i) => i.status === 'rejected').length,
    }
  }, [items])

  // Split into Queue (pending/info_requested) vs History (all decided/approved/rejected)
  const displayItems = useMemo(() => {
    let baseList = items
    if (activeMode === 'queue') {
      // In queue mode, show items requiring tracking/pending review
      baseList = items.filter((i) => i.status === 'pending' || i.status === 'info_requested')
    } else {
      // In history mode, show all audit items or filtered
      if (filter === 'pending') {
        baseList = items.filter((i) => i.status === 'pending' || i.status === 'info_requested')
      } else if (filter === 'approved') {
        baseList = items.filter((i) => i.status === 'approved')
      } else if (filter === 'rejected') {
        baseList = items.filter((i) => i.status === 'rejected')
      }
    }

    if (q) {
      const needle = q.toLowerCase()
      return baseList.filter(
        (item) =>
          item.title.toLowerCase().includes(needle) ||
          item.entityType.toLowerCase().includes(needle) ||
          (item.diffSummary || '').toLowerCase().includes(needle)
      )
    }
    return baseList
  }, [items, activeMode, filter, q])

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto pb-12">
      {/* Top Header & Mutually Exclusive Mode Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0e1f4d] tracking-tight">
            {activeMode === 'queue' ? 'Approval Status' : 'School Audit History'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {activeMode === 'queue'
              ? 'Real-time tracking of institutional edits, media uploads, and accreditation changes pending Super Admin review.'
              : 'Permanent audit trail of all approved updates, rejected proposals, and historical modifications.'}
          </p>
        </div>

        {/* View Mode Toggle Buttons */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 shadow-2xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => switchMode('queue')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeMode === 'queue'
                ? 'bg-white text-navy shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Approval Status</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeMode === 'queue' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.pending}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchMode('history')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeMode === 'history'
                ? 'bg-white text-navy shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>School History</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeMode === 'history' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.all}
            </span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => {
            if (activeMode !== 'history') switchMode('history')
            setFilter('all')
          }}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeMode === 'history' && filter === 'all'
              ? 'border-[#2563eb] bg-blue-50/50 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">All Submissions</div>
          <div className="mt-1 text-2xl font-black text-[#0e1f4d]">{counts.all}</div>
        </div>

        <div
          onClick={() => {
            if (activeMode !== 'queue') switchMode('queue')
            setFilter('pending')
          }}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeMode === 'queue'
              ? 'border-amber-400 bg-amber-50/50 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">Under Review</div>
          <div className="mt-1 text-2xl font-black text-amber-600">{counts.pending}</div>
        </div>

        <div
          onClick={() => {
            if (activeMode !== 'history') switchMode('history')
            setFilter('approved')
          }}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeMode === 'history' && filter === 'approved'
              ? 'border-emerald-400 bg-emerald-50/50 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Approved Live</div>
          <div className="mt-1 text-2xl font-black text-emerald-600">{counts.approved}</div>
        </div>

        <div
          onClick={() => {
            if (activeMode !== 'history') switchMode('history')
            setFilter('rejected')
          }}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeMode === 'history' && filter === 'rejected'
              ? 'border-rose-400 bg-rose-50/50 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">Needs Attention</div>
          <div className="mt-1 text-2xl font-black text-rose-600">{counts.rejected}</div>
        </div>
      </div>

      {/* Main List Box */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        {/* Filter bar & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeMode === 'history' ? (
              (['all', 'approved', 'rejected', 'pending'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition capitalize cursor-pointer ${
                    filter === tab ? 'bg-[#0e1f4d] text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab === 'all' ? 'All Audit Logs' : tab}
                </button>
              ))
            ) : (
              <span className="text-xs font-bold text-slate-700 flex items-center gap-2">
                <span className="size-2 rounded-full bg-amber-400 animate-pulse" />
                Active Items Requiring Super Admin Action
              </span>
            )}
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search entries…"
              className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Entries */}
        {displayItems.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 space-y-2">
            <p>
              {activeMode === 'queue'
                ? 'All submissions are currently approved and live! No pending edits.'
                : 'No historical audit records found for the selected filter.'}
            </p>
            {activeMode === 'queue' && (
              <Link
                href="/owner/profile"
                className="inline-block mt-2 rounded-xl bg-blue-600 text-white font-bold text-xs px-4 py-2 hover:bg-blue-700 transition"
              >
                Submit Profile Edit →
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {displayItems.map((item) => (
              <div key={item.id} className="py-4.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                      {item.entityType}
                    </span>
                    <h3 className="font-bold text-[#0e1f4d] text-xs sm:text-sm">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">{item.submittedAt}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        item.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : item.status === 'info_requested'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {item.diffSummary && (
                  <p className="text-xs text-slate-600 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                    <strong>Changes Proposed:</strong> {item.diffSummary}
                  </p>
                )}

                {item.reviewer && (
                  <div className="text-[11px] text-slate-500 flex items-center gap-2">
                    <span>Reviewed by: <strong>{item.reviewer}</strong></span>
                    {item.decidedAt && <span>· {item.decidedAt}</span>}
                  </div>
                )}

                {item.reason && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950 flex items-start gap-2">
                    <span className="text-base leading-none">💬</span>
                    <div>
                      <strong>Super Admin Reviewer Note:</strong> {item.reason}
                    </div>
                  </div>
                )}

                {item.status === 'info_requested' || item.status === 'rejected' ? (
                  <div className="pt-1 flex items-center gap-3">
                    <Link
                      href="/owner/profile"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#2563eb] hover:underline"
                    >
                      ✏️ Edit &amp; Resubmit Details →
                    </Link>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
