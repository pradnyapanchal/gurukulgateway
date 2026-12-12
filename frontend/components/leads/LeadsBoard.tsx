'use client'

import type { LeadItem } from './types'

interface LeadsBoardProps {
  leads: LeadItem[]
  onSelectLead: (id: string) => void
  onMoveStage: (id: string, stage: string) => void
  isAdmin?: boolean
  isFreePlan?: boolean
}

const COLUMNS = [
  { key: 'new', label: 'New', badgeBg: 'bg-blue-50 text-blue-700 border-blue-200' },
  { key: 'contacted', label: 'Contacted', badgeBg: 'bg-amber-50 text-amber-700 border-amber-200' },
  { key: 'visit_planned', label: 'Visit planned', badgeBg: 'bg-purple-50 text-purple-700 border-purple-200' },
  { key: 'applied', label: 'Applied', badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { key: 'admitted', label: 'Admitted', badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { key: 'lost', label: 'Lost', badgeBg: 'bg-rose-50 text-rose-700 border-rose-200' },
] as const

export default function LeadsBoard({
  leads = [],
  onSelectLead,
  onMoveStage,
  isAdmin = false,
  isFreePlan = false,
}: Readonly<LeadsBoardProps>) {
  const safeLeads = Array.isArray(leads) ? leads : []

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 pt-1 w-full [scrollbar-width:thin] select-none">
      {COLUMNS.map((col) => {
        const colLeads = safeLeads.filter((l) => l.stage === col.key)
        return (
          <div
            key={col.key}
            className="flex flex-col rounded-2xl border border-slate-200/90 bg-slate-50/80 p-3.5 w-[280px] shrink-0 min-h-[500px] max-h-[calc(100vh-14rem)] overflow-hidden shadow-2xs"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
              <div className="flex items-center gap-2">
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${col.badgeBg}`}>
                  {col.label}
                </span>
                <span className="text-xs font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                  {colLeads.length}
                </span>
              </div>
            </div>

            {/* Column Cards */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {colLeads.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 italic">No leads in this stage</div>
              ) : (
                colLeads.map((lead) => (
                  <div
                    key={lead.id}
                    onClick={() => onSelectLead(lead.id)}
                    className="group relative rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs hover:shadow-md hover:border-blue-300 transition cursor-pointer space-y-2"
                  >
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-1">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 uppercase">
                        {lead.source}
                      </span>
                      {lead.noReply48h && (
                        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800" title="No reply for over 48 hours">
                          ⚠️ 48h
                        </span>
                      )}
                    </div>

                    {/* Names & Standard */}
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition line-clamp-1">
                          {lead.childName || lead.studentName || 'Student Applicant'}
                        </h4>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 shrink-0">
                          {lead.classApplying || 'Class 6'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                        Parent: <span className="font-semibold text-slate-800">{lead.parentName || 'Parent'}</span>
                      </p>
                    </div>

                    {/* Location: City, State, Country */}
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 line-clamp-1">
                      <span>📍</span>
                      <span>
                        {[lead.city || lead.schoolCity, lead.state || lead.schoolState, lead.country || 'India']
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>

                    {lead.preferredBoard && (
                      <div className="text-[10px] font-semibold text-indigo-700 line-clamp-1">
                        📚 Board: {lead.preferredBoard}
                      </div>
                    )}

                    {/* Phone & Email: Masked on Free Plan vs Unmasked on Paid */}
                    {(isFreePlan || lead.contactLocked || lead.isMasked) ? (
                      <div className="rounded-lg bg-amber-50/90 border border-amber-200/90 px-2 py-1.5 text-[10px] text-amber-900 space-y-0.5">
                        <div className="font-mono font-bold text-amber-950">🔒 {lead.phone || 'XXXXXXXXXX'}</div>
                        <div className="font-mono text-amber-800 truncate">{lead.email || 'u******@***.com'}</div>
                        <div className="text-[9px] font-bold text-blue-700 pt-0.5">Upgrade Your Plan to unlock</div>
                      </div>
                    ) : (
                      <div className="rounded-lg bg-emerald-50/90 border border-emerald-200 px-2 py-1 text-[11px] font-mono text-emerald-950 flex flex-col gap-0.5">
                        <span className="font-bold">📞 {lead.phone || 'No phone'}</span>
                        {lead.email && <span className="text-[10px] text-slate-600 truncate">✉️ {lead.email}</span>}
                      </div>
                    )}

                    {/* School (for Super Admin) */}
                    {isAdmin && (
                      <p className="text-[11px] font-medium text-slate-600 line-clamp-1">
                        🏫 {lead.schoolName}
                      </p>
                    )}

                    {/* Follow-up reminder flags */}
                    {lead.isFollowUpOverdue && (
                      <div className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700">
                        🚨 Follow-up overdue
                      </div>
                    )}
                    {lead.isFollowUpToday && (
                      <div className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">
                        🔔 Follow-up today
                      </div>
                    )}

                    {/* Quick Stage Move Dropdown */}
                    <div
                      className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span>Stage:</span>
                      {isFreePlan ? (
                        <span className="font-semibold text-slate-600 flex items-center gap-1 text-[10px] bg-slate-100/80 px-2 py-0.5 rounded border border-slate-200" title="Stage is locked to New on the Free plan. Upgrade to advance lead stages.">
                          <span>New</span>
                          <span>🔒</span>
                        </span>
                      ) : (
                        <select
                          value={lead.stage}
                          onChange={(e) => onMoveStage(lead.id, e.target.value)}
                          className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-700 outline-none hover:border-blue-400 cursor-pointer"
                        >
                          {COLUMNS.map((c) => (
                            <option key={c.key} value={c.key}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
