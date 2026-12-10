'use client'
import { useState } from 'react'
import { Badge, btn, Card, ConfirmDialog, input, LiveBadge, State, Table, useLoad } from '@/components/admin/ui'
import { api, getList, type AppUser } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

type Action = { user: AppUser; kind: 'suspend' | 'activate' | 'delete' | 'revoke' }
const TEXT = {
  suspend: 'Suspend account',
  activate: 'Activate account',
  delete: 'Delete account permanently',
  revoke: 'Sign out everywhere',
}

export default function Users() {
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [action, setAction] = useState<Action | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [msg, setMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const qs = new URLSearchParams({
    page: String(page),
    ...(q && { q }),
    ...(role && { role }),
    ...(status && { status }),
  }).toString()

  const { data, error, loading, reload, updatedAt } = useLoad(
    () => getList<AppUser>(`/admin/users?${qs}`),
    [qs],
    10_000
  )

  async function run() {
    if (!action) return
    const { user, kind } = action
    setAction(null)
    setMsg(null)
    setSuccessMsg(null)
    try {
      if (kind === 'delete') {
        await api(`/admin/users/${user.id}`, 'DELETE')
        setSuccessMsg(`Successfully deleted ${user.role === 'parent' ? 'parent' : 'user'} "${user.firstName} ${user.lastName}".`)
      } else if (kind === 'revoke') {
        await api(`/admin/users/${user.id}/revoke-sessions`, 'POST')
        setSuccessMsg(`Signed out ${user.firstName} ${user.lastName} from all active sessions.`)
      } else {
        await api(`/admin/users/${user.id}`, 'PATCH', {
          status: kind === 'suspend' ? 'suspended' : 'active',
        })
        setSuccessMsg(`Account status updated to ${kind === 'suspend' ? 'Suspended' : 'Active'}.`)
      }
      reload()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Operation failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users, Parents &amp; Owners</h1>
          <p className="text-xs text-slate-500">Manage, deactivate, or delete registered parent and school owner accounts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataActionsBar rows={data?.data || []} filename="gurukul_users" title="Users, Parents & Owners" onRefresh={reload} sqlScope="users" />
          <LiveBadge at={updatedAt} />
        </div>
      </div>

      {/* Role filter quick tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => { setRole(''); setPage(1) }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
            role === '' ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All Accounts
        </button>
        <button
          type="button"
          onClick={() => { setRole('parent'); setPage(1) }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
            role === 'parent' ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          👨‍👩‍👧 Parents Only
        </button>
        <button
          type="button"
          onClick={() => { setRole('school_owner'); setPage(1) }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
            role === 'school_owner' ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          🏫 School Owners
        </button>
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <input
            className={`${input} max-w-xs`}
            placeholder="Search name or email"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
          />
          <select
            className={`${input} w-auto`}
            value={role}
            onChange={(e) => {
              setRole(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All roles</option>
            <option value="parent">Parent</option>
            <option value="school_owner">School owner</option>
            <option value="admin">Admin</option>
          </select>
          <select
            className={`${input} w-auto`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deleted">Deleted</option>
          </select>
        </div>

        {msg && (
          <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700" role="alert">
            {msg}
          </p>
        )}
        {successMsg && (
          <p className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700" role="alert">
            {successMsg}
          </p>
        )}

        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          {selectedIds.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs">
              <span className="font-bold text-blue-900">{selectedIds.length} selected</span>
              <button
                type="button"
                onClick={async () => {
                  for (const id of selectedIds) await api(`/admin/users/${id}`, 'PATCH', { status: 'active' }).catch(() => null)
                  setSuccessMsg(`Activated ${selectedIds.length} user(s).`)
                  setSelectedIds([])
                  reload()
                }}
                className="rounded bg-emerald-600 px-2.5 py-1 font-semibold text-white cursor-pointer"
              >
                Activate Selected
              </button>
              <button
                type="button"
                onClick={async () => {
                  for (const id of selectedIds) await api(`/admin/users/${id}`, 'PATCH', { status: 'suspended' }).catch(() => null)
                  setSuccessMsg(`Suspended ${selectedIds.length} user(s).`)
                  setSelectedIds([])
                  reload()
                }}
                className="rounded bg-amber-600 px-2.5 py-1 font-semibold text-white cursor-pointer"
              >
                Suspend Selected
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(`Delete ${selectedIds.length} selected user(s)?`)) return
                  for (const id of selectedIds) await api(`/admin/users/${id}`, 'DELETE').catch(() => null)
                  setSuccessMsg(`Deleted ${selectedIds.length} user(s).`)
                  setSelectedIds([])
                  reload()
                }}
                className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white cursor-pointer"
              >
                Delete Selected
              </button>
            </div>
          )}
          <div className="mb-2 flex items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={(data?.data?.length || 0) > 0 && (data?.data || []).every((u) => selectedIds.includes(String(u.id)))}
                onChange={(e) => setSelectedIds(e.target.checked ? (data?.data || []).map((u) => String(u.id)) : [])}
              />
              Select All ({selectedIds.length})
            </label>
          </div>
          <Table head={['Select', 'Name', 'Email', 'Mobile', 'Class', 'Role', 'Joined', 'Status', 'Actions']}>
            {data?.data.map((u) => (
              <tr key={u.id}>
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(String(u.id))}
                    onChange={(e) => setSelectedIds((prev) => e.target.checked ? [...prev, String(u.id)] : prev.filter((x) => x !== String(u.id)))}
                  />
                </td>
                <td className="px-3 py-2 font-medium text-slate-900">
                  {u.firstName} {u.lastName}
                </td>
                <td className="px-3 py-2 text-slate-600">{u.email}</td>
                <td className="px-3 py-2 font-mono text-xs">{u.phone ?? '-'}</td>
                <td className="px-3 py-2 text-xs">{u.classApplying ?? '-'}</td>
                <td className="px-3 py-2">
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                    u.role === 'parent' ? 'bg-amber-100 text-amber-900' : u.role === 'school_owner' ? 'bg-blue-100 text-blue-900' : 'bg-purple-100 text-purple-900'
                  }`}>
                    {u.role.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-3 py-2 text-xs text-slate-500">
                  {new Date(u.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </td>
                <td className="px-3 py-2">
                  <Badge value={u.status} />
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {u.status === 'active' ? (
                      <button
                        type="button"
                        className={btn}
                        onClick={() => setAction({ user: u, kind: 'suspend' })}
                      >
                        Suspend
                      </button>
                    ) : u.status === 'suspended' ? (
                      <button
                        type="button"
                        className={btn}
                        onClick={() => setAction({ user: u, kind: 'activate' })}
                      >
                        Activate
                      </button>
                    ) : null}
                    {u.status !== 'deleted' && (
                      <>
                        <button
                          type="button"
                          className={btn}
                          onClick={() => setAction({ user: u, kind: 'revoke' })}
                        >
                          Sign out
                        </button>
                        <button
                          type="button"
                          onClick={() => setAction({ user: u, kind: 'delete' })}
                          className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition shadow-2xs"
                        >
                          {u.role === 'parent' ? 'Delete Parent' : 'Delete User'}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
          <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
            <span>{data?.meta?.total ?? 0} users</span>
            <span className="flex gap-2">
              <button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              <button
                className={btn}
                disabled={page >= (data?.meta?.pages ?? 1)}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </span>
          </div>
        </State>
      </Card>
      <ConfirmDialog
        open={action !== null}
        title={action ? TEXT[action.kind] : ''}
        message={
          action
            ? `Are you sure you want to perform this action for ${action.user.role === 'parent' ? 'parent' : 'user'} "${action.user.firstName} ${action.user.lastName}" (${action.user.email})?`
            : ''
        }
        onCancel={() => setAction(null)}
        onConfirm={run}
      />
    </div>
  )
}
