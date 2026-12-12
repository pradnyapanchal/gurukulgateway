'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { LeadItem } from './types'

interface LeadsListProps {
  leads: LeadItem[]
  onSelectLead: (id: string) => void
  onBulkStageChange: (ids: string[], targetStage: string) => void
  isAdmin?: boolean
  isFreePlan?: boolean
}

export default function LeadsList({
  leads = [],
  onSelectLead,
  onBulkStageChange,
  isAdmin = false,
  isFreePlan = false,
}: Readonly<LeadsListProps>) {
  const safeLeads = Array.isArray(leads) ? leads : []
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkStage, setBulkStage] = useState('contacted')

  const toggleSelectAll = () => {
    if (selectedIds.length === safeLeads.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(safeLeads.map((l) => l.id))
    }
  }

  const toggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleApplyBulk = () => {
    if (selectedIds.length === 0) return
    onBulkStageChange(selectedIds, bulkStage)
    setSelectedIds([])
  }

  return (
    <div className="space-y-3">
      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0e1f4d] p-3 text-white shadow-md">
          <span className="text-xs font-semibold">
            {selectedIds.length} lead{selectedIds.length > 1 ? 's' : ''} selected
          </span>
          {isFreePlan ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-amber-300 font-semibold">🔒 Stage changes locked on Free Plan</span>
              <Link
                href="/owner/subscription"
                className="rounded-lg bg-amber-500 hover:bg-amber-600 px-3 py-1 text-xs font-bold text-white transition"
              >
                Upgrade to Paid Plan →
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-300">Change stage to:</span>
              <select
                value={bulkStage}
                onChange={(e) => setBulkStage(e.target.value)}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="contacted">Contacted</option>
                <option value="visit_planned">Visit planned</option>
                <option value="applied">Applied</option>
                <option value="admitted">Admitted</option>
                <option value="lost">Lost</option>
              </select>
              <button
                type="button"
                onClick={handleApplyBulk}
                className="rounded-lg bg-[#2563eb] px-3.5 py-1 text-xs font-semibold text-white hover:bg-blue-600 transition"
              >
                Apply to Selected
              </button>
            </div>
          )}
        </div>
      )}

      {/* Paged Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    checked={safeLeads.length > 0 && selectedIds.length === safeLeads.length}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300"
                  />
                </th>
                <th className="p-3">Parent & Child</th>
                {isAdmin && <th className="p-3">School</th>}
                <th className="p-3">Class</th>
                <th className="p-3">Source</th>
                <th className="p-3">Stage</th>
                <th className="p-3">Follow-up</th>
                <th className="p-3">Flags</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {safeLeads.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="p-8 text-center text-slate-400 italic">
                    No leads found matching current filters.
                  </td>
                </tr>
              ) : (
                safeLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => onSelectLead(lead.id)}
                    className="hover:bg-slate-50/80 transition cursor-pointer"
                  >
                    <td className="p-3" onClick={(e) => toggleSelectOne(lead.id, e)}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={() => {}}
                        className="rounded border-slate-300 pointer-events-none"
                      />
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{lead.parentName || 'Parent'}</div>
                      <div className="text-[11px] text-slate-500">
                        <span>Student: <strong className="text-slate-800">{lead.childName || lead.studentName || 'Student'}</strong></span>
                        {(isFreePlan || lead.contactLocked || lead.isMasked) ? (
                          <div className="mt-1 space-y-0.5">
                            <div className="text-[11px] font-mono text-amber-900 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 inline-flex flex-wrap items-center gap-1.5">
                              <span>🔒 {lead.phone || 'XXXXXXXXXX'}</span>
                              <span>•</span>
                              <span>{lead.email || 'u******@***.com'}</span>
                            </div>
                            <div>
                              <Link
                                href="/owner/subscription"
                                onClick={(e) => e.stopPropagation()}
                                className="text-[10px] font-bold text-blue-700 hover:underline"
                              >
                                Upgrade Your Plan to unlock →
                              </Link>
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] font-mono text-slate-700 mt-0.5">
                            {lead.phone || 'No phone'} {lead.email ? `• ${lead.email}` : ''}
                          </div>
                        )}
                        {lead.message && (
                          <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1" title={lead.message}>
                            {lead.message}
                          </div>
                        )}
                      </div>
                    </td>
                    {isAdmin && (
                      <td className="p-3 font-medium text-slate-800">
                        {lead.schoolName}
                      </td>
                    )}
                    <td className="p-3 text-slate-600">
                      <div className="font-medium text-slate-900">{lead.classApplying || 'Class N/A'}</div>
                      {lead.preferredBoard && (
                        <div className="text-[10px] font-semibold text-indigo-700">{lead.preferredBoard}</div>
                      )}
                      <div className="text-[10px] text-slate-500">
                        {[lead.city || lead.schoolCity, lead.state || lead.schoolState, lead.country || 'India'].filter(Boolean).join(', ')}
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 uppercase">
                        {lead.source}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                        {lead.stageLabel || 'New'}
                      </span>
                    </td>
                    <td className="p-3">
                      {lead.followUpAt ? (
                        <span
                          className={`text-[11px] font-medium ${
                            lead.isFollowUpOverdue
                              ? 'text-rose-600 font-bold'
                              : lead.isFollowUpToday
                              ? 'text-amber-600 font-bold'
                              : 'text-slate-600'
                          }`}
                        >
                          {new Date(lead.followUpAt).toLocaleDateString()}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      {lead.noReply48h && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          48h
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectLead(lead.id)
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-600"
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
