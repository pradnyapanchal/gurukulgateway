'use client'
import { useState } from 'react'
import { btn, btnPrimary, Card, input, State, useLoad } from '@/components/admin/ui'
import { api, thumb, type PhotoRec } from '@/lib/admin-api'

/** Photo approval queue: nothing an owner uploads is public until it is approved here. */
export default function PhotoQueue() {
  const [status, setStatus] = useState('pending'); const [notes, setNotes] = useState<Record<number, string>>({}); const [msg, setMsg] = useState<string | null>(null)
  const { data, error, loading, reload } = useLoad(() => api<{ data: PhotoRec[] }>(`/admin/photos?status=${status}`), [status])
  async function decide(p: PhotoRec, decision: 'approved' | 'rejected') {
    setMsg(null)
    try { await api(`/admin/photos/${p.id}/review`, 'POST', { decision, note: notes[p.id] ?? '' }); setMsg(`Photo ${decision}. The owner was notified.`); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-navy">Photo approvals</h1>
        <select className={`${input} w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
      {msg && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">{msg}</p>}
      <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
        <div className="grid gap-4 sm:grid-cols-2">
          {data?.data.map((p) => (
            <Card key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(p.url, 600)} alt={p.caption || p.role} className="h-44 w-full rounded-xl object-cover" />
              <p className="mt-2 text-sm font-semibold text-navy">{p.school?.name}{p.school?.branchName ? ` (${p.school.branchName})` : ''} · {p.role}</p>
              <p className="text-xs text-slate-500">{p.school?.city} · {new Date(p.createdAt).toLocaleString('en-IN')}{p.caption ? ` · ${p.caption}` : ''}</p>
              {status === 'pending' && <><input className={`${input} mt-2`} placeholder="Note to owner (shown if you reject)" value={notes[p.id] ?? ''} onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })} />
                <div className="mt-2 flex gap-2"><button className={btnPrimary} onClick={() => decide(p, 'approved')}>Approve</button><button className={btn} onClick={() => decide(p, 'rejected')}>Reject</button></div></>}
            </Card>))}
        </div>
      </State>
    </div>
  )
}
