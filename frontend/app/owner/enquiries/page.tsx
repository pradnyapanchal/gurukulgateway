'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, Card, State, Table, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import { useOwner } from '@/components/owner/OwnerContext'

interface Row { id: string; schoolName: string; parentName: string; phone: string; email?: string; classApplying?: string; message?: string; status: 'new' | 'contacted' | 'closed'; createdAt: string }

/** Owner inbox: every enquiry for all of the owner's schools. Mark contacted / closed, export CSV. */
export default function OwnerEnquiries() {
  const { owner } = useOwner()
  const [status, setStatus] = useState('')
  const q = useLoad(() => api<{ data: Row[] }>(`/owner/enquiries?limit=100${status ? `&status=${status}` : ''}`).then((r) => r.data), [Boolean(owner), status], 15_000)
  const mark = async (id: string, s: Row['status']) => { await api(`/owner/enquiries/${id}`, 'PATCH', { status: s }).catch(() => null); q.reload() }

  const exportCsv = () => {
    if (!q.data || q.data.length === 0) return
    const headers = ['Date', 'School', 'Parent Name', 'Phone', 'Email', 'Class Applying', 'Message', 'Status']
    const rows = q.data.map((e) => [
      new Date(e.createdAt).toLocaleDateString('en-IN'),
      `"${(e.schoolName || '').replace(/"/g, '""')}"`,
      `"${(e.parentName || '').replace(/"/g, '""')}"`,
      `"${e.phone || ''}"`,
      `"${(e.email || '').replace(/"/g, '""')}"`,
      `"${(e.classApplying || '').replace(/"/g, '""')}"`,
      `"${(e.message || '').replace(/"/g, '""')}"`,
      e.status,
    ])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `enquiries_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold sm:text-2xl text-navy">Enquiries</h1>
        <div className="flex gap-2">
          <select className="rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select>
          <button type="button" className={btn} onClick={exportCsv}>Export CSV</button>
          <Link className={btn} href="/owner/dashboard">Back to panel</Link>
        </div>
      </div>
      <Card>
        <State loading={q.loading && !q.data} error={q.error} empty={q.data?.length === 0}>
          <Table head={['Date', 'School', 'Parent', 'Phone', 'Class', 'Message', 'Status', '']}>
            {q.data?.map((e) => (
              <tr key={e.id}>
                <td className="px-3 py-2.5 text-(--ad-muted)">{new Date(e.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                <td className="px-3 py-2.5 font-medium">{e.schoolName}</td>
                <td className="px-3 py-2.5">{e.parentName}<span className="block text-xs text-(--ad-muted)">{e.email}</span></td>
                <td className="px-3 py-2.5"><a className="text-(--ad-primary)" href={`tel:${e.phone}`}>{e.phone}</a></td>
                <td className="px-3 py-2.5">{e.classApplying ?? '-'}</td>
                <td className="max-w-56 truncate px-3 py-2.5 text-(--ad-muted)" title={e.message}>{e.message}</td>
                <td className="px-3 py-2.5"><Badge value={e.status} /></td>
                <td className="whitespace-nowrap px-3 py-2.5">{e.status !== 'contacted' && <button className={btn} onClick={() => mark(e.id, 'contacted')}>Contacted</button>} {e.status !== 'closed' && <button className={btn} onClick={() => mark(e.id, 'closed')}>Close</button>}</td>
              </tr>
            ))}
          </Table>
        </State>
      </Card>
    </div>
  )
}
