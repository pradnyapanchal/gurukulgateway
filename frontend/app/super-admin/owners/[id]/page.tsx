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

      <State loading={loading && !data} error={error}>
        {r && (
          <>
            <Card title="Account" action={<button type="button" onClick={handleImpersonation} className={`${btn} text-xs font-semibold text-brand`}>🔑 Login as user</button>}>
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
              {actionNotice && (
                <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-800">
                  {actionNotice}
                </div>
              )}
              {actionError && (
                <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs font-semibold text-rose-800">
                  {actionError}
                </div>
              )}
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
                        <Link className={btn} href={`/super-admin/schools/${s.id}`}>
                          Edit
                        </Link>
                      </span>
                    </div>
                    <p className="text-slate-600">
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
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {r.photos.map((p) => (
                  <figure key={p.id} className="text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb(p.url, 160)}
                      alt={p.role}
                      className="h-16 w-full rounded-lg object-cover"
                    />
                    <figcaption className="mt-1 flex justify-between">
                      <span>{p.role}</span>
                      <Badge value={p.status} />
                    </figcaption>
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
