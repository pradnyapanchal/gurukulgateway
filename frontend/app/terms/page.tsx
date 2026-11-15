'use client'

import { useState } from 'react'
import Link from 'next/link'

const SECTIONS = [
  {
    id: 'authority',
    num: '01',
    title: 'Institutional Representation & Authority',
    desc: 'Only authorized representatives of an educational institution (such as Trustees, Directors, Principals, or accredited Admissions Heads) may register or manage an institutional profile on GurukulGateway. Submission of registration constitutes legal affirmation of such authority.',
    keyPoints: ['Authorized personnel only', 'Legal affirmation upon sign up', 'UDISE / trust credentials required'],
  },
  {
    id: 'accuracy',
    num: '02',
    title: 'Accuracy of Disclosures & Fee Structures',
    desc: 'All institutional details—including annual fees, boarding charges, UDISE codes, affiliations, faculty ratios, and campus photos—must be accurate, current, and verifiable. GurukulGateway reserves the right to request documentary proof and unpublish or suspend non-compliant profiles.',
    keyPoints: ['Mandatory transparent fees', 'Auditable UDISE code validation', 'Zero hidden charge policy'],
  },
  {
    id: 'auth-tokens',
    num: '03',
    title: 'Account Authentication & OTP Security',
    desc: 'Account authentication relies on verified corporate email addresses and mobile numbers through time-limited OTP tokens. Account credentials and login codes must not be shared with unverified external agencies or third-party marketing brokers.',
    keyPoints: ['Time-limited OTP verification', 'Corporate institutional emails', 'Zero credential brokering'],
  },
  {
    id: 'review',
    num: '04',
    title: 'Editorial Review & Verification Standards',
    desc: 'Registrations and profile changes undergo review by our compliance team. GurukulGateway reserves the right to accept, reject, or request revisions. Platform listing does not constitute an institutional endorsement or government certification.',
    keyPoints: ['5-stage documentary review', 'Independent editorial discretion', 'Neutral listing certification'],
  },
  {
    id: 'intellectual-property',
    num: '05',
    title: 'Content, Photography & Media Licenses',
    desc: 'Institutions grant GurukulGateway a non-exclusive, worldwide license to display submitted campus photos, logos, and promotional details solely for educational directory search and parent discovery. Submissions must not infringe third-party copyrights or trademarks.',
    keyPoints: ['Authentic campus photography only', 'Zero copyright infringement', 'Educational display license'],
  },
  {
    id: 'acceptable-use',
    num: '06',
    title: 'Acceptable Platform Conduct & Spam Prevention',
    desc: 'Users and institutions agree not to engage in automated scraping, fraudulent parent enquiries, competitor disparagement, artificial review manipulation, or unsolicited telemarketing.',
    keyPoints: ['Zero automated scraping', 'Strict anti-spam policy', 'Zero fake reviews or competitor attacks'],
  },
  {
    id: 'disputes',
    num: '07',
    title: 'Governing Law & Dispute Resolution',
    desc: 'These terms are governed by the laws of India. Any disputes arising in connection with the platform shall be subject to the exclusive jurisdiction of the competent courts in India.',
    keyPoints: ['Governed by Laws of India', 'Exclusive jurisdiction in India', 'Mandatory 30-day mediation first'],
  },
]

export default function TermsPage() {
  const [activeSection, setActiveSection] = useState('authority')
  const [search, setSearch] = useState('')

  const filtered = SECTIONS.filter(
    (s) =>
      !search ||
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.desc.toLowerCase().includes(search.toLowerCase()) ||
      s.keyPoints.some((p) => p.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24 w-full">
      {/* Hero Header - Deep Sapphire with Ambient Lighting */}
      <section className="relative overflow-hidden bg-linear-to-b from-[#0b1f4d] via-[#102a6b] to-[#0a183d] py-18 text-white md:py-24 w-full">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
            <span>⚖️</span>
            Institutional &amp; Parent Terms of Service
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl text-white">
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 max-w-3xl text-base sm:text-lg text-slate-200 leading-relaxed">
            Please read these terms carefully before exploring schools, submitting parent enquiries, or managing an institutional profile on GurukulGateway.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-300 border-t border-white/10 pt-4">
            <span>Last Updated: November 2026</span>
            <span>•</span>
            <span>Applies to all visitors, parents, and school owners</span>
            <span>•</span>
            <span>Indian Jurisdictions</span>
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <main className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mt-10">
        <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
          {/* Table of Contents & Clause Filter */}
          <aside className="space-y-4">
            <div className="sticky top-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Search Clauses</p>
              <div className="mt-2.5">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter terms & conditions..."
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
                  href="/privacy"
                  className="block text-xs font-semibold text-[#3441d6] hover:underline"
                >
                  View Privacy Policy →
                </Link>
                <Link
                  href="/refund"
                  className="block text-xs font-semibold text-[#3441d6] hover:underline"
                >
                  View Refund Policy →
                </Link>
              </div>
            </div>
          </aside>

          {/* Section Clauses */}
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
                  {s.keyPoints.map((p) => (
                    <span
                      key={p}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/70 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <span className="text-emerald-500 font-bold">✓</span> {p}
                    </span>
                  ))}
                </div>
              </section>
            ))}

            {/* Legal Advisory Note */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
              <h3 className="text-base font-bold text-[#0e1f4d]">
                Questions regarding platform terms or institutional compliance?
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Contact our Legal &amp; Compliance Directorate at{' '}
                <a href="mailto:legal@gurukulgateway.com" className="font-semibold text-[#3441d6] underline">
                  legal@gurukulgateway.com
                </a>
                . Official institutional notifications may also be served at GurukulGateway Compliance Operations, Cyber City, India.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
