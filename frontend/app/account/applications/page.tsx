'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Badge, btn, Card, State, useLoad } from '@/components/admin/ui'
import { api, type Page } from '@/lib/admin-api'

interface Adm { id: string; reference?: string; trackUrl?: string; feeAmount?: number; paymentStatus?: string; schoolId: number; schoolName: string; branchName?: string; city: string; studentName: string; classApplying: string; status: string; reviewNote?: string; createdAt: string }
const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** A parent's own applications: status, school's note, withdraw. 10 per page. */
export default function MyApplications() {
  const router = useRouter(); const [page, setPage] = useState(1); const [msg, setMsg] = useState<string | null>(null)
  const { data, error, loading, reload } = useLoad(() => api<{ data: Adm[] }>(`/admissions?page=${page}&limit=10`), [page])
  const signedOut = Boolean(error && /sign in/i.test(error))
  useEffect(() => { if (signedOut) router.replace('/login?next=/account/applications') }, [signedOut, router])
  if (signedOut) return null
  const pages = (data?.meta as Page<unknown>['meta'] | undefined)?.pages ?? 1
  async function withdraw(a: Adm) {
    if (!confirm(`Withdraw the application for ${a.studentName}?`)) return
    try { await api(`/admissions/${a.id}`, 'PATCH', { status: 'withdrawn' }); setMsg('Application withdrawn.'); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }
  return (
    <main className="min-h-screen bg-(--ad-bg) p-4 text-(--ad-ink) md:p-8"><div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-navy">My admission applications</h1><Link href="/account" className="text-sm font-medium text-brand">← Account</Link></div>
      {msg && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">{msg}</p>}
      <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
        {data?.data.map((a) => (
          <Card key={a.id}>
            <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold text-navy">{a.studentName} · {a.classApplying}</p><p className="text-sm text-slate-500">{a.schoolName}{a.branchName ? ` (${a.branchName})` : ''}, {a.city} · applied {fmt(a.createdAt)}</p></div><span className="flex gap-2"><Badge value={a.status} />{a.paymentStatus && <Badge value={`fee ${a.paymentStatus.replace('_', ' ')}`} />}</span></div>
            {a.reference && <p className="mt-1 text-xs text-slate-500">Reference {a.reference}</p>}
            {a.reviewNote && <p className="mt-2 text-sm text-slate-600">Note from the school: {a.reviewNote}</p>}
            <div className="mt-3 flex flex-wrap gap-2"><Link className={btn} href={`/admissions/manage/${a.id}`}>{a.paymentStatus === 'unpaid' ? 'Documents and pay fee' : 'Documents and receipt'}</Link>{a.trackUrl && <Link className={btn} href={a.trackUrl}>Public tracking page</Link>}{['submitted', 'under_review'].includes(a.status) && <button className={btn} onClick={() => withdraw(a)}>Withdraw</button>}</div>
          </Card>))}
        <div className="flex items-center justify-between text-sm text-slate-600"><span>Page {page} of {pages}</span><span className="flex gap-2"><button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btn} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></span></div>
      </State>
    </div></main>
  )
}
