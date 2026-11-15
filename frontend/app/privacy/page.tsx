'use client'

import { useState } from 'react'
import Link from 'next/link'

const SECTIONS = [
  {
    id: 'collection',
    num: '01',
    title: 'Information We Collect',
    desc: 'When you register an institution or parent user account, we collect necessary operational details including full name, official email address, mobile phone number, institutional role/designation, institution or trust name, affiliation references (such as CBSE/ICSE or UDISE registration numbers), and campus physical details.',
    highlights: ['Authorized administrative credentials', 'UDISE / State affiliation references', 'Verified parent enquiry details'],
  },
  {
    id: 'verification',
    num: '02',
    title: 'Institutional Verification & Document Safety',
    desc: 'Certificates and government affiliation documents submitted during school verification are held under strict zero-trust encryption. They are accessed exclusively by verified compliance auditors to confirm institutional validity and are never exposed publicly or monetized to third parties.',
    highlights: ['End-to-end encrypted file storage', 'Zero third-party monetization', 'Audit-only internal access'],
  },
  {
    id: 'media',
    num: '03',
    title: 'Campus Photography & Media Sanitization',
    desc: 'Uploaded campus photos undergo automated pipeline sanitization to strip EXIF, camera serials, and GPS geolocation coordinates. Cryptographic SHA-256 hashes are retained solely to prevent duplicate spam submissions and uphold authentic community media quality.',
    highlights: ['Automatic EXIF & GPS coordinate removal', 'High-fidelity WebP optimization', 'Spam & duplicate prevention'],
  },
  {
    id: 'auth',
    num: '04',
    title: 'Account & Contact Security',
    desc: 'Authentication and password resets utilize single-use, time-limited OTP tokens. Direct administrative contact coordinates are utilized solely for account lifecycle events, institutional enquiries, security notifications, and billing invoices.',
    highlights: ['Time-limited OTP verification', 'No unsolicited telemarketing', 'Encrypted session tokens'],
  },
  {
    id: 'leads',
    num: '05',
    title: 'Parent Enquiries & Communication Protocol',
    desc: 'When a parent or guardian requests counselling or submits an enquiry on a school profile, relevant lead parameters (student name, target grade, boarding preferences, and contact details) are transmitted securely to authorized counsellors and verified school dashboard owners.',
    highlights: ['Transparent lead audit trail', 'Strict role-based dashboard permissions', 'Masked contact options for free plans'],
  },
  {
    id: 'retention',
    num: '06',
    title: 'Data Retention, Export & Deletion Rights',
    desc: 'You maintain permanent sovereignty over your personal data. You may inspect, export, correct, or request permanent deletion of your account and institutional records at any time by contacting our dedicated data privacy desk.',
    highlights: ['Full GDPR / DPDP compliance', '30-day deletion fulfillment', 'Data export on request'],
  },
]

export default function PrivacyPolicyPage() {
  const [activeSection, setActiveSection] = useState<string>('collection')
  const [search, setSearch] = useState('')

  const filtered = SECTIONS.filter(
    (s) =>
      !search ||
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.desc.toLowerCase().includes(search.toLowerCase()) ||
      s.highlights.some((h) => h.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24 w-full">
      {/* Hero Header - Deep Sapphire with Ambient Lighting */}
      <section className="relative overflow-hidden bg-linear-to-b from-[#0b1f4d] via-[#102a6b] to-[#0a183d] py-18 text-white md:py-24 w-full">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Institutional Privacy, DPDP Act &amp; Trust Standard
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl text-white">
            Privacy Policy
          </h1>
          <p className="mt-3 max-w-3xl text-base sm:text-lg text-slate-200 leading-relaxed">
            GurukulGateway is committed to transparent, enterprise-grade data protection for students, parents, and school administrators across India.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-300 border-t border-white/10 pt-4">
            <span>Effective: November 2026</span>
            <span>•</span>
            <span>Version 2.4</span>
            <span>•</span>
            <span>Applicable across All Indian Jurisdictions</span>
          </div>
        </div>
      </section>

      {/* Main Content Layout - Full Width Without Side Traps */}
      <main className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mt-10">
        <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
          {/* Sticky Table of Contents & Quick Search */}
          <aside className="space-y-4">
            <div className="sticky top-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Search Clauses</p>
              <div className="mt-2.5">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter privacy terms..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#3441d6] focus:outline-none"
                />
              </div>

              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">Table of Contents</p>
              <nav className="mt-2.5 space-y-1">
                {SECTIONS.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    onClick={() => setActiveSection(s.id)}
                    className={`block rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      activeSection === s.id
                        ? 'bg-blue-50 text-[#3441d6] font-bold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-[#3441d6]'
                    }`}
                  >
                    <span className="font-semibold text-slate-400 mr-1.5">{s.num}</span> {s.title}
                  </a>
                ))}
              </nav>

              <div className="mt-6 border-t border-slate-100 pt-4 space-y-2">
                <Link
                  href="/terms"
                  className="block text-xs font-semibold text-[#3441d6] hover:underline"
                >
                  View Terms of Service →
                </Link>
                <Link
                  href="/refund"
                  className="block text-xs font-semibold text-[#3441d6] hover:underline"
                >
                  View Refund &amp; Cancellation Policy →
                </Link>
              </div>
            </div>
          </aside>

          {/* Policy Sections */}
          <div className="space-y-6">
            {filtered.map((s) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs transition-all hover:border-slate-300"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-xs font-bold text-[#3441d6]">
                    {s.num}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0e1f4d]">
                    {s.title}
                  </h2>
                </div>
                <p className="mt-4 text-[0.93rem] leading-7 text-slate-600 font-normal">
                  {s.desc}
                </p>
                <div className="mt-5 flex flex-wrap gap-2 pt-4 border-t border-slate-100">
                  {s.highlights.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/70 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <span className="text-emerald-500 font-bold">✓</span> {h}
                    </span>
                  ))}
                </div>
              </section>
            ))}

            {/* Privacy Desk Contact Card */}
            <div className="rounded-2xl border border-indigo-100 bg-linear-to-br from-indigo-50/60 to-blue-50/40 p-6 sm:p-8">
              <h3 className="text-base font-bold text-[#0e1f4d]">
                Have a privacy inquiry or data erasure request?
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Contact our Data Protection Officer (DPO) at{' '}
                <a href="mailto:privacy@gurukulgateway.com" className="font-semibold text-[#3441d6] underline">
                  privacy@gurukulgateway.com
                </a>{' '}
                or reach our grievance team at GurukulGateway Legal Operations, India. We fulfill verified identity requests within 30 calendar days under the Digital Personal Data Protection Act.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
