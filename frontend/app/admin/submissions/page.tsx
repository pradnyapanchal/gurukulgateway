'use client'
import { useState } from 'react'
import { btn, btnPrimary, Card, input, State, useLoad } from '@/components/admin/ui'
import { api, getList, type AdminSchool, type OwnerSchool } from '@/lib/admin-api'
import { Badge } from '@/components/admin/ui'

/** Super admin: schools and branches that owners submitted for review. Each decision emails the owner. */
export default function Submissions() {
  const { data, error, loading, reload } = useLoad(() => api<{ data: OwnerSchool[] }>('/admin/submissions'), [])
  const live = useLoad(() => getList<AdminSchool>('/admin/schools?limit=50'), [])
  const flip = async (s: AdminSchool, to: 'approved' | 'suspended') => { setMsg(null); try { await api(`/admin/schools/${s.id}/status`, 'PATCH', { status: to }); live.reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') } }
  const [notes, setNotes] = useState<Record<number, string>>({}); const [msg, setMsg] = useState<string | null>(null)

  async function decide(s: OwnerSchool, decision: 'approved' | 'rejected' | 'info_requested') {
    setMsg(null)
    try {
      const r = await api<{ emailSent: boolean }>(`/admin/schools/${s.id}/review`, 'POST', { decision, note: notes[s.id] ?? '' })
      setMsg(`${s.name} ${decision}. ${r.emailSent ? 'Owner emailed.' : 'Email could not be sent, check the mail settings.'}`); reload()
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">School submissions</h1>
      {msg && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">{msg}</p>}
      <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
        {data?.data.map((s) => (
          <Card key={s.id} title={`${s.name}${s.branchName ? ` (${s.branchName})` : ''}`}>
            <p className="text-sm text-slate-600">{s.type} · {s.city}, {s.state} · {s.classes} · {s.boards?.join(', ') || 'Board not set'}</p>
            <p className="mt-1 text-sm text-slate-600">{s.address} · {s.phone} · {s.email} · {s.website}</p>
            <p className="mt-1 text-sm text-slate-600">UDISE {s.verification?.udiseCode} · Email verified {s.verification?.emailVerifiedAt ? 'yes' : 'no'} · Phone verified {s.verification?.phoneVerifiedAt ? 'yes' : 'no'}</p>
            <p className="mt-2 text-sm">{s.description}</p>
            <input className={`${input} mt-3`} placeholder="Note to the owner (shown if you reject)" value={notes[s.id] ?? ''} onChange={(e) => setNotes({ ...notes, [s.id]: e.target.value })} />
            <div className="mt-3 flex gap-2"><button className={btnPrimary} onClick={() => decide(s, 'approved')}>Approve and publish</button><button className={btn} onClick={() => decide(s, 'info_requested')}>Ask for info</button><button className={btn} onClick={() => decide(s, 'rejected')}>Reject</button></div>
          </Card>
        ))}
      </State>
      <Card title="Live and suspended schools">
        <State loading={live.loading && !live.data} error={live.error} empty={!live.data?.data.some((x) => ['approved', 'suspended'].includes(x.status))}>
          {live.data?.data.filter((x) => ['approved', 'suspended'].includes(x.status)).map((x) => (
            <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line) py-2 text-sm last:border-0"><span>{x.name}{x.branchName ? ` (${x.branchName})` : ''}, {x.city} <Badge value={x.status} /></span>
              {x.status === 'approved' ? <button className={btn} onClick={() => flip(x, 'suspended')}>Suspend</button> : <button className={btn} onClick={() => flip(x, 'approved')}>Restore</button>}</div>))}
        </State>
      </Card>
    </div>
  )
}
