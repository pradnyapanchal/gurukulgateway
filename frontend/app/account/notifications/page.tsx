'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'

interface Notif {
  id: string
  title: string
  body: string
  link?: string
  readAt?: string | null
  createdAt: string
}

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState<Notif[]>([])
  const [loading, setLoading] = useState(true)

  const loadNotifs = () => {
    setLoading(true)
    api<{ data: Notif[] }>('/notifications')
      .then((res) => {
        let list: Notif[] = res.data || []
        try {
          const urgentAlerts = JSON.parse(localStorage.getItem('gurukul_student_panel_alerts') || '[]')
          if (Array.isArray(urgentAlerts) && urgentAlerts.length > 0) {
            const mapped: Notif[] = urgentAlerts.map((a: any) => ({
              id: a.id,
              title: a.title,
              body: a.body,
              link: a.link,
              createdAt: a.createdAt || new Date().toISOString(),
              readAt: a.readAt || null,
            }))
            const existingIds = new Set(list.map((n) => n.id))
            const newOnes = mapped.filter((m) => !existingIds.has(m.id))
            list = [...newOnes, ...list]
          }
        } catch {}
        setNotifs(list)
      })
      .catch((err) => {
        console.error(err)
        try {
          const urgentAlerts = JSON.parse(localStorage.getItem('gurukul_student_panel_alerts') || '[]')
          if (Array.isArray(urgentAlerts)) {
            setNotifs(
              urgentAlerts.map((a: any) => ({
                id: a.id,
                title: a.title,
                body: a.body,
                link: a.link,
                createdAt: a.createdAt || new Date().toISOString(),
                readAt: a.readAt || null,
              }))
            )
          }
        } catch {}
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadNotifs()
  }, [])

  const markAllRead = async () => {
    await api('/notifications/read-all', 'POST').catch(() => null)
    loadNotifs()
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Notifications & Alerts</h1>
          <p className="text-xs text-slate-500 mt-1">
            Status updates, enquiry replies, admission decisions, and test schedule reminders.
          </p>
        </div>
        {notifs.some((n) => !n.readAt) && (
          <button
            onClick={markAllRead}
            className="text-xs font-bold text-blue-600 hover:underline"
          >
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : notifs.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">🔔</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No notifications</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            You're all caught up! Updates regarding your enquiries, applications, and offers will arrive here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifs.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border transition ${
                n.readAt ? 'bg-white border-slate-200' : 'bg-blue-50/50 border-blue-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">{n.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.body}</p>
                  {n.link && (
                    <Link href={n.link} className="mt-2 inline-block text-xs font-bold text-blue-600 hover:underline">
                      View Details →
                    </Link>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
