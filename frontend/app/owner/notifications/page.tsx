'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/admin-api'

interface OwnerNote {
  _id: string
  type: string
  title: string
  body: string
  link?: string
  readAt?: string | null
  createdAt: string
}

export default function OwnerNotificationsPage() {
  const router = useRouter()
  const [notes, setNotes] = useState<OwnerNote[]>([])
  const [unread, setUnread] = useState(0)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api<{ data: OwnerNote[]; unread: number }>(`/notifications?_t=${Date.now()}`)
      const list = Array.isArray(res.data) ? res.data : []
      setNotes(list)
      setUnread(res.unread ?? list.filter((n) => !n.readAt).length)
    } catch {
      /* keep current state */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void load()
    }, 5000)
    const onRefresh = () => void load()
    window.addEventListener('gg:history-updated', onRefresh)
    window.addEventListener('focus', onRefresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('gg:history-updated', onRefresh)
      window.removeEventListener('focus', onRefresh)
    }
  }, [load])

  const markAllRead = async () => {
    setBusy(true)
    try {
      await api('/notifications/read-all', 'POST')
      await load()
    } finally {
      setBusy(false)
    }
  }

  const sendTestAlert = async () => {
    setBusy(true)
    try {
      await api('/notifications/test-bell', 'POST')
      await load()
    } finally {
      setBusy(false)
    }
  }

  const openNote = async (n: OwnerNote) => {
    if (!n.readAt) {
      await api(`/notifications/${n._id}/read`, 'POST').catch(() => null)
      await load()
    }
    if (n.link) router.push(n.link)
  }

  const visible = filter === 'unread' ? notes.filter((n) => !n.readAt) : notes

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Owner Notifications</h1>
          <p className="text-xs text-slate-500 mt-1">
            Live alerts for new parent enquiries, admission applications, parent reviews, and approval updates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={sendTestAlert}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50"
          >
            Test Alert
          </button>
          <button
            type="button"
            disabled={busy || unread === 0}
            onClick={markAllRead}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
          >
            Mark All Read ({unread})
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
            filter === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          All ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
            filter === 'unread' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Unread ({unread})
        </button>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <p className="text-sm font-bold text-slate-800">
            {filter === 'unread' ? 'All caught up! No unread alerts.' : 'No notifications yet.'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            New parent enquiries, applications, reviews, and approval decisions will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => openNote(n)}
              className={`w-full text-left rounded-2xl border p-4 transition flex items-start justify-between gap-4 ${
                n.readAt
                  ? 'bg-white border-slate-200 hover:border-slate-300'
                  : 'bg-blue-50/60 border-blue-200 hover:border-blue-300 shadow-xs'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {!n.readAt && <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />}
                  <h3 className="text-sm font-bold text-slate-900 truncate">{n.title}</h3>
                </div>
                {n.body && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.body}</p>}
              </div>
              <span className="text-[11px] font-medium text-slate-400 shrink-0">
                {new Date(n.createdAt).toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
