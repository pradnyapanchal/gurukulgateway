'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { parentApi, type ParentEnquiry } from '@/lib/parent-api'

const STAGES = [
  { key: 'new', label: '1. Enquiry Sent' },
  { key: 'contacted', label: '2. School in Touch' },
  { key: 'visit_planned', label: '3. Campus Tour' },
  { key: 'applied', label: '4. Application Review' },
  { key: 'admitted', label: '5. Admission Offered' },
]

function getStageStep(stage?: string): number {
  if (!stage) return 1
  switch (stage) {
    case 'new':
      return 1
    case 'contacted':
    case 'in_discussion':
      return 2
    case 'visit_planned':
      return 3
    case 'applied':
      return 4
    case 'admitted':
      return 5
    case 'lost':
    case 'closed':
      return -1
    default:
      return 2
  }
}

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<ParentEnquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [activeEnquiry, setActiveEnquiry] = useState<ParentEnquiry | null>(null)
  const [followUpText, setFollowUpText] = useState('')
  const [sendingFollowUp, setSendingFollowUp] = useState(false)
  const [expandedTimelineId, setExpandedTimelineId] = useState<string | null>(null)

  const loadEnquiries = () => {
    setLoading(true)
    parentApi.getEnquiries()
      .then((res) => setEnquiries(res.data.enquiries || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadEnquiries()
  }, [])

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeEnquiry || !followUpText.trim()) return
    setSendingFollowUp(true)
    try {
      await parentApi.sendFollowUp(activeEnquiry.id, followUpText.trim())
      alert('Follow-up message delivered to school admissions desk.')
      setFollowUpText('')
      setActiveEnquiry(null)
      loadEnquiries()
    } catch {
      alert('Failed to send follow-up message')
    } finally {
      setSendingFollowUp(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Enquiries & Real-Time Tracking</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time step-by-step progress tracking synced with School Owner & Admissions Desk.
          </p>
        </div>
        <Link
          href="/enquire"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
        >
          Enquire at New School
        </Link>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : enquiries.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">💬</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No enquiries submitted yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            You can enquire with any school about class availability, fees, or visit arrangements.
          </p>
        </div>
      ) : (
        <div className="grid gap-5">
          {enquiries.map((enq) => {
            const currentStep = getStageStep(enq.leadStage || enq.status)
            const isClosed = currentStep === -1
            const isExpanded = expandedTimelineId === enq.id

            return (
              <div
                key={enq.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 hover:shadow-xs transition"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{enq.schoolName}</h3>
                    <p className="text-xs text-slate-500">
                      {enq.city} · Class: {enq.classApplying || 'General'} · Student/Parent: {enq.parentName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold capitalize border ${
                        isClosed
                          ? 'bg-slate-100 text-slate-600 border-slate-200'
                          : currentStep >= 4
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      {enq.leadStageDisplay || (enq.status === 'contacted' ? 'School in Touch' : enq.status)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(enq.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Real-Time Stepper Bar */}
                {!isClosed ? (
                  <div className="space-y-2 py-1">
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2 text-center">
                      {STAGES.map((s, idx) => {
                        const stepNum = idx + 1
                        const isDone = currentStep >= stepNum
                        const isCurrent = currentStep === stepNum
                        return (
                          <div key={s.key} className="space-y-1">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${
                                isDone ? 'bg-blue-600' : 'bg-slate-200'
                              } ${isCurrent ? 'ring-2 ring-blue-300' : ''}`}
                            />
                            <p
                              className={`text-[9px] sm:text-[10px] font-bold leading-tight ${
                                isCurrent
                                  ? 'text-blue-700 font-black'
                                  : isDone
                                  ? 'text-slate-800'
                                  : 'text-slate-400'
                              }`}
                            >
                              {s.label}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-slate-50 text-xs text-slate-600 italic">
                    This inquiry thread has been marked closed or archived.
                  </div>
                )}

                {/* Original Parent Enquiry */}
                <div className="p-3.5 rounded-2xl bg-slate-50 text-xs text-slate-700">
                  <p className="font-bold text-slate-900 mb-1">Your Initial Message:</p>
                  <p className="leading-relaxed">{enq.message || 'General admissions inquiry.'}</p>
                </div>

                {/* School Response */}
                {enq.responseNote ? (
                  <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs text-blue-950 space-y-1.5 shadow-2xs">
                    <p className="font-bold text-blue-900 flex items-center gap-1.5">
                      <span>🏫</span> Official Response from School Admissions Desk:
                    </p>
                    <p className="leading-relaxed font-medium">{enq.responseNote}</p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    Waiting for school admissions officer to reply directly via portal / phone...
                  </p>
                )}

                {/* Parent Follow-up */}
                {enq.followUpMessage && (
                  <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950">
                    <p className="font-bold text-amber-900 mb-1">Your Follow-up:</p>
                    <p className="leading-relaxed">{enq.followUpMessage}</p>
                  </div>
                )}

                {/* Real-time Timeline History (expandable) */}
                {enq.events && enq.events.length > 0 && (
                  <div className="border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setExpandedTimelineId(isExpanded ? null : enq.id)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isExpanded ? '▲ Hide Step-by-Step Activity' : `▼ View Real-Time Process Steps (${enq.events.length})`}</span>
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-2 pl-3 border-l-2 border-blue-200 animate-in fade-in">
                        {enq.events.map((ev) => (
                          <div key={ev.id} className="text-xs space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">{ev.author}</span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {new Date(ev.createdAt).toLocaleString()}
                              </span>
                            </div>
                            {ev.message && <p className="text-slate-600">{ev.message}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Action buttons */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/schools/${encodeURIComponent(enq.schoolSlug || String(enq.schoolId))}`}
                      className="text-xs font-semibold text-slate-500 hover:text-blue-600 transition"
                    >
                      View School Profile →
                    </Link>
                    <Link
                      href="/account/visits"
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Schedule Campus Visit
                    </Link>
                  </div>

                  {!enq.followUpMessage && (
                    <button
                      onClick={() => setActiveEnquiry(enq)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
                    >
                      Send Follow-up Message
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Follow-up Modal */}
      {activeEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <h2 className="text-base font-bold text-slate-900 mb-1">Send Follow-up Message</h2>
            <p className="text-xs text-slate-500 mb-3">To: {activeEnquiry.schoolName}</p>
            <form onSubmit={handleSendFollowUp} className="space-y-4">
              <textarea
                rows={3}
                required
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                placeholder="Type your follow-up query for the school admissions desk..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveEnquiry(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingFollowUp}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {sendingFollowUp ? 'Sending...' : 'Deliver Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
