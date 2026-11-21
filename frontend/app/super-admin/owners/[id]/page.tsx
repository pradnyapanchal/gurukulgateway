'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Badge, btn, Card, State, useLoad } from '@/components/admin/ui'
import { api, thumb, type OwnerSchool, type PhotoRec, type Registration } from '@/lib/admin-api'

interface Rec {
  user: {
    firstName: string
    lastName: string
    email: string
    phone?: string
    status: string
    emailVerified: boolean
    createdAt: string
    lastLoginAt?: string
  }
  registrations: Registration[]
  institution: {
    name: string
    trustName?: string
    website?: string
    description?: string
  } | null
  schools: OwnerSchool[]
  photos: PhotoRec[]
  logs: {
    _id: string
    action: string
    targetType: string
    targetId: string
    createdAt: string
    ip?: string
  }[]
}

/** Everything about one owner: account, registration, institution, every school and branch with its fees and facilities, photos and activity. */
export default function OwnerRecord() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const handleImpersonation = () => {
    if (!r) return
    const reason = window.prompt(
      `Enter reason for impersonating ${r.user.firstName} ${r.user.lastName} (required for platform audit log):`,
      'Assisting owner with profile setup & verification'
    )
    if (!reason) return
    try {
      sessionStorage.setItem(
        'gg_impersonation',
        JSON.stringify({
          impersonating: true,
          targetName: `${r.user.firstName} ${r.user.lastName}`.trim(),
          targetEmail: r.user.email,
          reason,
        })
      )
    } catch {
      // Storage access
    }
    router.push('/owner/dashboard')
  }

  const { data, error, loading, reload } = useLoad(() => api<{ data: Rec }>(`/admin/owners/${id}`), [id])
  const r = data?.data

  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function toggleOwnerStatus() {
    if (!r) return
    const isCurrentlyActive = r.user.status === 'active'
    const targetStatus = isCurrentlyActive ? 'suspended' : 'active'
    const reason = window.prompt(
      `Enter reason for ${isCurrentlyActive ? 'suspending' : 'reactivating'} this owner (required for audit):`,
      isCurrentlyActive ? 'Policy violation / Unverified credentials' : 'Verification completed',
    )
    if (!reason) return

    setActionError(null)
    setActionNotice(null)
    try {
      await api(`/admin/users/${id}`, 'PATCH', { status: targetStatus })
      reload()
      setActionNotice(`Owner successfully ${targetStatus}.`)
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Status update failed.')
    }
  }

  async function deleteOwnerAccount() {
    if (!r) return
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete owner account "${r.user.firstName} ${r.user.lastName}" (${r.user.email})?\n\nThis will mark their account as deleted and revoke all active login sessions.`
    )
    if (!confirmed) return

    setActionError(null)
    setActionNotice(null)
    try {
      try {
        await api(`/admin/owners/${id}`, 'DELETE')
      } catch {
        await api(`/admin/users/${id}`, 'DELETE')
      }
      alert(`Owner account for ${r.user.firstName} ${r.user.lastName} has been deleted.`)
      router.push('/super-admin/owners')
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Delete failed.')
    }
  }

  async function transferSchool(school: OwnerSchool) {
    const targetEmail = window.prompt(
      `Transfer "${school.name}" to another registered school owner.\nEnter destination owner's email address:`
    )
    if (!targetEmail || !targetEmail.trim()) return

    const reason = window.prompt(
      `Enter reason for transfer of "${school.name}" to ${targetEmail}:`,
      'Ownership reassignment per official school authority request'
    )
    if (!reason) return

    setActionError(null)
    setActionNotice(null)
    try {
      const usersRes = await api<{ data: { id: string; email: string }[] }>(
        `/admin/users?role=school_owner&q=${encodeURIComponent(targetEmail.trim())}`
      )
      const targetUser = usersRes.data?.find(
        (u) => u.email.toLowerCase() === targetEmail.trim().toLowerCase()
      )
      if (!targetUser) {
        alert(`No registered school owner found with email: ${targetEmail}`)
        return
      }

      await api(`/admin/schools/${school.id}`, 'PATCH', { ownerId: targetUser.id })
      reload()
      setActionNotice(`"${school.name}" successfully transferred to ${targetEmail}.`)
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'School transfer failed.')
    }
  }

  async function decidePhoto(photoId: number, decision: 'approved' | 'rejected') {
    setActionError(null)
    setActionNotice(null)
    try {
      await api(`/admin/photos/${photoId}/review`, 'POST', {
        decision,
        note: 'Reviewed from owner record',
      })
      reload()
      setActionNotice(`Photo #${photoId} ${decision}.`)
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Photo review failed.')
    }
  }

  async function decideReg(regId: string, kind: 'approve' | 'reject') {
    let reason = ''
    if (kind === 'reject') {
      const inputReason = window.prompt('Enter rejection reason / feedback for the school owner:')
      if (inputReason === null) return
      reason = inputReason.trim() || 'Details could not be verified'
    } else {
      const confirmApprove = window.confirm('Approve this school registration and grant the owner full management access?')
      if (!confirmApprove) return
    }

    setActionLoading(regId)
    setActionError(null)
    setActionNotice(null)
    try {
      const res = await api<{ emailSent?: boolean }>(
        `/admin/registrations/${regId}/${kind}`,
        'POST',
        kind === 'reject' ? { reason } : undefined,
      )
      reload()
      setActionNotice(
        `Registration successfully ${kind === 'approve' ? 'approved' : 'rejected'}.${
          res.emailSent ? ' The owner has been notified via email.' : ''
        }`,
      )
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed. Please try again.')
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy">Owner record</h1>
        <div className="flex items-center gap-2">
          <Link className={btn} href="/super-admin/school-registrations">
            Approvals inbox →
          </Link>
          <Link className={btn} href="/super-admin/owners">
            Back to owners
          </Link>
        </div>
      </div>

      {actionNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          {actionNotice}
        </div>
      )}
      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
          {actionError}
        </div>
      )}

      <State loading={loading && !data} error={error}>
        {r && (
          <>
            <Card
              title="Account"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  {r.schools.length > 0 && r.schools[0] && (
                    <Link
                      href={`/schools/${r.schools[0].slug || r.schools[0].id}`}
                      target="_blank"
                      className="rounded-lg border border-blue-600 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100 flex items-center gap-1 transition"
                    >
                      👁️ Complete Profile Preview ↗
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleImpersonation}
                    className={`${btn} text-xs font-semibold text-brand`}
                  >
                    🔑 Login as user
                  </button>
                  <button
                    type="button"
                    onClick={toggleOwnerStatus}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold shadow-2xs transition ${
                      r.user.status === 'active'
                        ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    }`}
                  >
                    {r.user.status === 'active' ? '⏸ Suspend owner' : '▶ Reactivate owner'}
                  </button>
                  <button
                    type="button"
                    onClick={deleteOwnerAccount}
                    className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 shadow-2xs transition"
                  >
                    🗑️ Delete Owner
                  </button>
                </div>
              }
            >
              <p className="text-sm text-slate-700">
                {r.user.firstName} {r.user.lastName} · {r.user.email}
                {r.user.phone ? ` · ${r.user.phone}` : ''}
                <br />
                Email verified: {r.user.emailVerified ? 'yes' : 'no'} · Joined{' '}
                {new Date(r.user.createdAt).toLocaleDateString('en-IN')} · Last sign-in{' '}
                {r.user.lastLoginAt ? new Date(r.user.lastLoginAt).toLocaleString('en-IN') : 'never'}{' '}
                <Badge value={r.user.status} />
              </p>
            </Card>

            <Card title="Institution">
              <p className="text-sm text-slate-700">
                {r.institution ? (
                  <>
                    {r.institution.name}
                    {r.institution.trustName ? ` · ${r.institution.trustName}` : ''}
                    {r.institution.website ? ` · ${r.institution.website}` : ''}
                    <br />
                    {r.institution.description}
                  </>
                ) : (
                  'Not created yet.'
                )}
              </p>
            </Card>

            <Card title={`Registrations (${r.registrations.length})`}>
              <div className="space-y-3">
                {r.registrations.map((g) => (
                  <div
                    key={g.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge value={g.status} />
                        <b className="text-navy">{g.schoolName}</b>
                        <span className="text-xs text-slate-500">· {g.city}, {g.state}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Registered: {new Date(g.createdAt).toLocaleDateString('en-IN')}
                        {g.reviewNote ? ` · Note: ${g.reviewNote}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {g.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={actionLoading === g.id}
                            onClick={() => decideReg(g.id, 'approve')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
                          >
                            {actionLoading === g.id ? 'Approving...' : '✓ Approve'}
                          </button>
                          <button
                            type="button"
                            disabled={actionLoading === g.id}
                            onClick={() => decideReg(g.id, 'reject')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 active:scale-95 disabled:opacity-50"
                          >
                            ✕ Reject
                          </button>
                        </>
                      )}
                      <Link
                        href="/super-admin/school-registrations"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                      >
                        Approvals Inbox →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title={`Schools and branches (${r.schools.length})`}>
              <div className="space-y-3">
                {r.schools.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-navy">
                        {s.name}
                        {s.branchName ? ` (${s.branchName})` : ''}
                        {s.isMainCampus ? ' · Main campus' : ''}
                      </b>
                      <span className="flex items-center gap-2">
                        <Badge value={s.status} />
                        <Link
                          href={`/schools/${s.slug || s.id}`}
                          target="_blank"
                          className="rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100"
                        >
                          👁️ Complete Preview ↗
                        </Link>
                        <Link className={btn} href={`/super-admin/schools/${s.id}`}>
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => transferSchool(s)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                          title="Transfer ownership of this school to another owner"
                        >
                          ⇄ Transfer
                        </button>
                      </span>
                    </div>
                    <p className="text-slate-600 mt-1">
                      {s.type} · {s.city}, {s.state} · {s.classes} · {s.boards?.join(', ')}
                    </p>
                    <p className="text-slate-600">
                      Fees ₹{s.feeMin ?? 0} to ₹{s.feeMax ?? 0} · Application fee ₹{s.applicationFee ?? 0} ·
                      Admissions {s.admissionsOpen === false ? 'closed' : 'open'} ·{' '}
                      {s.hostel ? 'Hostel' : 'No hostel'}
                    </p>
                    <p className="text-slate-600">Facilities: {s.facilities?.join(', ') || 'none listed'}</p>
                    <p className="text-slate-600">
                      UDISE {s.verification?.udiseCode ?? '–'} · Email verified{' '}
                      {s.verification?.emailVerifiedAt ? 'yes' : 'no'}
                      {s.partner ? ' · Featured' : ''}
                      {s.pinRecommended ? ' · Pinned' : ''}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <Card title={`Photos (${r.photos.length})`}>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {r.photos.map((p) => (
                  <figure key={p.id} className="text-xs rounded-xl border border-slate-100 p-2 bg-slate-50/50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb(p.url, 200)}
                      alt={p.role}
                      className="h-20 w-full rounded-lg object-cover"
                    />
                    <figcaption className="mt-1 flex items-center justify-between text-[11px]">
                      <span className="truncate font-medium">{p.role}</span>
                      <Badge value={p.status} />
                    </figcaption>
                    {p.status === 'pending' && (
                      <div className="mt-2 flex items-center justify-between gap-1 pt-1 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => decidePhoto(p.id, 'approved')}
                          className="flex-1 rounded bg-emerald-600 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                        >
                          ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => decidePhoto(p.id, 'rejected')}
                          className="flex-1 rounded bg-rose-600 py-0.5 text-[10px] font-bold text-white hover:bg-rose-700"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </figure>
                ))}
              </div>
            </Card>

            <Card title="Recent activity">
              <ul className="space-y-1 text-sm text-slate-600">
                {r.logs.map((l) => (
                  <li key={l._id}>
                    {new Date(l.createdAt).toLocaleString('en-IN')} · {l.action} · {l.targetType}{' '}
                    {l.targetId}
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )}
      </State>
    </div>
  )
}
