'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, Card, ConfirmDialog, input, PageHeader, State, Table, useLoad } from '@/components/admin/ui'
import { api, type AdminSchool } from '@/lib/admin-api'

type Res = { data: AdminSchool[]; meta: { total: number; page: number; pages: number; limit: number }; archivedCount?: number }
type Next = 'approved' | 'suspended'

export default function Schools() {
  const [tab, setTab] = useState<'active' | 'archived'>('active')
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1)
  const [action, setAction] = useState<{ school: AdminSchool; to: Next } | null>(null); const [msg, setMsg] = useState<string | null>(null)
  // Default list = every school except archived. The Archived tab shows only archived ones (with Restore). Nothing is deleted.
  const effective = tab === 'archived' ? 'archived' : status
  const qs = new URLSearchParams({ page: String(page), ...(q && { q }), ...(effective && { status: effective }) }).toString()
  const { data, error, loading, reload } = useLoad(() => api<Res>(`/admin/schools?${qs}`), [qs])

  async function run() {
    if (!action) return
    const { school, to } = action; setAction(null); setMsg(null)
    try { await api(`/admin/schools/${school.id}/status`, 'PATCH', { status: to }); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }
  async function archive(s: AdminSchool, restore: boolean) {
    setMsg(null)
    try { await api(`/super-admin/schools/${s.id}/${restore ? 'restore' : 'archive'}`, 'POST', {}); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }
  async function remove(s: AdminSchool) {
    if (!confirm(`Delete ${s.name} and its photos for good? This cannot be undone. (Archive keeps everything.)`)) return
    try { await api(`/admin/schools/${s.id}`, 'DELETE'); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Schools" subtitle="Everything except archived schools. Archived schools are hidden from the website and can be restored." actions={<Link className={btn} href="/super-admin/schools/new">New school</Link>} />
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(['active', 'archived'] as const).map((t) => (
            <button key={t} onClick={() => { setTab(t); setPage(1) }} className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${tab === t ? 'bg-(--ad-primary) text-white' : 'border border-(--ad-line) text-(--ad-muted)'}`}>
              {t === 'active' ? 'All schools' : `Archived${data?.archivedCount !== undefined ? ` (${data.archivedCount})` : ''}`}
            </button>
          ))}
          <input className={`${input} ml-auto max-w-xs`} placeholder="Search name or city" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          {tab === 'active' && <select className={`${input} w-auto`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option><option value="approved">Live</option><option value="draft">Draft</option><option value="pending">Waiting for approval</option><option value="info_requested">Info requested</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option></select>}
        </div>
        {msg && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{msg}</p>}
        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          <Table head={['School', 'Location', 'Type', 'Verified', 'Status', 'Actions']}>
            {data?.data.map((s) => (
              <tr key={s.id}>
                <td className="px-3 py-2"><a className="font-medium text-brand hover:underline" href={`/schools/${s.slug}`} target="_blank" rel="noreferrer">{s.name}</a></td>
                <td className="px-3 py-2">{s.city}, {s.state}</td><td className="px-3 py-2">{s.type}</td><td className="px-3 py-2">{s.verified ? 'Yes' : 'No'}</td>
                <td className="px-3 py-2"><Badge value={s.status === 'approved' ? 'approved' : (s.status ?? 'approved')} /></td>
                <td className="flex flex-wrap gap-1 px-3 py-2">
                  {tab === 'archived' ? <button className={btn} onClick={() => archive(s, true)}>Restore</button> : (
                    <>
                      <Link className={btn} href={`/super-admin/schools/${s.id}`}>Edit</Link>
                      {s.status !== 'approved' && <button className={btn} onClick={() => setAction({ school: s, to: 'approved' })}>Publish</button>}
                      {s.status === 'approved' && <button className={btn} onClick={() => setAction({ school: s, to: 'suspended' })}>Unpublish</button>}
                      <button className={btn} onClick={() => archive(s, false)}>Archive</button>
                    </>
                  )}
                  {tab === 'archived' && <button className={btn} onClick={() => remove(s)}>Delete</button>}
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
      <ConfirmDialog open={action !== null} title={action ? `Set ${action.school.name} to ${action.to === 'approved' ? 'live' : 'suspended'}?` : ''} message="This changes whether the school profile is visible to the public." onCancel={() => setAction(null)} onConfirm={run} />
    </div>
  )
}
