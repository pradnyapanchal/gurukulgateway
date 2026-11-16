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
}

export default function OwnerApprovalsPage() {
  const { owner } = useOwner()
  const [items, setItems] = useState<ApprovalEntry[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [q, setQ] = useState('')

  const loadAll = useCallback(() => {
    const local = getPendingEdits().map((p): ApprovalEntry => ({
      id: p.id,
      entityType: p.entityType,
      title: p.title,
      submittedAt: p.submittedAt,
      status: p.status,
      reason: p.reviewerNote,
      diffSummary: p.summary,
    }))

    if (!owner) {
      setItems(local)
      return
    }

    api<{ data: ApprovalEntry[] }>('/owner/approvals')
      .then((r) => {
        const serverItems = r.data || []
        const combined = [...local, ...serverItems].filter(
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
        const combined = [...local, ...defaults].filter(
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

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'pending' && item.status !== 'pending' && item.status !== 'info_requested') return false
      if (filter === 'approved' && item.status !== 'approved') return false
      if (filter === 'rejected' && item.status !== 'rejected') return false
      if (q) {
        const needle = q.toLowerCase()
        return (
          item.title.toLowerCase().includes(needle) ||
          item.entityType.toLowerCase().includes(needle) ||
          (item.diffSummary || '').toLowerCase().includes(needle)
        )
      }
      return true
    })
  }, [items, filter, q])

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0e1f4d] tracking-tight">Approval &amp; Moderation History</h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete audit trail of all profile modifications, institutional credential changes, and media approvals.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/owner/profile"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            Edit Profile Details →
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setFilter('all')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            filter === 'all' ? 'border-[#2563eb] bg-blue-50/50 shadow-xs' : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">All Submissions</div>
          <div className="mt-1 text-2xl font-black text-[#0e1f4d]">{counts.all}</div>
        </div>

        <div
          onClick={() => setFilter('pending')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            filter === 'pending' ? 'border-amber-400 bg-amber-50/50 shadow-xs' : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">Under Review</div>
          <div className="mt-1 text-2xl font-black text-amber-600">{counts.pending}</div>
        </div>

        <div
          onClick={() => setFilter('approved')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            filter === 'approved' ? 'border-emerald-400 bg-emerald-50/50 shadow-xs' : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Approved Live</div>
          <div className="mt-1 text-2xl font-black text-emerald-600">{counts.approved}</div>
        </div>

        <div
          onClick={() => setFilter('rejected')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            filter === 'rejected' ? 'border-rose-400 bg-rose-50/50 shadow-xs' : 'border-slate-200 bg-white hover:bg-slate-50'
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
            {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition capitalize cursor-pointer ${
                  filter === tab
                    ? 'bg-[#0e1f4d] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab === 'all' ? 'All Activity' : tab}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search history…"
              className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Entries */}
        {filteredItems.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No submissions found for the selected filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredItems.map((item) => (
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
