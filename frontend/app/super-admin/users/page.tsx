'use client'
import { useState } from 'react'
import { Badge, btn, Card, ConfirmDialog, input, LiveBadge, State, Table, useLoad } from '@/components/admin/ui'
import { api, getList, type AppUser } from '@/lib/admin-api'

type Action = { user: AppUser; kind: 'suspend' | 'activate' | 'delete' | 'revoke' }
const TEXT = { suspend: 'Suspend account', activate: 'Activate account', delete: 'Delete account', revoke: 'Sign out everywhere' }

export default function Users() {
  const [q, setQ] = useState(''); const [role, setRole] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1)
  const [action, setAction] = useState<Action | null>(null); const [msg, setMsg] = useState<string | null>(null)
  const qs = new URLSearchParams({ page: String(page), ...(q && { q }), ...(role && { role }), ...(status && { status }) }).toString()
  const { data, error, loading, reload, updatedAt } = useLoad(() => getList<AppUser>(`/admin/users?${qs}`), [qs], 10_000)

  async function run() {
    if (!action) return
    const { user, kind } = action; setAction(null); setMsg(null)
    try {
      if (kind === 'delete') await api(`/admin/users/${user.id}`, 'DELETE')
      else if (kind === 'revoke') await api(`/admin/users/${user.id}/revoke-sessions`, 'POST')
      else await api(`/admin/users/${user.id}`, 'PATCH', { status: kind === 'suspend' ? 'suspended' : 'active' })
      reload()
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Users and parents</h1><LiveBadge at={updatedAt} /></div>
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <input className={`${input} max-w-xs`} placeholder="Search name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select className={`${input} w-auto`} value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }}><option value="">All roles</option><option value="parent">Parent</option><option value="school_owner">School owner</option><option value="admin">Admin</option></select>
          <select className={`${input} w-auto`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="deleted">Deleted</option></select>
        </div>
        {msg && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{msg}</p>}
        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          <Table head={['Name', 'Email', 'Mobile', 'Class', 'Role', 'Joined', 'Status', 'Actions']}>
            {data?.data.map((u) => (
              <tr key={u.id}>
                <td className="px-3 py-2">{u.firstName} {u.lastName}</td><td className="px-3 py-2">{u.email}</td>
                <td className="px-3 py-2">{u.phone ?? '-'}</td><td className="px-3 py-2">{u.classApplying ?? '-'}</td><td className="px-3 py-2">{u.role.replace('_', ' ')}</td><td className="px-3 py-2">{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td><td className="px-3 py-2"><Badge value={u.status} /></td>
                <td className="flex flex-wrap gap-1 px-3 py-2">
                  {u.status === 'active' ? <button className={btn} onClick={() => setAction({ user: u, kind: 'suspend' })}>Suspend</button> : u.status === 'suspended' && <button className={btn} onClick={() => setAction({ user: u, kind: 'activate' })}>Activate</button>}
                  {u.status !== 'deleted' && <><button className={btn} onClick={() => setAction({ user: u, kind: 'revoke' })}>Sign out</button><button className={btn} onClick={() => setAction({ user: u, kind: 'delete' })}>Delete</button></>}
                </td>
              </tr>
            ))}
          </Table>
          <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
            <span>{data?.meta?.total ?? 0} users</span>
            <span className="flex gap-2"><button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btn} disabled={page >= (data?.meta?.pages ?? 1)} onClick={() => setPage(page + 1)}>Next</button></span>
          </div>
        </State>
      </Card>
      <ConfirmDialog open={action !== null} title={action ? TEXT[action.kind] : ''} message={action ? `${action.user.firstName} ${action.user.lastName} (${action.user.email})` : ''} onCancel={() => setAction(null)} onConfirm={run} />
    </div>
  )
}
