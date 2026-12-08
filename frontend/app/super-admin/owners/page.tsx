'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, Card, input, State, Table, useLoad } from '@/components/admin/ui'
import { api, getList } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

interface OwnerRow {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  status: string
  schools: number
  live: number
  createdAt: string
}

export default function Owners() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [errorNotice, setErrorNotice] = useState<string | null>(null)

  const { data, error, loading, reload } = useLoad(
    () => getList<OwnerRow>(`/admin/owners?page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`),
    [q, page]
  )

  const handleDeleteOwner = async (o: OwnerRow) => {
    const ok = window.confirm(
      `Are you sure you want to delete owner "${o.firstName} ${o.lastName}" (${o.email})?\n\nThis will mark their account as deleted and revoke all active login sessions.`
    )
    if (!ok) return

    setDeletingId(o._id)
    setErrorNotice(null)
    setNotice(null)
    try {
      try {
        await api(`/admin/owners/${o._id}`, 'DELETE')
      } catch {
        await api(`/admin/users/${o._id}`, 'DELETE')
      }
      setNotice(`Owner "${o.firstName} ${o.lastName}" was successfully deleted.`)
      reload()
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not delete owner')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">School Owner Records</h1>
        <DataActionsBar rows={data?.data || []} filename="gurukul_owners" title="School Owner Records" onRefresh={reload} sqlScope="users" />
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}
      {errorNotice && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
          {errorNotice}
        </div>
      )}

      <Card>
        <input
          className={`${input} mb-3 max-w-xs`}
          placeholder="Search name or email"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />
        <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
          <Table head={['Owner', 'Email', 'Schools', 'Live', 'Status', 'Actions']}>
            {data?.data.map((o) => (
              <tr key={o._id}>
                <td className="px-3 py-2 font-medium">
                  {o.firstName} {o.lastName}
                </td>
                <td className="px-3 py-2">{o.email}</td>
                <td className="px-3 py-2">{o.schools}</td>
                <td className="px-3 py-2">{o.live}</td>
                <td className="px-3 py-2">
                  <Badge value={o.status} />
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <Link className={btn} href={`/super-admin/owners/${o._id}`}>
                      Full record
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === o._id}
                      onClick={() => handleDeleteOwner(o)}
                      className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition shadow-2xs"
                    >
                      {deletingId === o._id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
          <div className="mt-3 flex justify-between text-sm text-slate-600">
            <span>{data?.meta?.total ?? 0} owners</span>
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
    </div>
  )
}
