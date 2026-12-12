'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface CareerOpening {
  id: string
  title: string
  dept: string
  loc: string
  type: string
  desc: string
  active?: boolean
}

const RAW_API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? 'https://gurukul-backend-tgj8.onrender.com/api'
    : process.env.NODE_ENV === 'production'
      ? 'https://gurukul-backend-tgj8.onrender.com/api'
      : 'http://localhost:8000/api')
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const API_URL = RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`

const DEFAULT_OPENINGS: CareerOpening[] = [
  {
    id: 'career-1',
    title: 'Senior School Admissions Counselor',
    dept: 'Advisory & Counselling',
    loc: 'Pune / Bangalore / Remote',
    type: 'Full-time',
    desc: 'Conduct 1-on-1 parent guidance calls, evaluate curriculum compatibility, explain boarding logistics, and facilitate verified campus visits.',
  },
  {
    id: 'career-2',
    title: 'Institutional Data & Verification Analyst',
    dept: 'Quality & Accreditation',
    loc: 'Pune HQ',
    type: 'Full-time',
    desc: 'Audit school affiliation certificates, inspect campus photography and fee disclosures, and maintain verified institutional benchmarks.',
  },
  {
    id: 'career-3',
    title: 'Full-Stack Software Engineer (Next.js & Django)',
    dept: 'Engineering',
    loc: 'Pune / Remote',
    type: 'Full-time',
    desc: 'Build high-performance, mobile-first search experiences, lead management workflows, and real-time school directory systems.',
  },
  {
    id: 'career-4',
    title: 'Education Desk Content Specialist',
    dept: 'Editorial',
    loc: 'Remote',
    type: 'Full-time',
    desc: 'Author in-depth guides on board curricula, hostel life, admission timelines, and parenting strategies across Indian education.',
  },
]

export default function CareersPage() {
  const [openings, setOpenings] = useState<CareerOpening[]>(DEFAULT_OPENINGS)
  const [recipientEmail, setRecipientEmail] = useState('support@gurukulgateway.com')
  const [applyRole, setApplyRole] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    experience: '',
    portfolioUrl: '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    fetch(`${API_URL}/site/careers`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (!body?.data) return
        if (Array.isArray(body.data.openings)) {
          setOpenings(body.data.openings)
        }
        if (typeof body.data.recipientEmail === 'string' && body.data.recipientEmail.trim()) {
          setRecipientEmail(body.data.recipientEmail.trim())
        }
      })
      .catch(() => {})
  }, [])

  const submitApplication = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) {
      setStatusMsg({ type: 'err', text: 'Please enter your full name and email address.' })
      return
    }
    setSubmitting(true)
    setStatusMsg(null)
    try {
      const res = await fetch(`${API_URL}/careers/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'gurukul' },
        body: JSON.stringify({
          ...form,
          role: applyRole || 'General Application',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.message || 'Could not submit application.')
      setStatusMsg({
        type: 'ok',
        text: `Application sent to ${recipientEmail}! Our hiring team will get back to you soon.`,
      })
      setForm({ name: '', email: '', phone: '', experience: '', portfolioUrl: '', message: '' })
      setTimeout(() => {
        setApplyRole(null)
        setStatusMsg(null)
      }, 2200)
    } catch (err: unknown) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Something went wrong. Please email us directly.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] py-10 md:py-14">
      <div className="container-x max-w-4xl">
        <div className="mb-6 flex items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <Link href="/home" className="font-semibold text-brand hover:underline">
              ← Home
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-800">Careers</span>
          </div>
          <a
            href={`mailto:${recipientEmail}?subject=Career%20Inquiry%20-%20GurukulGateway`}
            className="text-xs font-bold text-[#2563eb] hover:underline"
          >
            {recipientEmail}
          </a>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
                Work With Us
              </span>
              <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
                Build the Future of School Admissions
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                We are empowering millions of Indian parents to make confident, unbiased educational decisions for their children.
              </p>
            </div>
          </div>

          {openings.length > 0 && (
            <div className="mt-8 space-y-4">
              {openings.map((job) => (
                <div
                  key={job.id || job.title}
                  className="rounded-2xl border border-slate-200/80 p-5 sm:p-6 bg-slate-50/40 transition hover:border-slate-300 hover:bg-white"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#0e1f4d]">{job.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {job.dept} • {job.loc}
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-brand w-fit">
                      {job.type}
                    </span>
                  </div>
                  <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">{job.desc}</p>
                  <div className="mt-4 pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-400">Competitive package + Health benefits</span>
                    <div className="flex items-center gap-3">
                      <a
                        href={`mailto:${recipientEmail}?subject=${encodeURIComponent(`Job Application: ${job.title}`)}`}
                        className="text-xs font-semibold text-slate-600 hover:text-[#0e1f4d] hover:underline"
                      >
                        Email {recipientEmail}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setApplyRole(job.title)
                          setStatusMsg(null)
                        }}
                        className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8] transition cursor-pointer"
                      >
                        Apply Now →
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* General Resume / Direct Email Card */}
          <div className="mt-8 rounded-2xl bg-[#0e1f4d] p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h4 className="text-base font-bold">Don&apos;t see your profile listed?</h4>
              <p className="text-xs text-slate-300 mt-1">
                Send your resume directly to <span className="font-semibold text-white">{recipientEmail}</span> or submit a general application.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setApplyRole('General Application')
                  setStatusMsg(null)
                }}
                className="rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition cursor-pointer"
              >
                Submit Application
              </button>
              <a
                href={`mailto:${recipientEmail}?subject=General%20Career%20Application`}
                className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition text-center"
              >
                Email Resume
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Application Modal */}
      {applyRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onClick={() => setApplyRole(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563eb]">Apply for Role</p>
                <h2 className="text-lg font-extrabold text-[#0e1f4d]">{applyRole}</h2>
              </div>
              <button
                type="button"
                onClick={() => setApplyRole(null)}
                className="rounded-lg px-2 py-1 text-sm font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={submitApplication} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Years of Experience</label>
                  <input
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    placeholder="e.g. 3 years"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Resume / LinkedIn / Portfolio Link</label>
                <input
                  value={form.portfolioUrl}
                  onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                  placeholder="https://drive.google.com/... or linkedin.com/in/..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cover Note</label>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Briefly tell us why you'd be a great fit..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>

              {statusMsg && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                    statusMsg.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {statusMsg.text}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyRole(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
