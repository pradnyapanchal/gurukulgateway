'use client'

import { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

export default function NotificationHistoryPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (unreadOnly) params.set('unread', 'true')
      const r = await api<{ data: any[] }>(`/super-admin/notifications-all?${params.toString()}`)
      setRows(r.data || [])
    } finally {
      setLoading(false)
    }
  }, [q, unreadOnly])

  useEffect(() => {
    void load()
  }, [load])

  const markAllRead = async () => {
    await api('/super-admin/notifications-all', 'POST', { action: 'mark_all_read' })
    setMsg('All notifications marked read.')
    await load()
  }

  const clearRead = async () => {
    await api('/super-admin/notifications-all', 'POST', { action: 'clear_read' })
    setMsg('Read notifications cleared.')
    await load()
  }

  const sendTestBell = async () => {
    await api('/notifications/test-bell', 'POST')
    setMsg('Live test bell notification triggered!')
    await load()
  }

  const deleteOne = async (id: string) => {
    await api(`/super-admin/notifications-all/${id}`, 'DELETE')
    await load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Notification History</h1>
          <p className="text-xs text-slate-500">All real-time bell notifications sent across Super Admin, School Owners, and Parent/Student accounts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void sendTestBell()} className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
            🔔 Test Live Bell
          </button>
          <button type="button" onClick={() => void markAllRead()} className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
            Mark All Read
          </button>
          <DataActionsBar rows={rows} filename="gurukul_notifications" title="Notification History" onRefresh={() => void load()} onDeleteAll={() => void clearRead()} deleteAllLabel="Clear Read" />
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}

      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, body, user email..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs w-64" />
        <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
          Unread only
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">Notification</th>
              <th className="px-4 py-3">Recipient</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Loading notifications...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No notifications found.</td></tr>
            ) : rows.map((n) => (
              <tr key={n.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{n.title}</div>
                  <div className="text-[11px] text-slate-600">{n.body}</div>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  <div>{n.userEmail || n.userId}</div>
                  <div className="text-[10px] uppercase text-slate-400">{n.userRole}</div>
                </td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">{n.type}</span></td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${n.readAt ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-800'}`}>
                    {n.readAt ? 'Read' : 'Unread'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => void deleteOne(n.id)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
