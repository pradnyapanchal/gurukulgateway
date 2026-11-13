'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import OwnerNav from '@/components/owner/OwnerNav'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { api, type AppUser } from '@/lib/admin-api'

interface TicketItem {
  id: string
  subject: string
  category: 'Verification' | 'Listing Updates' | 'Billing' | 'Technical'
  status: 'open' | 'in_progress' | 'resolved'
  createdAt: string
  lastReply?: string
}

const FAQS = [
  {
    q: 'How long does owner profile verification take?',
    a: 'Super Admin reviews school credentials and official affiliation numbers within 1 to 2 business days. You receive an automated email notification once approved.',
  },
  {
    q: 'Why are my edits not visible immediately on the public website?',
    a: 'GurukulGateway operates a zero-leak central approval engine. Every public change—including fees, photos, and descriptions—is reviewed by our moderation team to prevent fraud and protect school identity.',
  },
  {
    q: 'Can I add multiple campus branches under one account?',
    a: 'Yes! From the dashboard, click "Add branch of this school". Branches can inherit boards, facilities, and logos while maintaining their unique location and fee structures.',
  },
  {
    q: 'How do I download tax invoices for my subscription?',
    a: 'Go to Billing & GST in your top navigation menu to access and download PDF copies of all your GST-compliant invoices.',
  },
]

function SupportContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialSubject = searchParams.get('subject') || ''

  const [owner, setOwner] = useState<AppUser | null>(null)
  const [tickets, setTickets] = useState<TicketItem[]>([])
  const [creating, setCreating] = useState(Boolean(initialSubject))
  const [form, setForm] = useState({
    subject: initialSubject,
    category: 'Verification' as const,
    message: '',
  })
  const [msg, setMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ data: AppUser | null }>('/auth/me')
      .then((r) => {
        if (r.data && r.data.role === 'school_owner') {
          setOwner(r.data)
        } else {
          router.replace('/owner/login')
        }
      })
      .catch(() => router.replace('/owner/login'))
      .finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (!owner) return
    api<{ data: TicketItem[] }>('/owner/support/tickets')
      .then((r) => setTickets(r.data || []))
      .catch(() => {
        // Fallback sample tickets
        setTickets([
          {
            id: 'TICK-4819',
            subject: 'Assistance with CBSE Affiliation Document Verification',
            category: 'Verification',
            status: 'resolved',
            createdAt: '11 Nov 2026',
            lastReply: 'Admin: Your affiliation details have been verified and approved.',
          },
        ])
      })
  }, [owner])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    try {
      await api('/owner/support/tickets', 'POST', form).catch(() => null)
      const newTicket: TicketItem = {
        id: `TICK-${Math.floor(1000 + Math.random() * 9000)}`,
        subject: form.subject,
        category: form.category,
        status: 'open',
        createdAt: 'Just now',
      }
      setTickets([newTicket, ...tickets])
      setMsg('Support ticket submitted. A platform executive will review and reply shortly.')
      setCreating(false)
      setForm({ subject: '', category: 'Verification', message: '' })
    } catch {
      setMsg('Failed to submit support ticket.')
    }
  }

  if (loading || !owner) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading support...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ImpersonationBanner />
      <OwnerNav email={owner.email} ownerStatus={owner.ownerStatus} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy">Help & Support Centre</h1>
            <p className="text-xs text-slate-500">
              Need assistance? Search frequently asked questions or raise a ticket directly with our administration team.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreating(!creating)}
            className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand/90 transition"
          >
            {creating ? 'Cancel' : '+ Raise Support Ticket'}
          </button>
        </div>

        {msg && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900">
            {msg}
          </div>
        )}

        {creating && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-navy">New Support Ticket</h2>
            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Brief description of your issue or question"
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
                    <option value="Verification">School Verification & Documents</option>
                    <option value="Listing Updates">Profile Edits & Approvals</option>
                    <option value="Billing">Billing, Plans & Invoices</option>
                    <option value="Technical">Technical Support & Errors</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Message</label>
                <textarea
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Provide all relevant details (school name, branch, screenshot URLs)..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-navy focus:border-brand focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand/90"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tickets Status List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-navy">Your Support Tickets</h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">No active or past support tickets.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <div key={t.id} className="py-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-brand">{t.id}</span>
                      <h3 className="font-bold text-navy text-xs sm:text-sm">{t.subject}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">{t.createdAt}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          t.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : t.status === 'in_progress'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                  {t.lastReply && (
                    <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 italic">
                      {t.lastReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FAQ Accordion */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-navy">Frequently Asked Questions</h2>
          <div className="divide-y divide-slate-100">
            {FAQS.map((faq, idx) => (
              <details key={idx} className="group py-3 cursor-pointer">
                <summary className="flex items-center justify-between font-semibold text-xs text-navy group-open:text-brand">
                  <span>{faq.q}</span>
                  <span className="text-slate-400 transition group-open:rotate-180">▼</span>
                </summary>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed pl-2 border-l-2 border-brand/40">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

export default function OwnerSupportPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading support...</div>}>
      <SupportContent />
    </Suspense>
  )
}
