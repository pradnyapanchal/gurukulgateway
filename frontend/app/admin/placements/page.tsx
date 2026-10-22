'use client'
import { useState } from 'react'
import { Card, input, State, Table, useLoad } from '@/components/admin/ui'
import { api, getList, type AdminSchool } from '@/lib/admin-api'

/** Controls the home page sections: Featured (partner schools) and Recommended (pinned schools come first). */
export default function Placements() {
  const [q, setQ] = useState(''); const [msg, setMsg] = useState<string | null>(null)
  const { data, error, loading, reload } = useLoad(() => getList<AdminSchool>(`/admin/schools?status=approved&limit=100${q ? `&q=${encodeURIComponent(q)}` : ''}`), [q])
  async function toggle(s: AdminSchool, k: 'featured' | 'recommended', v: boolean) {
    setMsg(null); try { await api(`/admin/schools/${s.id}/placement`, 'PATCH', { [k]: v }); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Home sections</h1>
      <p className="text-sm text-slate-600">Only published schools can be placed. Featured fills the Featured section. Pinned schools appear first in Recommended, ahead of the automatic ranking. Changes show on the public site after its cache refreshes.</p>
      {msg && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{msg}</p>}
      <Card>
        <input className={`${input} mb-3 max-w-xs`} placeholder="Search name or city" value={q} onChange={(e) => setQ(e.target.value)} />
        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          <Table head={['School', 'City', 'Featured', 'Pinned in Recommended']}>
            {data?.data.map((s) => (
              <tr key={s.id}><td className="px-3 py-2 font-medium">{s.name}{s.branchName ? ` (${s.branchName})` : ''}</td><td className="px-3 py-2">{s.city}</td>
                <td className="px-3 py-2"><input type="checkbox" aria-label={`Feature ${s.name}`} checked={!!s.partner} onChange={(e) => toggle(s, 'featured', e.target.checked)} /></td>
                <td className="px-3 py-2"><input type="checkbox" aria-label={`Pin ${s.name}`} checked={!!s.pinRecommended} onChange={(e) => toggle(s, 'recommended', e.target.checked)} /></td></tr>))}
          </Table>
        </State>
      </Card>
    </div>
  )
}
