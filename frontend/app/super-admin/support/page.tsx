'use client'

import { useState } from 'react'
import { Badge, btn, btnPrimary, Card, PageHeader } from '@/components/admin/ui'

interface AdminTicket {
  id: string
  ownerName: string
  ownerEmail: string
  schoolName: string
  subject: string
  category: string
  status: 'open' | 'in_progress' | 'resolved'
  date: string
  message: string
  replies: { author: string; text: string; date: string }[]
}

const INITIAL_TICKETS: AdminTicket[] = [
  {
    id: 'TICK-4819',
    ownerName: 'Sanjana Prajapati',
    ownerEmail: 'sanjanaprajapati396@gmail.com',
    schoolName: 'Dhruv Global School',
    subject: 'Assistance with CBSE Affiliation Document Verification',
    category: 'Verification',
    status: 'in_progress',
    date: '12 Nov 2026',
    message: 'We have updated our official CBSE affiliation number and contact details. Please advise if further documents are required.',
    replies: [
      { author: 'Super Admin', text: 'Credentials received and forwarded to review queue.', date: '12 Nov 2026' },
    ],
  },
  {
    id: 'TICK-3120',
    ownerName: 'Rohan Mehta',
    ownerEmail: 'rohan@example.com',
    schoolName: 'St. Xavier School',
    subject: 'Request to increase photo gallery limit',
    category: 'Listing Updates',
    status: 'open',
    date: '11 Nov 2026',
    message: 'We would like to add 15 more photos of our new science laboratory and sports complex.',
    replies: [],
  },
]

export default function SuperAdminSupportPage() {
  const [tickets, setTickets] = useState<AdminTicket[]>(INITIAL_TICKETS)
  const [selectedId, setSelectedId] = useState<string>(INITIAL_TICKETS[0]?.id || '')
  const [replyText, setReplyText] = useState('')
  const [filter, setFilter] = useState('')

  const activeTicket = tickets.find((t) => t.id === selectedId) || tickets[0]

  function sendReply() {
    if (!replyText.trim() || !activeTicket) return
    const newReply = {
      author: 'Super Admin',
      text: replyText.trim(),
      date: new Date().toLocaleDateString('en-IN'),
    }
    setTickets((prev) =>
      prev.map((t) =>
        t.id === activeTicket.id
          ? { ...t, status: 'resolved', replies: [...t.replies, newReply] }
          : t
      )
    )
    setReplyText('')
  }

  function updateStatus(status: AdminTicket['status']) {
    if (!activeTicket) return
    setTickets((prev) =>
      prev.map((t) => (t.id === activeTicket.id ? { ...t, status } : t))
    )
  }

  const shown = tickets.filter((t) => !filter || t.status === filter)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Support Centre & Tickets"
        subtitle="Manage and resolve support tickets raised by school owners and institutional representatives."
        actions={
          <select
            className="rounded-xl border border-(--ad-line-strong) bg-white px-3 py-1.5 text-xs text-navy"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Ticket List */}
        <Card title={`Tickets (${shown.length})`}>
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto no-scrollbar">
            {shown.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left p-3.5 rounded-xl transition ${
                  activeTicket?.id === t.id ? 'bg-blue-50/80 border border-blue-200' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-mono font-bold text-brand">{t.id}</span>
                  <Badge value={t.status} />
                </div>
                <h3 className="font-semibold text-xs text-navy line-clamp-1">{t.subject}</h3>
                <p className="text-[11px] text-slate-500 mt-1 truncate">
                  {t.schoolName} · {t.ownerName}
                </p>
              </button>
            ))}
          </div>
        </Card>

        {/* Ticket Detail & Chat */}
        {activeTicket ? (
          <div className="lg:col-span-2 space-y-4">
            <Card
              title={activeTicket.subject}
              action={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateStatus('in_progress')}
                    className={`${btn} text-xs`}
                  >
                    Mark In Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus('resolved')}
                    className={`${btnPrimary} text-xs`}
                  >
                    Mark Resolved
                  </button>
                </div>
              }
            >
              <div className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-bold text-navy">{activeTicket.schoolName}</span>
                    <span className="text-slate-500"> ({activeTicket.ownerEmail})</span>
                  </div>
                  <span className="text-slate-400">{activeTicket.date}</span>
                </div>

                <div className="rounded-xl bg-slate-50 p-4 text-slate-700 leading-relaxed">
                  {activeTicket.message}
                </div>

                {activeTicket.replies.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <span className="font-bold text-navy">Conversation History:</span>
                    {activeTicket.replies.map((r, i) => (
                      <div key={i} className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-navy">
                          <span>{r.author}</span>
                          <span className="text-slate-400 font-normal">{r.date}</span>
                        </div>
                        <p className="text-slate-600">{r.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Form */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <span className="font-bold text-navy">Reply to School Owner:</span>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type official support reply..."
                    className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:border-brand focus:outline-hidden"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!replyText.trim()}
                      onClick={sendReply}
                      className={btnPrimary}
                    >
                      Send Reply & Notify Owner
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
            Select a ticket to view conversation details.
          </div>
        )}
      </div>
    </div>
  )
}
