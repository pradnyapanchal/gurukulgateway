'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, Card, input, State, Table, useLoad } from '@/components/admin/ui'
import { getList } from '@/lib/admin-api'

interface OwnerRow { _id: string; firstName: string; lastName: string; email: string; phone?: string; status: string; schools: number; live: number; createdAt: string }

export default function Owners() {
  const [q, setQ] = useState(''); const [page, setPage] = useState(1)
  const { data, error, loading } = useLoad(() => getList<OwnerRow>(`/admin/owners?page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`), [q, page])
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Owner records</h1>
      <Card>
        <input className={`${input} mb-3 max-w-xs`} placeholder="Search name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          <Table head={['Owner', 'Email', 'Schools', 'Live', 'Status', '']}>
            {data?.data.map((o) => (
              <tr key={o._id}><td className="px-3 py-2 font-medium">{o.firstName} {o.lastName}</td><td className="px-3 py-2">{o.email}</td><td className="px-3 py-2">{o.schools}</td><td className="px-3 py-2">{o.live}</td><td className="px-3 py-2"><Badge value={o.status} /></td>
                <td className="px-3 py-2"><Link className={btn} href={`/super-admin/owners/${o._id}`}>Full record</Link></td></tr>))}
          </Table>
          <div className="mt-3 flex justify-between text-sm text-slate-600"><span>{data?.meta?.total ?? 0} owners</span><span className="flex gap-2"><button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btn} disabled={page >= (data?.meta?.pages ?? 1)} onClick={() => setPage(page + 1)}>Next</button></span></div>
        </State>
      </Card>
    </div>
  )
}
