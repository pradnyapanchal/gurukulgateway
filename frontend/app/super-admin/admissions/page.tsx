'use client'
import { useState } from 'react'
import { Badge, btn, Card, input, State, Table, useLoad } from '@/components/admin/ui'
import { api, type Page } from '@/lib/admin-api'
import { API_ORIGIN, rupees } from '@/lib/admissions'

interface Row {
  id: string; reference: string; trackUrl: string; studentName: string; classApplying: string; status: string; paymentStatus: string; feeAmount: number; createdAt: string
  guardianName: string; phone: string; email: string
  applicant: { name: string; email: string; phone?: string }
  school: { id: number; name: string; branchName?: string; city: string; state: string; owner: { name: string; email: string } | null }
}
interface Summary { total: number; paid: number; collected: number }

/** Super admin: every student admission - who applied, for which student, in which school, and whether the fee was paid. */
export default function AdminAdmissions() {
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [pay, setPay] = useState(''); const [page, setPage] = useState(1)
  const qs = `page=${page}&limit=20${q ? `&q=${encodeURIComponent(q)}` : ''}${status ? `&status=${status}` : ''}${pay ? `&paymentStatus=${pay}` : ''}`
  const d = useLoad(() => api<Page<Row> & { summary: Summary }>(`/admin/admissions?${qs}`), [qs], 20_000)
  const pages = d.data?.meta.pages ?? 1
  return (
    <div className="mx-auto w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Admissions and registrations by school</h1>
        <div className="flex items-center gap-2">
          <a className={btn} href="/super-admin/admission-process">
            ⚙️ Edit Admission Process Roadmap
          </a>
          <a className={btn} href={`${API_ORIGIN}/api/admin/admissions?format=csv${q ? `&q=${encodeURIComponent(q)}` : ''}${status ? `&status=${status}` : ''}${pay ? `&paymentStatus=${pay}` : ''}`}>
            Export CSV
          </a>
        </div>
      </div>
      {d.data?.summary && <div className="grid gap-3 sm:grid-cols-3">{[['Applications', d.data.summary.total], ['Fees paid', d.data.summary.paid], ['Fees collected', rupees(d.data.summary.collected)]].map(([l, v]) => <Card key={l as string}><p className="text-xs text-(--ad-muted)">{l}</p><p className="text-2xl font-bold">{v}</p></Card>)}</div>}
      <Card>
        <div className="mb-3 flex flex-wrap gap-2">
          <input className={`${input} max-w-xs`} placeholder="Search student, parent, school, city, reference" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select className={`${input} w-auto`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option>{['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
          <select className={`${input} w-auto`} value={pay} onChange={(e) => { setPay(e.target.value); setPage(1) }}><option value="">All payments</option>{['paid', 'unpaid', 'not_required'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
        </div>
        <State loading={d.loading && !d.data} error={d.error} empty={d.data?.data.length === 0}>
          <Table head={['Date', 'Reference', 'Student', 'Parent (registered account)', 'School', 'School owner', 'Status', 'Fee']}>
            {d.data?.data.map((a) => (
              <tr key={a.id}>
                <td className="px-3 py-2.5 text-(--ad-muted)">{new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                <td className="px-3 py-2.5 font-mono text-xs"><a className="text-brand" href={a.trackUrl} target="_blank" rel="noreferrer">{a.reference}</a></td>
                <td className="px-3 py-2.5 font-medium">{a.studentName}<span className="block text-xs text-(--ad-muted)">{a.classApplying}</span></td>
                <td className="px-3 py-2.5">{a.applicant.name}<span className="block text-xs text-(--ad-muted)">{a.applicant.email} · {a.phone}</span></td>
                <td className="px-3 py-2.5">{a.school.name}{a.school.branchName ? ` (${a.school.branchName})` : ''}<span className="block text-xs text-(--ad-muted)">{a.school.city}, {a.school.state}</span></td>
                <td className="px-3 py-2.5">{a.school.owner ? <>{a.school.owner.name}<span className="block text-xs text-(--ad-muted)">{a.school.owner.email}</span></> : '-'}</td>
                <td className="px-3 py-2.5"><Badge value={a.status} /></td>
                <td className="px-3 py-2.5">{rupees(a.feeAmount)}<span className="block"><Badge value={a.paymentStatus.replace('_', ' ')} /></span></td>
              </tr>))}
          </Table>
          <div className="mt-3 flex items-center justify-between text-sm text-(--ad-muted)"><span>Page {page} of {pages}</span><span className="flex gap-2"><button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btn} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></span></div>
        </State>
      </Card>
    </div>
  )
}
