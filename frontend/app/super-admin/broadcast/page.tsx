'use client'

import { useState } from 'react'
import { btnPrimary, Card, PageHeader } from '@/components/admin/ui'

interface BroadcastItem {
  id: string
  title: string
  audience: string
  date: string
  message: string
}

export default function SuperAdminBroadcastPage() {
  const [history, setHistory] = useState<BroadcastItem[]>([
    {
      id: 'bc-1',
      title: 'Platform Maintenance Notice: 15 Nov 2026',
      audience: 'All Registered Owners',
      date: '10 Nov 2026',
      message: 'Scheduled infrastructure upgrade between 2:00 AM and 4:00 AM IST. School public pages will remain fully accessible via edge CDN cache.',
    },
  ])
  const [form, setForm] = useState({
    title: '',
    target: 'All School Owners',
    message: '',
  })
  const [msg, setMsg] = useState<string | null>(null)

  function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const newItem: BroadcastItem = {
      id: `bc-${Date.now()}`,
      title: form.title,
      audience: form.target,
      date: 'Today',
      message: form.message,
    }
    setHistory([newItem, ...history])
    setMsg('Broadcast dispatched! Message will appear in the notification bell for all targeted owners.')
    setForm({ title: '', target: 'All School Owners', message: '' })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Broadcast Messages to Owners"
        subtitle="Send platform alerts, maintenance updates, or policy notifications directly to school owners' notification bells."
      />

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Compose Broadcast">
          <form onSubmit={handleSend} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Audience</label>
              <select
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
              >
                <option value="All School Owners">All School Owners</option>
                <option value="Pending Verification Owners">Pending Verification Owners</option>
                <option value="Premium & Enterprise Owners">Premium & Enterprise Owners Only</option>
                <option value="Maharashtra State Owners">Maharashtra State Owners</option>
                <option value="Delhi NCR State Owners">Delhi NCR State Owners</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Notice Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Important: Update to Class-wise Fee Approval Rules"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Notification Message</label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Detailed announcement content..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
              />
            </div>

            <div className="pt-2">
              <button type="submit" className={btnPrimary}>
                📢 Dispatch Broadcast Notice
              </button>
            </div>
          </form>
        </Card>

        <Card title="Broadcast History">
          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto no-scrollbar">
            {history.map((h) => (
              <div key={h.id} className="py-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-navy">{h.title}</h4>
                  <span className="text-[11px] text-slate-400">{h.date}</span>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  Target: {h.audience}
                </span>
                <p className="text-slate-600 leading-relaxed pt-1">{h.message}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
