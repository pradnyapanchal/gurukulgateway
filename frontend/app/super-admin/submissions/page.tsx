'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { btn, btnPrimary, Card, input, State, useLoad } from '@/components/admin/ui'
import { api, getList, type AdminSchool, type OwnerSchool, type PendingSchoolEdit } from '@/lib/admin-api'
import { Badge } from '@/components/admin/ui'
import { getPendingEdits, decidePendingEdit, type PendingEditItem } from '@/lib/approvals'

function formatVal(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (Array.isArray(v)) return v.join(', ')
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function fieldLabel(key: string): string {
  const map: Record<string, string> = {
    feeMin: 'Fee From (₹)',
    feeMax: 'Fee To (₹)',
    applicationFee: 'Application Fee (₹)',
    admissionsOpen: 'Admissions Open',
    boardingType: 'Boarding Type',
    studentTeacherRatio: 'Student-Teacher Ratio',
    campusSize: 'Campus Size',
    academicSession: 'Academic Session',
    schoolTiming: 'School Timing',
    affiliationNo: 'Affiliation Number',
    pinRecommended: 'Recommended Pin',
    isMainCampus: 'Main Campus',
    branchName: 'Branch Name',
  }
  if (map[key]) return map[key]
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
}

/** Super admin: schools and branches submitted for review, plus pending edits diff approval. */
export default function Submissions() {
  const [tab, setTab] = useState<'submissions' | 'pending_edits' | 'live'>('pending_edits')
  const { data, error, loading, reload } = useLoad(() => api<{ data: OwnerSchool[] }>('/admin/submissions'), [])
  const pendingEdits = useLoad(() => api<{ data: PendingSchoolEdit[] }>('/admin/pending-edits'), [])
  const live = useLoad(() => getList<AdminSchool>('/admin/schools?limit=50'), [])

  const [localEdits, setLocalEdits] = useState<PendingEditItem[]>([])
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [editNotes, setEditNotes] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    setLocalEdits(getPendingEdits())
    const handleSync = () => {
      setLocalEdits(getPendingEdits())
    }
    window.addEventListener('gurukul_approval_updated', handleSync)
    return () => window.removeEventListener('gurukul_approval_updated', handleSync)
  }, [])

  const handleDecideLocalEdit = (item: PendingEditItem, decision: 'approved' | 'rejected') => {
    const rawNote = editNotes[item.id] ?? ''
    const finalNote = rawNote.trim() || (decision === 'rejected' ? 'Changes rejected by administrator after review.' : 'Approved by administrator.')
    decidePendingEdit(item.id, decision, finalNote)
    setLocalEdits(getPendingEdits())
    setMsg(
      decision === 'approved'
        ? `✓ Approved changes for "${item.schoolName}" (${item.entityType}). Live profile updated successfully!`
        : `✕ Rejected proposed changes for "${item.schoolName}". Feedback logged for owner.`
    )
    setTimeout(() => setMsg(null), 5000)
  }

  const flip = async (s: AdminSchool, to: 'approved' | 'suspended') => {
    setMsg(null)
    try {
      await api(`/admin/schools/${s.id}/status`, 'PATCH', { status: to })
      live.reload()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed')
    }
  }

  async function decide(s: OwnerSchool, decision: 'approved' | 'rejected' | 'info_requested') {
    setMsg(null)
    try {
      const r = await api<{ emailSent: boolean }>(`/admin/schools/${s.id}/review`, 'POST', {
        decision,
        note: notes[s.id] ?? '',
      })
      setMsg(`${s.name} ${decision}. ${r.emailSent ? 'Owner emailed.' : 'Email could not be sent, check mail settings.'}`)
      reload()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed')
    }
  }

  async function decideEdit(s: PendingSchoolEdit, decision: 'approve' | 'reject') {
    setMsg(null)
    const rawNote = editNotes[s.id] ?? ''
    const finalNote = rawNote.trim() || (decision === 'reject' ? 'Changes rejected by administrator after review.' : 'Approved by administrator.')
    try {
      await api(`/admin/pending-edits/${s.id}/decide`, 'POST', { decision, note: finalNote })
      setMsg(
        decision === 'approve'
          ? `Changes approved for ${s.name} and published live. Owner notified by email.`
          : `Proposed changes rejected for ${s.name}. Feedback sent to owner.`
      )
      pendingEdits.reload()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed')
    }
  }

  const submissionsCount = data?.data.length ?? 0
  const serverEditsCount = pendingEdits.data?.data.length ?? 0
  const localPendingCount = localEdits.filter((e) => e.status === 'pending').length
  const editsCount = serverEditsCount + localPendingCount

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">School Submissions &amp; Profile Edits</h1>
          <p className="text-sm text-slate-500">
            Review new school onboarding and pending profile updates for live schools before they go public.
          </p>
        </div>
        <Link
          href="/super-admin"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
        >
          ← Back to Admin Home
        </Link>
      </div>

      {msg && <p className="rounded-xl bg-blue-50 p-3.5 text-sm font-medium text-blue-900 border border-blue-200" role="status">{msg}</p>}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 text-sm font-semibold text-slate-600 gap-2">
        <button
          type="button"
          onClick={() => setTab('pending_edits')}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 transition ${
            tab === 'pending_edits'
              ? 'border-brand text-brand'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Pending Live Profile Edits</span>
          {editsCount > 0 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
              {editsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab('submissions')}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 transition ${
            tab === 'submissions'
              ? 'border-brand text-brand'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>New School Submissions</span>
          {submissionsCount > 0 && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
              {submissionsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab('live')}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 transition ${
            tab === 'live'
              ? 'border-brand text-brand'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Live &amp; Suspended Directory</span>
        </button>
      </div>

      {/* Tab 1: Pending Profile Edits (Diff View) */}
      {tab === 'pending_edits' && (
        <div className="space-y-4">
          {/* Local Owner Edits Queue */}
          {localEdits.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                School Owner Edits Queue ({localPendingCount} Pending Review)
              </h2>
              {localEdits.map((item) => {
                const isPending = item.status === 'pending'
                return (
                  <Card key={item.id} title={`${item.schoolName} — ${item.entityType}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          {item.entityType}
                        </span>
                        <span>•</span>
                        <span>Submitted: <strong>{item.submittedAt}</strong></span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          item.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <h3 className="text-sm font-bold text-navy">{item.title}</h3>
                      <p className="text-xs text-slate-600">{item.summary}</p>
                    </div>

                    {/* Payload summary inspection */}
                    {item.payload && (
                      <div className="mt-3 rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Submitted Changes &amp; Configuration Payload
                        </p>
                        <div className="max-h-40 overflow-y-auto text-xs font-mono text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                          <pre className="whitespace-pre-wrap font-sans text-xs">
                            {JSON.stringify(item.payload, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}

                    {item.reviewerNote && (
                      <div className="mt-3 rounded-xl bg-amber-50/70 p-3 border border-amber-200 text-xs text-amber-900">
                        <strong>Reviewer Feedback:</strong> {item.reviewerNote}
                      </div>
                    )}

                    {isPending && (
                      <div className="mt-4 pt-3 border-t border-slate-100">
                        <input
                          className={`${input}`}
                          placeholder="Feedback / Reviewer Note (optional for approval, recommended for rejection)..."
                          value={editNotes[item.id] ?? ''}
                          onChange={(e) => setEditNotes({ ...editNotes, [item.id]: e.target.value })}
                        />
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            className={btnPrimary}
                            onClick={() => handleDecideLocalEdit(item, 'approved')}
                          >
                            ✓ Approve &amp; Publish Live
                          </button>
                          <button
                            type="button"
                            className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 active:scale-95"
                            onClick={() => handleDecideLocalEdit(item, 'rejected')}
                          >
                            ✕ Reject Changes
                          </button>
                        </div>
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          )}

          {/* Server-side Pending Edits */}
          <State loading={pendingEdits.loading && !pendingEdits.data} error={pendingEdits.error} empty={editsCount === 0}>
            {pendingEdits.data?.data.map((s) => {
              return (
              <Card key={s.id} title={`${s.name} — Proposed Updates`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="text-xs text-slate-600 space-x-2">
                    <span>{s.city}, {s.state}</span>
                    <span>•</span>
                    <span>Owner: <strong>{s.ownerName || 'Verified Owner'}</strong> ({s.ownerEmail || '—'})</span>
                    {s.pendingSubmittedAt && (
                      <>
                        <span>•</span>
                        <span>Submitted: {new Date(s.pendingSubmittedAt).toLocaleString()}</span>
                        {Date.now() - new Date(s.pendingSubmittedAt).getTime() > 48 * 3600 * 1000 && (
                          <span className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-[10px] font-bold">
                            ⏳ Over 48h SLA
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  <Link href={`/schools/${s.slug}`} target="_blank" className="text-xs font-semibold text-brand hover:underline">
                    View Live Public Page ↗
                  </Link>
                </div>

                {/* Side-by-Side Diff Table */}
                <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[0.7rem] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3.5 py-2.5 w-1/4">Field</th>
                        <th className="px-3.5 py-2.5 w-3/8 text-slate-600">Current Live Value</th>
                        <th className="px-3.5 py-2.5 w-3/8 text-emerald-800 bg-emerald-50/50">Proposed New Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {s.diff.map((d) => (
                        <tr key={d.key} className="hover:bg-slate-50/80">
                          <td className="px-3.5 py-2.5 font-semibold text-navy">{fieldLabel(d.key)}</td>
                          <td className="px-3.5 py-2.5 text-slate-500 line-through decoration-rose-300">{formatVal(d.currentValue)}</td>
                          <td className="px-3.5 py-2.5 font-medium text-emerald-900 bg-emerald-50/30">
                            {formatVal(d.proposedValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4">
                  <input
                    className={`${input}`}
                    placeholder="Feedback / Reason note (required if rejecting proposed changes)..."
                    value={editNotes[s.id] ?? ''}
                    onChange={(e) => setEditNotes({ ...editNotes, [s.id]: e.target.value })}
                  />
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      className={btnPrimary}
                      onClick={() => decideEdit(s, 'approve')}
                    >
                      ✓ Approve &amp; Apply Live
                    </button>
                    <button
                      type="button"
                      className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 active:scale-95"
                      onClick={() => decideEdit(s, 'reject')}
                    >
                      ✕ Reject Changes
                    </button>
                  </div>
                </div>
              </Card>
            )
          })}
          </State>
        </div>
      )}

      {/* Tab 2: New School Submissions */}
      {tab === 'submissions' && (
        <div className="space-y-4">
          <State loading={loading && !data} error={error} empty={submissionsCount === 0}>
            {data?.data.map((s) => {
              const isOver48h = s.updatedAt && Date.now() - new Date(s.updatedAt).getTime() > 48 * 3600 * 1000
              return (
              <Card
                key={s.id}
                title={`${s.name}${s.branchName ? ` (${s.branchName})` : ''}`}
                action={
                  isOver48h ? (
                    <span className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold">
                      ⏳ Over 48h SLA
                    </span>
                  ) : undefined
                }
              >
                <p className="text-sm text-slate-600">{s.type} · {s.city}, {s.state} · {s.classes} · {s.boards?.join(', ') || 'Board not set'}</p>
                <p className="mt-1 text-sm text-slate-600">{s.address} · {s.phone} · {s.email} · {s.website}</p>
                <p className="mt-1 text-sm text-slate-600">UDISE {s.verification?.udiseCode} · Email verified {s.verification?.emailVerifiedAt ? 'yes' : 'no'} · Phone verified {s.verification?.phoneVerifiedAt ? 'yes' : 'no'}</p>
                <p className="mt-2 text-sm text-slate-700">{s.description}</p>
                <input className={`${input} mt-3`} placeholder="Note to the owner (shown if you reject)" value={notes[s.id] ?? ''} onChange={(e) => setNotes({ ...notes, [s.id]: e.target.value })} />
                <div className="mt-3 flex gap-2">
                  <button className={btnPrimary} onClick={() => decide(s, 'approved')}>Approve and publish</button>
                  <button className={btn} onClick={() => decide(s, 'info_requested')}>Ask for info</button>
                  <button className={btn} onClick={() => decide(s, 'rejected')}>Reject</button>
                </div>
              </Card>
            )
          })}
          </State>
        </div>
      )}

      {/* Tab 3: Live and Suspended Directory */}
      {tab === 'live' && (
        <Card title="Live and suspended schools">
          <State loading={live.loading && !live.data} error={live.error} empty={!live.data?.data.some((x) => ['approved', 'suspended'].includes(x.status))}>
            {live.data?.data.filter((x) => ['approved', 'suspended'].includes(x.status)).map((x) => (
              <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line) py-2 text-sm last:border-0">
                <span>{x.name}{x.branchName ? ` (${x.branchName})` : ''}, {x.city} <Badge value={x.status} /></span>
                {x.status === 'approved' ? (
                  <button className={btn} onClick={() => flip(x, 'suspended')}>Suspend</button>
                ) : (
                  <button className={btn} onClick={() => flip(x, 'approved')}>Restore</button>
                )}
              </div>
            ))}
          </State>
        </Card>
      )}
    </div>
  )
}
