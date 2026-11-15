'use client'
import { Badge, Card, State, Table, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface Row { id: string; schoolName: string; parentName: string; phone: string; email?: string; classApplying?: string; message?: string; status: string; createdAt: string }

/** Every parent enquiry across all schools (read-only; owners reply from their own inbox). */
export default function AdminEnquiries() {
  const q = useLoad(() => api<{ data: Row[] }>('/admin/enquiries?limit=100').then((r) => (Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : []) as Row[]), [], 15_000)
  return (
    <div className="mx-auto w-full space-y-5">
      <h1 className="text-xl font-bold">Parent enquiries</h1>
      <Card>
        <State loading={q.loading} error={q.error} empty={!q.data || q.data.length === 0}>
          <Table head={['Date', 'School', 'Parent', 'Phone', 'Class', 'Message', 'Status']}>
            {Array.isArray(q.data) && q.data.map((e) => (
              <tr key={e.id}>
                <td className="px-3 py-2.5 text-(--ad-muted)">{new Date(e.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                <td className="px-3 py-2.5 font-medium">{e.schoolName}</td>
                <td className="px-3 py-2.5">{e.parentName}<span className="block text-xs text-(--ad-muted)">{e.email}</span></td>
                <td className="px-3 py-2.5">{e.phone}</td>
                <td className="px-3 py-2.5">{e.classApplying ?? '-'}</td>
                <td className="max-w-xs truncate px-3 py-2.5 text-(--ad-muted)" title={e.message}>{e.message}</td>
                <td className="px-3 py-2.5"><Badge value={e.status} /></td>
              </tr>
            ))}
          </Table>
        </State>
      </Card>
    </div>
  )
}
