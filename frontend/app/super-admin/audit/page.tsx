'use client'
import { useState } from 'react'
import { Card, input, PageHeader, Pagination, State, Table, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'
import { ChangeHistoryRevertPanel } from '@/components/shared/ChangeHistoryRevertPanel'

type Row = { id: string; action: string; targetType: string; targetId: string; meta: Record<string, unknown> | null; ip: string | null; createdAt: string; actor: { email: string; name: string } | null }
type Res = { data: Row[]; meta: { total: number; page: number; pages: number; limit: number } }

export default function Audit() {
  const [q, setQ] = useState(''); const [prefix, setPrefix] = useState(''); const [page, setPage] = useState(1)
  const qs = new URLSearchParams({ page: String(page), limit: '30', ...(q && { q }), ...(prefix && { action: prefix }) }).toString()
  const { data, error, loading, reload } = useLoad(() => api<Res>(`/super-admin/audit?${qs}`), [qs])
  const clearLogs = async () => {
    if (!confirm('Clear all audit log entries?')) return
    await api('/super-admin/audit/clear', 'DELETE')
    reload()
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader title="Audit log" subtitle="Who did what, when and from where. Entries cannot be edited here." />
        <DataActionsBar rows={data?.data || []} filename="gurukul_audit_logs" title="Audit & Owner Edit Logs" onRefresh={reload} onDeleteAll={() => void clearLogs()} deleteAllLabel="Clear Logs" sqlScope="all" />
      </div>
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <input className={`${input} max-w-xs`} placeholder="Search e-mail, IP, record id or action" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select className={`${input} w-auto`} value={prefix} onChange={(e) => { setPrefix(e.target.value); setPage(1) }}>
            <option value="">All events</option><option value="sa.">Sign-ins and account</option><option value="school">Schools</option><option value="admin.">Admin actions</option><option value="home_section">Home sections</option><option value="settings">Settings</option>
          </select>
        </div>
        <State loading={loading && !data} error={error} empty={!data?.data || data.data.length === 0}>
          <Table head={['When', 'Who', 'Action', 'Record', 'Details', 'IP']}>
            {Array.isArray(data?.data) && data.data.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN') : '—'}</td>
                <td>{r.actor?.email ?? '—'}</td>
                <td className="font-mono text-xs font-semibold">{r.action}</td>
                <td>{r.targetType} {r.targetId}</td>
                <td className="max-w-xs truncate font-mono text-xs text-(--ad-muted)" title={typeof r.meta === 'object' && r.meta ? JSON.stringify(r.meta) : String(r.meta || '')}>
                  {typeof r.meta === 'object' && r.meta ? JSON.stringify(r.meta) : String(r.meta || '')}
                </td>
                <td>{r.ip ?? '-'}</td>
              </tr>
            ))}
          </Table>
          {data?.meta && <Pagination page={page} pages={data.meta.pages} total={data.meta.total} noun="events" onPage={setPage} />}
        </State>
      </Card>
      <ChangeHistoryRevertPanel />
    </div>
  )
}
