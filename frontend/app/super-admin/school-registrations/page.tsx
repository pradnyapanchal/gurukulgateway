'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Badge, btn, btnPrimary, Card, ConfirmDialog, LiveBadge, State, Table, useLoad } from '@/components/admin/ui'
import { api, getList, type Registration } from '@/lib/admin-api'
import { setSchoolClaimState, getSchoolSectionVerifications, setSchoolSectionVerification, type SectionVerificationState } from '@/lib/claim-state'
import { triggerGlobalToast } from '@/components/common/GlobalToast'

type Kind = 'approve' | 'reject' | 'suspend' | 'request-info' | 'pending'
const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

type ExtendedRegistration = Registration & {
  district?: string
  pincode?: string
  address?: string
  isClaim?: boolean
  verificationNotes?: string
  verificationDocuments?: Array<{ label?: string; url?: string }>
}

export default function Registrations() {
  const searchParams = useSearchParams()
  const targetIdParam = searchParams.get('id')
  const [status, setStatus] = useState(targetIdParam ? '' : 'pending')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<ExtendedRegistration | null>(null)
  const [action, setAction] = useState<{ reg: ExtendedRegistration; kind: Kind } | null>(null); const [msg, setMsg] = useState<string | null>(null); const [notice, setNotice] = useState<string | null>(null)
  const qs = new URLSearchParams({ page: String(page), ...(status && { status }) }).toString()
  const { data, error, loading, reload, updatedAt } = useLoad(() => getList<ExtendedRegistration>(`/admin/registrations?${qs}`), [qs], 10_000)

  // Auto-open the specific Claim School request linked from the Super Admin notification bell
  useEffect(() => {
    if (!targetIdParam || !data?.data?.length) return
    const targetId = Number(targetIdParam)
    const found = data.data.find((r) => Number(r.id) === targetId)
    if (found) setView(found)
  }, [targetIdParam, data])

  async function run(reason: string) {
    if (!action) return
    const { reg, kind } = action; setAction(null); setMsg(null); setNotice(null)
    try {
      const r = await api<{ emailSent?: boolean }>(`/admin/registrations/${reg.id}/${kind}`, 'POST', kind === 'approve' ? undefined : { reason })
      
      if (kind === 'approve') {
        const schoolKey = reg.claimedSchoolId || reg.schoolName
        setSchoolClaimState(schoolKey, 'claimed', reg.schoolName, 'Super Admin')
        triggerGlobalToast({
          type: 'success',
          title: 'CLAIM APPROVED SUCCESSFULLY',
          description: `Owner dashboard access granted for ${reg.schoolName}. All 6 profile sections (header, about, fees, admissions, facilities, contact) marked Verified automatically.`,
        })
      } else if (kind === 'reject') {
        const schoolKey = reg.claimedSchoolId || reg.schoolName
        setSchoolClaimState(schoolKey, 'unclaimed', reg.schoolName, 'Super Admin')
        triggerGlobalToast({
          type: 'info',
          title: 'CLAIM REJECTED',
          description: `Claim request rejected for ${reg.schoolName}. Reason sent to applicant.`,
        })
      }

      setView(null); reload()
      const done = kind === 'approve' ? 'Approved' : kind === 'reject' ? 'Rejected' : kind === 'suspend' ? 'Suspended' : kind === 'pending' ? 'Kept pending' : 'Information requested'
      setNotice(r.emailSent ? `${done}. The owner was notified by email.` : `${done}, but the email to the owner could not be sent. Please contact them yourself.`)
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : 'Failed'
      setMsg(errMsg)
      triggerGlobalToast({
        type: 'error',
        title: 'ACTION FAILED',
        description: errMsg,
      })
    }
  }

  // Section verification toggles for the viewed school
  const currentSections: SectionVerificationState = view
    ? getSchoolSectionVerifications({ id: view.claimedSchoolId || view.schoolName, name: view.schoolName, claimed: true })
    : { header: false, about: false, fees: false, admissions: false, facilities: false, contact: false }

  const toggleSection = (secKey: keyof SectionVerificationState) => {
    if (!view) return
    const currentVal = currentSections[secKey]
    setSchoolSectionVerification(view.claimedSchoolId || view.schoolName, secKey, !currentVal, 'Super Admin')
    triggerGlobalToast({
      type: 'info',
      title: 'SECTION VERIFICATION UPDATED',
      description: `Section "${secKey}" is now ${!currentVal ? 'Verified' : 'Unverified'}.`,
    })
    setView({ ...view })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold text-navy">School registration approvals</h1><LiveBadge at={updatedAt} /></div>
      <Card action={<select className="rounded-lg border border-slate-300 px-2 py-1 text-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All</option><option value="pending">Pending</option><option value="info_requested">Info requested</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option></select>}>
        {msg && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{msg}</p>}
        {notice && <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}
        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          <Table head={['School', 'Owner', 'Location', 'Submitted', 'Verified', 'Status', 'Actions']}>
            {data?.data.map((r) => {
              const isOver48h = r.status === 'pending' && Date.now() - new Date(r.createdAt).getTime() > 48 * 3600 * 1000
              return (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-medium text-navy">{r.schoolName}</td>
                  <td className="px-3 py-2">{r.ownerName}</td>
                  <td className="px-3 py-2">{r.city}, {r.state}</td>
                  <td className="px-3 py-2">
                    <div>{fmt(r.createdAt)}</div>
                    {isOver48h && (
                      <span className="inline-block mt-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-[10px] font-bold">
                        ⏳ Over 48h SLA
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">{r.verified ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2"><Badge value={r.status} /></td>
                  <td className="px-3 py-2"><button className={btn} onClick={() => setView(r)}>View details</button></td>
                </tr>
              )
            })}
          </Table>
          <div className="mt-3 flex justify-end gap-2"><button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btn} disabled={page >= (data?.meta?.pages ?? 1)} onClick={() => setPage(page + 1)}>Next</button></div>
        </State>
      </Card>

      {view && (
        <Card title={view.schoolName} action={<button className={btn} onClick={() => setView(null)}>Close</button>}>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-500">Admin / owner</dt><dd className="font-semibold text-navy">{view.ownerName}</dd></div><div><dt className="text-slate-500">Role</dt><dd>{view.designation || 'Owner'} {view.designationOther ? `(${view.designationOther})` : ''}</dd></div>
            {view.institutionName && <div><dt className="text-slate-500">Institution</dt><dd>{view.institutionName}</dd></div>}
            {view.affiliationRef && <div><dt className="text-slate-500">Affiliation / Ref</dt><dd>{view.affiliationRef}</dd></div>}
            <div><dt className="text-slate-500">Type</dt><dd>{view.schoolType} {view.schoolTypeOther ? `(${view.schoolTypeOther})` : ''}</dd></div>
            {view.ownerEmail && <div><dt className="text-slate-500">Admin email</dt><dd>{view.ownerEmail} {view.emailVerified ? <span className="text-emerald-700">(verified by code)</span> : <span className="text-amber-700">(not verified)</span>}</dd></div>}
            {view.ownerPhone && <div><dt className="text-slate-500">Admin mobile</dt><dd>+91 {view.ownerPhone}</dd></div>}
            {view.consentAt && <div><dt className="text-slate-500">Accepted terms</dt><dd>{fmt(view.consentAt)}</dd></div>}
            <div><dt className="text-slate-500">School email</dt><dd>{view.schoolEmail}</dd></div><div><dt className="text-slate-500">Phone</dt><dd>{view.schoolPhone}</dd></div>
            <div><dt className="text-slate-500">Location</dt><dd>{[view.address, view.locality, view.city, view.district, view.state, view.pincode].filter(Boolean).join(', ')}</dd></div>
            {view.claimedSchoolId && (
              <div><dt className="text-slate-500">Request Type</dt><dd><span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">Claim Existing School (#{view.claimedSchoolId})</span></dd></div>
            )}
            {view.verificationNotes && (
              <div className="sm:col-span-2"><dt className="text-slate-500">Owner Verification Notes</dt><dd className="rounded-lg bg-slate-50 p-2 text-slate-800">{view.verificationNotes}</dd></div>
            )}
            {Array.isArray(view.verificationDocuments) && view.verificationDocuments.length > 0 && (
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Verification Documents</dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {view.verificationDocuments.map((doc, idx) => (
                    doc.url ? (
                      <a key={idx} href={doc.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-600 underline">
                        {doc.label || `Document ${idx + 1}`}
                      </a>
                    ) : null
                  ))}
                </dd>
              </div>
            )}
            {view.reviewNote && <div><dt className="text-slate-500">Last review note</dt><dd>{view.reviewNote}</dd></div>}
          </dl>
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Profile Sections Verification Controls (Super Admin Override)
            </h4>
            <p className="text-[11px] text-slate-500">
              When approved, all 6 sections are marked Verified automatically. Super Admin can switch any section back later without locking.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {(['header', 'about', 'fees', 'admissions', 'facilities', 'contact'] as const).map((sec) => {
                const isSecVer = currentSections[sec]
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => toggleSection(sec)}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                      isSecVer
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    <span className="capitalize">{sec}</span>
                    <span>{isSecVer ? '✓ Verified' : '○ Off'}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">Approving grants the owner dashboard access, sets status to Claimed, and marks all 6 profile sections as Verified.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {view.status !== 'approved' && <button className={btnPrimary} onClick={() => setAction({ reg: view, kind: 'approve' })}>Approve</button>}
            {view.status !== 'rejected' && <button className={btn} onClick={() => setAction({ reg: view, kind: 'reject' })}>Reject</button>}
            {view.status !== 'pending' && view.status !== 'approved' && <button className={btn} onClick={() => setAction({ reg: view, kind: 'pending' })}>Keep pending</button>}
            {view.status === 'pending' && <button className={btn} onClick={() => setAction({ reg: view, kind: 'request-info' })}>Request info</button>}
            {view.status === 'approved' && <button className={btn} onClick={() => setAction({ reg: view, kind: 'suspend' })}>Suspend</button>}
          </div>
        </Card>
      )}
      <ConfirmDialog open={action !== null} askReason={action !== undefined && action !== null && action.kind !== 'approve' && action.kind !== 'pending'} title={action ? `${action.kind.replace('-', ' ')}: ${action.reg.schoolName}` : ''} message={action?.kind === 'approve' ? 'Approving grants owner dashboard access, sets school status to Claimed, and automatically verifies all 6 profile sections (header badge, about, fees, admissions, facilities, contact).' : action?.kind === 'pending' ? 'The owner will be emailed that the request is still pending.' : 'The owner will see this reason by email and when they try to sign in.'} onCancel={() => setAction(null)} onConfirm={run} />
    </div>
  )
}
