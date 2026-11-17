'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, btnPrimary, Card, input, State, useLoad } from '@/components/admin/ui'
import { api, type Page } from '@/lib/admin-api'
import { API_ORIGIN } from '@/lib/admissions'
import { useOwner } from '@/components/owner/OwnerContext'
import { useSchoolSubscription } from '@/lib/subscription'


interface Adm { id: string; reference?: string; feeAmount?: number; paymentStatus?: string; files?: { id: string; kind: string; fileName: string; url: string }[]; schoolName: string; branchName?: string; city: string; studentName: string; dob: string; gender: string; classApplying: string; previousSchool?: string; guardianName: string; relation: string; phone: string; email: string; address: string; message?: string; status: string; reviewNote?: string; createdAt: string }
const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** Owner inbox of student admission applications for all of the owner's schools. 15 per page. */
export default function OwnerAdmissions() {
  const { primarySchool } = useOwner()
  const sub = useSchoolSubscription(primarySchool?.id)
  const isViewOnly = sub.plan.admissionsAccess === 'view_only'

  const [page, setPage] = useState(1); const [status, setStatus] = useState(''); const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { data, error, loading, reload } = useLoad(() => api<{ data: Adm[] }>(`/owner/admissions?page=${page}&limit=15${status ? `&status=${status}` : ''}`), [page, status], 20_000)
  const pages = (data?.meta as Page<unknown>['meta'] | undefined)?.pages ?? 1
  async function decide(a: Adm, to: 'under_review' | 'accepted' | 'rejected') {
    if (busy) return
    if (isViewOnly) {
      alert(`Admission decision actions require a Basic or Premium plan. Your current plan (${sub.plan.name}) is in View-Only mode.`)
      return
    }
    const note = to === 'under_review' ? '' : (window.prompt(`Note for the parent (optional) - ${to === 'accepted' ? 'accepting' : 'rejecting'} ${a.studentName}`) ?? null)
    if (note === null) return
    setBusy(true)
    try {
      await api(`/owner/admissions/${a.id}`, 'PATCH', { status: to, note })
      setMsg(`${a.studentName}: ${to.replace('_', ' ')}. The parent was emailed.`)
      await reload()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-4">
      {isViewOnly && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="text-lg">🔒</span>
            <div>
              <p className="font-bold text-amber-950">Free Starter Plan: View-Only Admissions Active</p>
              <p className="text-[11px] text-amber-800">
                You can review student applications and documents. Upgrade to <strong>Basic</strong> or <strong>Premium</strong> to accept students, issue offers, and manage admission workflows.
              </p>
            </div>
          </div>
          <Link
            href="/owner/subscription"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 font-bold text-white text-xs hover:bg-amber-700 transition shrink-0"
          >
            Upgrade Plan ↗
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold text-navy">Admission applications</h1>
        <div className="flex items-center gap-2"><select className={`${input} w-auto`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option>{['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
          <a className={btn} href="/api/owner/admissions?format=csv">Export CSV</a><Link href="/owner/dashboard" className={btn}>Dashboard</Link></div></div>
      {msg && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">{msg}</p>}
      <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
        {data?.data.map((a) => (
          <Card key={a.id}>
            <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold text-navy">{a.studentName} · {a.classApplying}</p><p className="text-sm text-slate-500">{a.schoolName}{a.branchName ? ` (${a.branchName})` : ''}, {a.city} · applied {fmt(a.createdAt)}</p></div><span className="flex gap-2"><Badge value={a.status} />{a.paymentStatus && <Badge value={`fee ${a.paymentStatus.replace('_', ' ')}`} />}</span></div>
            {a.reference && <p className="mt-1 text-xs text-slate-500">Reference {a.reference}</p>}
            <p className="mt-2 text-sm text-slate-600">Born {fmt(a.dob)} · {a.gender}{a.previousSchool ? ` · previously ${a.previousSchool}` : ''}</p>
            <p className="text-sm text-slate-600">{a.guardianName} ({a.relation}) · {a.phone} · {a.email}</p>
            <p className="text-sm text-slate-600">{a.address}</p>{a.message && <p className="mt-1 text-sm text-slate-700">“{a.message}”</p>}
            {a.files && a.files.length > 0 && <p className="mt-1 text-sm">Documents: {a.files.map((f) => <a key={f.id} className="mr-3 text-brand" target="_blank" rel="noreferrer" href={`${API_ORIGIN}${f.url}`}>{f.kind.replace(/_/g, ' ')}</a>)}</p>}
            {a.reviewNote && <p className="mt-1 text-xs text-slate-500">Your note: {a.reviewNote}</p>}
            {['submitted', 'under_review'].includes(a.status) && <div className="mt-3 flex flex-wrap gap-2">
              {a.status === 'submitted' && <button className={btn} disabled={busy} onClick={() => decide(a, 'under_review')}>{busy ? 'Processing...' : 'Start review'}</button>}
              <button className={btnPrimary} disabled={busy} onClick={() => decide(a, 'accepted')}>{busy ? 'Accepting...' : 'Accept'}</button><button className={btn} disabled={busy} onClick={() => decide(a, 'rejected')}>{busy ? 'Rejecting...' : 'Reject'}</button></div>}
          </Card>))}
        <div className="flex items-center justify-between text-sm text-slate-600"><span>Page {page} of {pages}</span><span className="flex gap-2"><button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btn} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></span></div>
      </State>
    </div>
  )
}
