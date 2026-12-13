'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import type { LeadItem, LeadEventItem, LeadTemplateItem } from './types'

interface LeadDrawerProps {
  leadId: string | null
  isOpen: boolean
  onClose: () => void
  onUpdated: () => void
  apiPrefix: '/api/super-admin' | '/api/owner'
  templates: LeadTemplateItem[]
  isAdmin?: boolean
  isFreePlan?: boolean
}

const STAGES = [
  { key: 'new', label: 'New', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { key: 'contacted', label: 'Contacted', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { key: 'visit_planned', label: 'Visit planned', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { key: 'applied', label: 'Applied', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { key: 'admitted', label: 'Admitted', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { key: 'lost', label: 'Lost', color: 'bg-rose-100 text-rose-800 border-rose-200' },
] as const

export default function LeadDrawer({
  leadId,
  isOpen,
  onClose,
  onUpdated,
  apiPrefix,
  templates = [],
  isAdmin = false,
  isFreePlan = false,
}: Readonly<LeadDrawerProps>) {
  const [lead, setLead] = useState<LeadItem | null>(null)
  const [entitlement, setEntitlement] = useState<{
    planName?: string
    leadLimit?: number | null
    isUnlimited?: boolean
    leadsUsed?: number
    leadsRemaining?: number | null
    limitReached?: boolean
    canUnlockMore?: boolean
  } | null>(null)
  const [events, setEvents] = useState<LeadEventItem[]>([])
  const [possibleDuplicates, setPossibleDuplicates] = useState<LeadItem[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Drawer Form States
  const [noteText, setNoteText] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [lostReasonInput, setLostReasonInput] = useState('')
  const [showLostModal, setShowLostModal] = useState(false)

  // Template Reply State
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [replyMessage, setReplyMessage] = useState('')

  // Direct Call Logger
  const [callResult, setCallResult] = useState<'accepted' | 'will_inform_later' | 'rejected' | 'not_reachable' | 'wrong_number'>('will_inform_later')
  const [decisionDueDate, setDecisionDueDate] = useState<string>('')
  const [rejectionReason, setRejectionReason] = useState<string>('Fees too high')
  const [callNotes, setCallNotes] = useState<string>('')

  // Manual Record Logger
  const [showManualModal, setShowManualModal] = useState(false)
  const [manualEntryType, setManualEntryType] = useState<string>('contact_outside_call')
  const [manualEntryDate, setManualEntryDate] = useState<string>('')
  const [manualNotes, setManualNotes] = useState<string>('')
  const [manualTag, setManualTag] = useState<string>('')

  useEffect(() => {
    if (!isOpen || !leadId) {
      setLead(null)
      return
    }

    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    api<any>(`${apiPrefix}/leads/${leadId}`)
      .then((res: any) => {
        const leadData = res?.data?.lead || res?.data || res?.lead
        if (!leadData) {
          setErrorMsg('Lead details not found')
          return
        }
        setLead(leadData)
        if (res?.data?.entitlement) setEntitlement(res.data.entitlement)
        setEvents(res?.data?.events || res?.data?.timeline || res?.events || [])
        setPossibleDuplicates(res?.data?.possibleDuplicates || res?.data?.duplicates || [])
        setFollowUpDate(leadData?.followUpAt ? String(leadData.followUpAt).substring(0, 16) : '')
        setAssignedTo(leadData?.assignedTo || '')
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load lead details')
      })
      .finally(() => setLoading(false))
  }, [isOpen, leadId, apiPrefix])

  if (!isOpen) return null

  // Replace placeholders in template
  const handleSelectTemplate = (tmplId: string) => {
    setSelectedTemplateId(tmplId)
    const tmpl = (templates ?? []).find((t) => t.id === tmplId)
    if (!tmpl || !lead) return

    let text = tmpl.body
    text = text.replace(/{parent}/g, lead.parentName || 'Parent')
    text = text.replace(/{child}/g, lead.childName || 'Child')
    text = text.replace(/{school}/g, lead.schoolName || 'our school')
    text = text.replace(/{class}/g, lead.classApplying || 'the requested class')
    setReplyMessage(text)
  }

  // Stage change
  const handleStageChange = async (targetStage: string, lostReason?: string) => {
    if (!lead) return
    if (targetStage === 'lost' && !lostReason) {
      setShowLostModal(true)
      return
    }

    setBusy(true)
    setErrorMsg(null)
    try {
      const res: any = await api<any>(`${apiPrefix}/leads/${lead.id}`, 'PATCH', {
        stage: targetStage,
        lostReason: lostReason || undefined,
      })
      const updated = res?.data?.lead || res?.data || res
      setLead(updated)
      setSuccessMsg(`Stage updated to "${updated?.stageLabel || targetStage}"`)
      setShowLostModal(false)
      setLostReasonInput('')
      onUpdated()
      // Refresh timeline
      const refreshed: any = await api<any>(`${apiPrefix}/leads/${lead.id}`)
      setEvents(refreshed?.data?.events || refreshed?.data?.timeline || refreshed?.events || [])
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not change stage')
    } finally {
      setBusy(false)
    }
  }

  // Save Note
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lead || !noteText.trim()) return

    setBusy(true)
    setErrorMsg(null)
    try {
      await api(`${apiPrefix}/leads/${lead.id}`, 'PATCH', { note: noteText.trim() })
      setNoteText('')
      setSuccessMsg('Note added')
      // Refresh events
      const refreshed = await api<{ data: { events: LeadEventItem[] } }>(`${apiPrefix}/leads/${lead.id}`)
      setEvents(refreshed.data.events)
      onUpdated()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save note')
    } finally {
      setBusy(false)
    }
  }

  // Save Followup Date
  const handleSaveFollowUp = async () => {
    if (!lead) return
    setBusy(true)
    try {
      const res: any = await api<any>(`${apiPrefix}/leads/${lead.id}`, 'PATCH', {
        followUpAt: followUpDate ? new Date(followUpDate).toISOString() : null,
      })
      const updated = res?.data?.lead || res?.data || res
      setLead(updated)
      setSuccessMsg('Follow-up schedule updated')
      onUpdated()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not set follow-up')
    } finally {
      setBusy(false)
    }
  }

  // Save Assignment (Admin only)
  const handleSaveAssignment = async () => {
    if (!lead || !isAdmin) return
    setBusy(true)
    try {
      const res: any = await api<any>(`${apiPrefix}/leads/${lead.id}`, 'PATCH', {
        assignedTo: assignedTo.trim() || null,
      })
      const updated = res?.data?.lead || res?.data || res
      setLead(updated)
      setSuccessMsg('Lead assignment updated')
      onUpdated()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update assignment')
    } finally {
      setBusy(false)
    }
  }

  // Mark as replied
  const handleMarkReplied = async (channel: string) => {
    if (!lead) return
    setBusy(true)
    try {
      await api(`${apiPrefix}/leads/${lead.id}`, 'PATCH', {
        replied: true,
        channel,
        messageSnippet: replyMessage.substring(0, 150),
      })
      setSuccessMsg(`Outbound reply logged via ${channel}`)
      onUpdated()
      const refreshed = await api<{ data: { lead: LeadItem; events: LeadEventItem[] } }>(`${apiPrefix}/leads/${lead.id}`)
      setLead(refreshed.data.lead)
      setEvents(refreshed.data.events)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to record reply')
    } finally {
      setBusy(false)
    }
  }

  // Merge duplicate
  const handleMergeDuplicate = async (intoId: string) => {
    if (!lead) return
    if (!confirm('Are you sure you want to merge this lead? This action combines timeline records.')) return
    setBusy(true)
    try {
      await api(`${apiPrefix}/leads/${lead.id}/merge`, 'POST', { intoId })
      alert('Lead merged successfully.')
      onUpdated()
      onClose()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Merge failed')
    } finally {
      setBusy(false)
    }
  }

  // Log Direct Call Result
  const handleLogCall = async () => {
    if (!lead) return
    if (callResult === 'will_inform_later' && !decisionDueDate) {
      setErrorMsg('Please select a decision due date for "Will inform later".')
      return
    }
    setBusy(true)
    setErrorMsg(null)
    try {
      await api(`${apiPrefix}/leads/${lead.id}`, 'PATCH', {
        callLog: {
          result: callResult,
          decisionDueDate: decisionDueDate || null,
          rejectionReason: callResult === 'rejected' ? rejectionReason : '',
          notes: callNotes,
        },
      })
      setSuccessMsg(`Call result recorded: ${callResult.replace(/_/g, ' ')}`)
      onUpdated()
      const refreshed = await api<{ data: { lead?: LeadItem; events?: LeadEventItem[]; timeline?: LeadEventItem[] } }>(`${apiPrefix}/leads/${lead.id}`)
      if (refreshed.data.lead) setLead(refreshed.data.lead)
      if (refreshed.data.events) setEvents(refreshed.data.events)
      else if (refreshed.data.timeline) setEvents(refreshed.data.timeline)
      setCallNotes('')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to log call')
    } finally {
      setBusy(false)
    }
  }

  // Save Manual Record
  const handleSaveManualEntry = async () => {
    if (!lead) return
    if (!manualNotes.trim()) {
      setErrorMsg('Please enter a note or reason for this manual record.')
      return
    }
    setBusy(true)
    setErrorMsg(null)
    try {
      await api(`${apiPrefix}/leads/${lead.id}`, 'PATCH', {
        manualEntry: {
          entryType: manualEntryType,
          entryDate: manualEntryDate || null,
          notes: manualNotes,
          tag: manualTag,
        },
      })
      setSuccessMsg('Manual record saved to timeline.')
      onUpdated()
      const refreshed = await api<{ data: { lead?: LeadItem; events?: LeadEventItem[]; timeline?: LeadEventItem[] } }>(`${apiPrefix}/leads/${lead.id}`)
      if (refreshed.data.lead) setLead(refreshed.data.lead)
      if (refreshed.data.events) setEvents(refreshed.data.events)
      else if (refreshed.data.timeline) setEvents(refreshed.data.timeline)
      setShowManualModal(false)
      setManualNotes('')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save manual record')
    } finally {
      setBusy(false)
    }
  }

  const handleUnlockLead = async () => {
    if (!lead || busy) return
    setBusy(true)
    setErrorMsg(null)
    try {
      const res = await api<{ data?: { lead?: LeadItem; entitlement?: any }; message?: string }>(
        `${apiPrefix}/leads/${lead.id}/unlock`,
        'POST'
      )
      if (res?.data?.lead) setLead(res.data.lead)
      if (res?.data?.entitlement) setEntitlement(res.data.entitlement)
      setSuccessMsg(res?.message || 'Lead contact unlocked.')
      onUpdated()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to unlock lead. Please upgrade your plan.')
    } finally {
      setBusy(false)
    }
  }

  const isContactLocked = Boolean(lead?.contactLocked || lead?.isMasked)
  const displayPhone = !isContactLocked ? (lead?.phone || '') : ''
  const displayEmail = !isContactLocked ? (lead?.email || '') : ''
  const cleanPhone = displayPhone ? displayPhone.replace(/\D/g, '') : ''
  const whatsAppUrl = cleanPhone
    ? `https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`}?text=${encodeURIComponent(replyMessage || `Hello ${lead?.parentName}, this is regarding admissions at ${lead?.schoolName}.`)}`
    : ''

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white shadow-2xl h-full flex flex-col overflow-y-auto">
        {/* Top Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-100 text-blue-700 font-bold text-sm">
              {lead?.childName ? (lead.childName[0]?.toUpperCase() ?? 'L') : 'L'}
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{lead?.parentName ?? 'Loading...'}</h2>
              <p className="text-xs text-slate-500">
                Child: <strong className="text-slate-800">{lead?.childName || 'Not specified'}</strong> • Class: {lead?.classApplying || 'N/A'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full hover:bg-slate-100 text-slate-500 text-lg transition"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Notification alerts */}
        {errorMsg && (
          <div className="mx-6 mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="mx-6 mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
            {successMsg}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading lead information...</div>
        ) : lead ? (
          <div className="p-6 space-y-6 flex-1">
            {/* 48h Warning Marker */}
            {lead.noReply48h && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 font-semibold">
                <span>⚠️</span>
                <span>No reply in over 48 hours! Respond to this family to maintain high admissions response rank.</span>
              </div>
            )}

            {/* Quick Contact & Info Card */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">School</span>
                  <p className="text-sm font-bold text-slate-800">{lead.schoolName} ({lead.schoolCity})</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 uppercase">
                    Source: {lead.source}
                  </span>
                  <span className="rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-xs font-bold">
                    {lead.stageLabel}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Call, Email, Direct Action OR Plan Lead Limit Masking */}
              {isContactLocked ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-[#0e1f4d] text-sm flex items-center gap-1.5">
                      <span>🔒</span> {entitlement?.limitReached ? 'Plan Lead Limit Reached' : 'Unlock Full Student Lead Details'}
                    </span>
                    <div className="flex items-center gap-2">
                      {!isAdmin && entitlement?.canUnlockMore && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUnlockLead()}
                          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shadow-2xs transition cursor-pointer disabled:opacity-50"
                        >
                          {busy ? 'Unlocking…' : '🔓 Unlock Contact (1 Credit)'}
                        </button>
                      )}
                      <Link
                        href="/owner/subscription"
                        className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700 shadow-2xs transition"
                      >
                        Upgrade Your Plan →
                      </Link>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {entitlement?.limitReached
                      ? `You have used ${entitlement.leadsUsed ?? 0} of ${entitlement.leadLimit ?? 0} leads in your ${entitlement.planName || 'current'} plan. Upgrade your plan to unlock additional student contact details.`
                      : 'Unlock this student lead using your active plan allowance, or upgrade your plan for higher lead limits.'}
                  </p>
                  <div className="space-y-1.5 text-xs text-slate-700 pt-2 border-t border-amber-200/70">
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-slate-500 font-medium">Student Name:</span>
                      <span className="font-bold text-slate-900">{lead.childName || lead.studentName || 'Student'}</span>
                    </div>
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-slate-500 font-medium">Parent / Guardian:</span>
                      <span className="font-bold text-slate-900">{lead.parentName || 'Parent'}</span>
                    </div>
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-slate-500 font-medium">Class Seeking Admission:</span>
                      <span className="font-bold text-slate-900">{lead.classApplying || 'Not specified'}</span>
                    </div>
                    {lead.preferredBoard && (
                      <div className="flex items-center justify-between py-0.5">
                        <span className="text-slate-500 font-medium">Preferred Board:</span>
                        <span className="font-bold text-slate-900">{lead.preferredBoard}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-slate-500 font-medium">Preferred School / Location:</span>
                      <span className="font-bold text-slate-900">{lead.schoolName} · {[lead.city || lead.schoolCity, lead.state || lead.schoolState, lead.country || 'India'].filter(Boolean).join(', ')}</span>
                    </div>
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-slate-500 font-medium">Submission Date:</span>
                      <span className="font-bold text-slate-900">{lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent'}</span>
                    </div>
                    {lead.message && (
                      <div className="pt-1">
                        <span className="text-slate-500 font-medium block mb-0.5">Counselling Requirements:</span>
                        <p className="rounded-lg bg-white border border-amber-200/70 p-2 text-xs text-slate-700">{lead.message}</p>
                      </div>
                    )}
                    <div className="flex items-center justify-between py-1 bg-amber-100/70 px-2.5 rounded-lg">
                      <span className="text-slate-700 font-semibold">Phone number:</span>
                      <span className="text-amber-900 font-mono font-bold">🔒 {lead.phone || 'XXXXXXXXXX'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 bg-amber-100/70 px-2.5 rounded-lg">
                      <span className="text-slate-700 font-semibold">Email address:</span>
                      <span className="text-amber-900 font-mono font-bold">🔒 {lead.email || 'u******@***.com'}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50/90 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                        <span>🔓</span> Direct Parent Contact (Paid Plan Unlocked)
                      </span>
                      <span className="rounded-full bg-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 uppercase">Verified</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-2 bg-white/90 p-2 rounded-lg border border-emerald-200">
                        <span className="text-slate-500 font-medium">📞 Phone:</span>
                        <a href={`tel:${displayPhone}`} className="font-bold text-emerald-900 font-mono hover:underline">{displayPhone}</a>
                      </div>
                      <div className="flex items-center gap-2 bg-white/90 p-2 rounded-lg border border-emerald-200">
                        <span className="text-slate-500 font-medium">✉️ Email:</span>
                        <a href={`mailto:${displayEmail}`} className="font-bold text-emerald-900 hover:underline truncate">{displayEmail}</a>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <a
                      href={`tel:${displayPhone}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-600 hover:text-emerald-700 transition shadow-2xs"
                    >
                      <span>📞 Call</span>
                      {displayPhone && <span className="hidden sm:inline font-mono text-[11px] text-emerald-700">({displayPhone})</span>}
                    </a>
                    <a
                      href={`mailto:${displayEmail}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:border-blue-600 hover:text-blue-700 transition shadow-2xs"
                    >
                      <span>✉️ Email</span>
                    </a>
                    {cleanPhone ? (
                      <a
                        href={whatsAppUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleMarkReplied('whatsapp')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition shadow-2xs"
                      >
                        <span>💬 Direct Chat</span>
                      </a>
                    ) : (
                      <button disabled className="rounded-xl bg-slate-200 py-2 text-xs text-slate-400">
                        No Chat
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Stage Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Move Stage
              </label>
              {isFreePlan ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-3 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                  <span className="font-semibold">
                    Current Stage: <span className="bg-blue-100 text-blue-900 px-2 py-0.5 rounded font-bold">New</span>
                  </span>
                  <span className="font-bold flex items-center gap-1 text-amber-800 text-[11px]">
                    🔒 Upgrade to move stages (Contacted, Visit, Applied)
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {STAGES.map((s) => {
                    const active = lead.stage === s.key
                    return (
                      <button
                        key={s.key}
                        type="button"
                        disabled={busy}
                        onClick={() => handleStageChange(s.key)}
                        className={`h-9 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          active
                            ? `${s.color} ring-2 ring-offset-1 ring-blue-500 font-bold shadow-xs`
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {s.label}
                      </button>
                    )
                  })}
                </div>
              )}
              {lead.lostReason && (
                <p className="text-xs text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200 font-medium">
                  Lost Reason: {lead.lostReason}
                </p>
              )}
            </div>

            {/* Follow-up reminder & assignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Follow-up Reminder Date
                </label>
                <div className="flex gap-2">
                  <input
                    type="datetime-local"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveFollowUp}
                    className="h-9 shrink-0 rounded-xl bg-[#0e1f4d] px-3 text-xs font-semibold text-white hover:bg-blue-800 transition"
                  >
                    Save
                  </button>
                </div>
                {lead.isFollowUpOverdue && (
                  <span className="mt-1 block text-[11px] font-bold text-rose-600">⚠️ Follow-up is overdue!</span>
                )}
                {lead.isFollowUpToday && (
                  <span className="mt-1 block text-[11px] font-bold text-amber-600">🔔 Follow-up scheduled for today</span>
                )}
              </div>

              {isAdmin ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Assigned Platform Agent
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Counsellor Priya"
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSaveAssignment}
                      className="h-9 shrink-0 rounded-xl bg-[#0e1f4d] px-3 text-xs font-semibold text-white hover:bg-blue-800 transition"
                    >
                      Assign
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Assign Lead to Staff Member
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      className="h-9 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="">Unassigned</option>
                      <option value="Sanjana Prajapati">Sanjana Prajapati (Admissions Head)</option>
                      <option value="Rohit Kulkarni">Rohit Kulkarni (Counselor)</option>
                      <option value="Pooja Deshmukh">Pooja Deshmukh (Coordinator)</option>
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSaveAssignment}
                      className="h-9 shrink-0 rounded-xl bg-[#0e1f4d] px-3 text-xs font-semibold text-white hover:bg-blue-800 transition"
                    >
                      Assign
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Reply & Call Logging */}
            {isFreePlan ? (
              <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 text-center space-y-2">
                <div className="mx-auto size-10 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 text-xl shadow-2xs">
                  🔒
                </div>
                <h4 className="text-xs sm:text-sm font-bold text-navy">Parent Calling &amp; Direct Messaging Locked</h4>
                <p className="text-[11px] text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Direct parent contact phone numbers, verified emails, direct calling, and templated auto-replies are available on Paid Plans. Upgrade your school plan to unlock full admissions communication.
                </p>
                <div className="pt-2">
                  <Link
                    href="/owner/subscription"
                    className="inline-block rounded-xl bg-amber-600 hover:bg-amber-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
                  >
                    Upgrade to Paid Plan →
                  </Link>
                </div>
              </div>
            ) : (
              <>
            {/* Template Reply Composer */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0e1f4d] uppercase tracking-wider">
                  Quick Reply with Template
                </span>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 outline-none"
                >
                  <option value="">Select a template...</option>
                  {(templates ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.channel})
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={3}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Select a template or type your message here (placeholders {parent}, {child}, {school}, {class} supported)..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 outline-none focus:border-blue-600"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(replyMessage)
                    setSuccessMsg('Template message copied to clipboard!')
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  📋 Copy Text
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkReplied('direct')}
                  className="rounded-xl bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition"
                >
                  ✓ Mark Replied
                </button>
              </div>
            </div>

            {/* Direct Call & Decision System */}
            <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 to-indigo-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
                  <span>📞</span> Direct Counselor Call &amp; Decision Logger
                </span>
                <span className="rounded-md bg-blue-100/90 text-blue-800 px-2 py-0.5 text-[10px] font-bold">
                  Direct Call
                </span>
              </div>
              <p className="text-[11px] text-blue-900 leading-relaxed">
                Counselor calls parent directly. Select the call outcome to update stage and record in audit timeline:
              </p>

              {/* Call Result Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {[
                  { key: 'accepted', label: '✓ Parent Accepted', color: 'bg-emerald-600 text-white' },
                  { key: 'will_inform_later', label: '⏳ Will Inform Later', color: 'bg-amber-600 text-white' },
                  { key: 'rejected', label: '✕ Parent Rejected', color: 'bg-rose-600 text-white' },
                  { key: 'not_reachable', label: '📵 Not Reachable', color: 'bg-slate-700 text-white' },
                  { key: 'wrong_number', label: '⚠️ Wrong Number', color: 'bg-slate-700 text-white' },
                ].map((item) => {
                  const active = callResult === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setCallResult(item.key as any)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? `${item.color} border-transparent shadow-xs font-bold ring-2 ring-offset-1 ring-blue-500`
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>

              {/* Conditional: Decision Due Date when "will_inform_later" */}
              {callResult === 'will_inform_later' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 space-y-1">
                  <label className="block text-[11px] font-bold text-amber-900">
                    Parent Promised Decision By (Due Date) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={decisionDueDate}
                    onChange={(e) => setDecisionDueDate(e.target.value)}
                    className="h-8 w-full rounded-lg border border-amber-300 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-amber-600"
                  />
                  <p className="text-[10px] text-amber-800">
                    Lead will automatically appear in &quot;Today&apos;s Follow-ups&quot; on this date.
                  </p>
                </div>
              )}

              {/* Conditional: Rejection Reason when "rejected" */}
              {callResult === 'rejected' && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 space-y-1">
                  <label className="block text-[11px] font-bold text-rose-900">
                    Mandatory Reason for Parent Rejection <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="h-8 w-full rounded-lg border border-rose-300 bg-white px-2 text-xs text-slate-800 outline-none focus:border-rose-600"
                  >
                    <option value="Fees too high">Fees too high / Budget mismatch</option>
                    <option value="Location / distance">Location / Distance from home</option>
                    <option value="Chose another school">Chose another boarding / day school</option>
                    <option value="Not interested this session">Not interested for this academic session</option>
                    <option value="Other">Other reason (note below)</option>
                  </select>
                </div>
              )}

              {/* Private Call Notes */}
              <div>
                <input
                  type="text"
                  placeholder="Conversation notes (e.g. parent asked about swimming coach, hostel food)..."
                  value={callNotes}
                  onChange={(e) => setCallNotes(e.target.value)}
                  className="h-8 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs outline-none focus:border-blue-600"
                />
              </div>

              {/* Call Log Submit & Manual Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogCall}
                  className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-2xs transition cursor-pointer"
                >
                  {busy ? 'Logging...' : '✓ Submit Call Result'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowManualModal(true)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    📝 Add Manual Record
                  </button>
                  <Link
                    href="/owner/selection"
                    className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition"
                  >
                    Offer &amp; Seats →
                  </Link>
                </div>
              </div>
            </div>
            </>
            )}

            {/* Possible Duplicates Section */}
            {possibleDuplicates.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  Possible Duplicate Enquiries Detected ({possibleDuplicates.length})
                </h4>
                <p className="text-xs text-slate-600">
                  Another lead exists from the same email or phone for this school. You can merge them into one record:
                </p>
                <div className="space-y-2 pt-1">
                  {possibleDuplicates.map((dup) => (
                    <div
                      key={dup.id}
                      className="flex items-center justify-between rounded-xl bg-white border border-amber-200 p-2.5 text-xs"
                    >
                      <div>
                        <strong className="text-slate-800">{dup.parentName}</strong> ({dup.phone}) • Stage:{' '}
                        <span className="font-semibold text-blue-700">{dup.stageLabel}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleMergeDuplicate(dup.id)}
                        className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700 transition text-[11px]"
                      >
                        Merge into this
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Private Notes & Timeline */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Internal Notes & History</h3>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a private staff note (e.g. called parent, visit set for Friday)..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={busy || !noteText.trim()}
                  className="rounded-xl bg-[#0e1f4d] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition"
                >
                  Add Note
                </button>
              </form>

              {/* Event Timeline */}
              <div className="relative border-l-2 border-slate-200 ml-3 space-y-4 pl-4 pt-1">
                {events.map((ev) => (
                  <div key={ev.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600" />
                    <div className="flex items-baseline justify-between">
                      <strong className="text-slate-800 font-semibold">{ev.summary}</strong>
                      <span className="text-[10px] text-slate-400">
                        {new Date(ev.createdAt).toLocaleDateString()} {new Date(ev.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">By {ev.authorName || 'System'}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Modal: Mandatory Lost Reason */}
        {showLostModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-slate-900">Reason Required to Mark as Lost</h3>
              <p className="text-xs text-slate-500">
                Please specify why this family is not proceeding (e.g. fee too high, chose another school, relocated, unresponsive).
              </p>
              <textarea
                rows={3}
                required
                value={lostReasonInput}
                onChange={(e) => setLostReasonInput(e.target.value)}
                placeholder="Enter mandatory reason..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs outline-none focus:border-rose-600 focus:ring-1 focus:ring-rose-600"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLostModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!lostReasonInput.trim() || busy}
                  onClick={() => handleStageChange('lost', lostReasonInput.trim())}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  Confirm as Lost
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Manual Record Logger */}
        {showManualModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>📝</span> Add Manual Record
                </h3>
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="text-slate-400 hover:text-slate-600 font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Record Type
                  </label>
                  <select
                    value={manualEntryType}
                    onChange={(e) => setManualEntryType(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-300 px-3 outline-none focus:border-blue-600 bg-white"
                  >
                    <option value="contact_outside_call">Contact Outside Call (Walk-in / Direct Email)</option>
                    <option value="call_made_earlier">Call Made Earlier (Back-dated entry)</option>
                    <option value="custom_tag">Custom Tag / Categorization</option>
                    <option value="manual_reminder">Manual Reminder / Follow-up</option>
                    <option value="internal_flag">Internal Flag / Priority Note</option>
                    <option value="other_reason">Other Manual Reason / Record</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Event Date (Optional, for back-dating)
                  </label>
                  <input
                    type="date"
                    value={manualEntryDate}
                    onChange={(e) => setManualEntryDate(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-300 px-3 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Custom Tag / Keyword (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VIP, Sibling, Sports Quota, Urgent"
                    value={manualTag}
                    onChange={(e) => setManualTag(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-300 px-3 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Details &amp; Reason <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={manualNotes}
                    onChange={(e) => setManualNotes(e.target.value)}
                    placeholder="Provide full details or reason for this entry..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!manualNotes.trim() || busy}
                  onClick={handleSaveManualEntry}
                  className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer shadow-2xs"
                >
                  Save Manual Record
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
