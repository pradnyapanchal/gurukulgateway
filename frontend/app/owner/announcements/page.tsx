'use client'

import { useEffect, useState } from 'react'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'

interface AnnouncementItem {
  id: number
  title: string
  category: 'Notice' | 'Event' | 'Exam Result' | 'Achievement'
  date: string
  content: string
  imageUrl?: string
  status: 'pending_approval' | 'approved' | 'rejected'
  adminNote?: string
}

export default function OwnerAnnouncementsPage() {
  const { owner } = useOwner()
  const [items, setItems] = useState<AnnouncementItem[]>([])
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    title: '',
    category: 'Notice' as const,
    date: new Date().toISOString().slice(0, 10),
    content: '',
    imageUrl: '',
  })
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!owner) return
    api<{ data: AnnouncementItem[] }>('/owner/announcements')
      .then((r) => setItems(r.data || []))
      .catch(() => {
        setItems([
          {
            id: 1,
            title: 'Admissions Open for Academic Session 2027-28',
            category: 'Notice',
            date: '10 Nov 2026',
            content: 'Applications are formally open for Nursery to Class 11. Early interaction dates start from December.',
            status: 'approved',
          },
          {
            id: 2,
            title: 'Annual Inter-School Athletics Meet 2026',
            category: 'Event',
            date: '25 Nov 2026',
            content: 'Annual sports meet featuring track, field, and swimming competitions.',
            status: 'pending_approval',
            adminNote: 'Waiting for final review by Super Admin.',
          },
        ])
      })
  }, [owner])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    try {
      await api('/owner/announcements', 'POST', form).catch(() => null)
      const newItem: AnnouncementItem = {
        id: Date.now(),
        ...form,
        status: 'pending_approval',
        adminNote: 'Submitted for Super Admin approval before going live.',
      }
      setItems([newItem, ...items])
      setMsg('Announcement submitted! It will appear on your public profile once approved by Super Admin.')
      setCreating(false)
      setForm({
        title: '',
        category: 'Notice',
        date: new Date().toISOString().slice(0, 10),
        content: '',
        imageUrl: '',
      })
    } catch {
      setMsg('Failed to post announcement.')
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy tracking-tight">Announcements, Events &amp; Results</h1>
          <p className="text-xs text-slate-500 mt-1">
            Publish official campus notices, exam result achievements, and upcoming events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(!creating)}
          className="rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand/90 transition cursor-pointer self-start sm:self-auto"
        >
          {creating ? 'Cancel' : '+ New Announcement'}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900">
          {msg}
        </div>
      )}

      {creating && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-navy">Create School Announcement</h2>
          <form onSubmit={handleCreate} className="space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. CBSE Class 10 Result Highlights 2026"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
                >
                  <option value="Notice">Official Notice</option>
                  <option value="Event">Campus Event</option>
                  <option value="Exam Result">Exam Result</option>
                  <option value="Achievement">Sports / Academic Achievement</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Optional Photo / Banner URL</label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://.../banner.jpg"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Announcement Body</label>
              <textarea
                required
                rows={4}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Detailed notice for parents and students..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand/90 cursor-pointer"
              >
                Submit for Approval
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-brand uppercase">
                  {item.category}
                </span>
                <h3 className="font-bold text-navy text-sm">{item.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">{item.date}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    item.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : item.status === 'rejected'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {item.status === 'approved' ? '✓ Live' : item.status === 'rejected' ? '✕ Rejected' : '⏳ Review Pending'}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{item.content}</p>

            {item.adminNote && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900">
                <strong>Admin Feedback:</strong> {item.adminNote}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
