'use client'

import { useCallback, useEffect, useState } from 'react'

interface TicketRow {
  id: string
  subject: string
  category?: string
  message: string
  status: string
  createdAt?: string
  replies?: Array<{ id: string; author: string; message: string; createdAt?: string }>
}

export default function SupportPage() {
  const [ticketSubject, setTicketSubject] = useState('')
  const [ticketMessage, setTicketMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [tickets, setTickets] = useState<TicketRow[]>([])
  const [loadingTickets, setLoadingTickets] = useState(true)

  const loadTickets = useCallback(async () => {
    setLoadingTickets(true)
    try {
      const res = await fetch('/api/parent/support/tickets', { credentials: 'include' })
      if (res.ok) {
        const body = await res.json().catch(() => null)
        if (Array.isArray(body?.data)) setTickets(body.data)
      }
    } catch {}
    setLoadingTickets(false)
  }, [])

  useEffect(() => {
    void loadTickets()
  }, [loadTickets])

  const faqs = [
    {
      q: 'How does "Apply once, send to many" work?',
      a: 'Add up to 5 schools to your Application Basket. Once you fill the common admission form, we automatically create independent applications for each school. No school knows which other schools you have applied to.',
    },
    {
      q: 'Is admissions counselling free?',
      a: 'Yes, admissions counselling on GurukulGateway is 100% free at launch. Our advisors help you narrow down schools matching your budget, location, and syllabus preferences.',
    },
    {
      q: 'What happens when a school makes an offer?',
      a: 'When an offer is made, you will receive an email and an in-app alert. You can view fees, accept the offer, ask for 3 days more time, or decline the offer from the "My Offers" board.',
    },
    {
      q: 'Are mobile numbers verified?',
      a: 'Only your email address is verified via 6-digit OTP. Your mobile number is stored for schools to call you directly regarding admissions, but is never verified via SMS.',
    },
  ]

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticketSubject.trim() || !ticketMessage.trim() || submitting) return
    setSubmitting(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/parent/support/tickets', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'gurukul' },
        body: JSON.stringify({
          subject: ticketSubject.trim(),
          message: ticketMessage.trim(),
          category: 'Parent Support',
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.message || 'Unable to submit support ticket.')
      }
      setSubmitted(true)
      setTicketSubject('')
      setTicketMessage('')
      void loadTickets()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit support ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">Help & Support Desk</h1>
        <p className="text-xs text-slate-500 mt-1">
          Find answers to common questions or connect with our support team regarding your applications.
        </p>
      </div>

      {/* FAQ Accordion */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="font-bold text-xs text-slate-900">{faq.q}</p>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Raise a Support Ticket */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
          Submit a Support Request
        </h2>

        {submitted ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs text-center font-bold">
            ✓ Ticket submitted! Our support team will reply to your registered email address within 24 hours.
          </div>
        ) : (
          <form onSubmit={handleSubmitTicket} className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {errorMsg}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="e.g. Issue with application batch BATCH-2026-..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Message / Issue Details *</label>
              <textarea
                rows={4}
                required
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Describe your issue or question in detail..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Ticket →'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Submitted Tickets & Replies */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h2 className="text-sm font-bold text-slate-900">My Support Tickets &amp; Replies</h2>
          {submitted && (
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              + Raise another ticket
            </button>
          )}
        </div>
        {loadingTickets ? (
          <p className="text-xs text-slate-400 py-3">Loading your support history...</p>
        ) : tickets.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">No support tickets raised yet.</p>
        ) : (
          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    <span className="text-blue-700 mr-1.5">{t.id}</span>
                    {t.subject}
                  </p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${t.status === 'closed' || t.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{t.message}</p>
                {Array.isArray(t.replies) && t.replies.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-2">
                    {t.replies.map((r) => (
                      <div key={r.id} className="rounded-xl bg-blue-50/70 px-3 py-2 text-xs text-slate-800">
                        <span className="font-bold text-blue-800">{r.author}: </span>
                        <span>{r.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
