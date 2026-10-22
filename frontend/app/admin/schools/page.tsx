'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, Card, ConfirmDialog, input, State, Table, useLoad } from '@/components/admin/ui'
import { api, getList, type AdminSchool } from '@/lib/admin-api'

type Next = 'approved' | 'suspended' | 'archived'

export default function Schools() {
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1)
  const [action, setAction] = useState<{ school: AdminSchool; to: Next } | null>(null); const [msg, setMsg] = useState<string | null>(null)
  const qs = new URLSearchParams({ page: String(page), ...(q && { q }), ...(status && { status }) }).toString()
  const { data, error, loading, reload } = useLoad(() => getList<AdminSchool>(`/admin/schools?${qs}`), [qs])

  async function run() {
    if (!action) return
    const { school, to } = action; setAction(null); setMsg(null)
    try { await api(`/admin/schools/${school.id}/status`, 'PATCH', { status: to }); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }

  async function remove(s: AdminSchool) {
    if (!confirm(`Delete ${s.name} and its photos? This cannot be undone.`)) return
    try { await api(`/admin/schools/${s.id}`, 'DELETE'); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-navy">Schools</h1><Link className={btn} href="/admin/schools/new">New school</Link></div>
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <input className={`${input} max-w-xs`} placeholder="Search name or city" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select className={`${input} w-auto`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option><option value="approved">Published</option><option value="draft">Draft</option><option value="pending">Pending</option><option value="info_requested">Info requested</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option><option value="archived">Archived</option></select>
        </div>
        {msg && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{msg}</p>}
        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          <Table head={['School', 'Location', 'Type', 'Verified', 'Status', 'Actions']}>
            {data?.data.map((s) => (
              <tr key={s.id}>
                <td className="px-3 py-2"><a className="font-medium text-brand hover:underline" href={`/schools/${s.slug}`} target="_blank">{s.name}</a></td>
                <td className="px-3 py-2">{s.city}, {s.state}</td><td className="px-3 py-2">{s.type}</td><td className="px-3 py-2">{s.verified ? 'Yes' : 'No'}</td><td className="px-3 py-2"><Badge value={s.status ?? 'approved'} /></td>
                <td className="flex flex-wrap gap-1 px-3 py-2">
                  <Link className={btn} href={`/admin/schools/${s.id}`}>Edit</Link>
                  {s.status !== 'approved' && <button className={btn} onClick={() => setAction({ school: s, to: 'approved' })}>Publish</button>}
                  {s.status === 'approved' && <button className={btn} onClick={() => setAction({ school: s, to: 'suspended' })}>Unpublish</button>}
                  {s.status !== 'archived' && <button className={btn} onClick={() => setAction({ school: s, to: 'archived' })}>Archive</button>}
                  <button className={btn} onClick={() => remove(s)}>Delete</button>
                </td>
              </tr>
            ))}
          </Table>
          <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
            <span>{data?.meta?.total ?? 0} schools</span>
            <span className="flex gap-2"><button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btn} disabled={page >= (data?.meta?.pages ?? 1)} onClick={() => setPage(page + 1)}>Next</button></span>
          </div>
        </State>
      </Card>
      <ConfirmDialog open={action !== null} title={action ? `Set ${action.school.name} to ${action.to}?` : ''} message="This changes whether the school profile is visible to the public." onCancel={() => setAction(null)} onConfirm={run} />
    </div>
  )
}
