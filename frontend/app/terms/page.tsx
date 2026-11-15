import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms & Conditions | GurukulGateway',
  description: 'Terms of service governing parents, school owners, and visitors across GurukulGateway.',
}

const SECTIONS = [
  {
    id: 'authority',
    num: '01',
    title: 'Institutional Representation & Authority',
    desc: 'Only authorized representatives of an educational institution (such as Trustees, Directors, Principals, or accredited Admissions Heads) may register or manage an institutional profile on GurukulGateway. Submission of registration constitutes legal affirmation of such authority.',
  },
  {
    id: 'accuracy',
    num: '02',
    title: 'Accuracy of Disclosures & Fee Structures',
    desc: 'All institutional details—including annual fees, boarding charges, UDISE codes, affiliations, faculty ratios, and campus photos—must be accurate, current, and verifiable. GurukulGateway reserves the right to request documentary proof and unpublish or suspend non-compliant profiles.',
  },
  {
    id: 'auth-tokens',
    num: '03',
    title: 'Account Authentication & OTP Security',
    desc: 'Account authentication relies on verified corporate email addresses and mobile numbers through time-limited OTP tokens. Account credentials and login codes must not be shared with unverified external agencies or third-party marketing brokers.',
  },
  {
    id: 'review',
    num: '04',
    title: 'Editorial Review & Verification Standards',
    desc: 'Registrations and profile changes undergo review by our compliance team. GurukulGateway reserves the right to accept, reject, or request revisions. Platform listing does not constitute an institutional endorsement or government certification.',
  },
  {
    id: 'intellectual-property',
    num: '05',
    title: 'Content, Photography & Media Licenses',
    desc: 'Institutions grant GurukulGateway a non-exclusive, worldwide license to display submitted campus photos, logos, and promotional details solely for educational directory search and parent discovery. Submissions must not infringe third-party copyrights or trademarks.',
  },
  {
    id: 'acceptable-use',
    num: '06',
    title: 'Acceptable Platform Conduct & Spam Prevention',
    desc: 'Users and institutions agree not to engage in automated scraping, fraudulent parent enquiries, competitor disparagement, artificial review manipulation, or unsolicited telemarketing.',
  },
  {
    id: 'disputes',
    num: '07',
    title: 'Governing Law & Dispute Resolution',
    desc: 'These terms are governed by the laws of India. Any disputes arising in connection with the platform shall be subject to the exclusive jurisdiction of the competent courts in India.',
  },
]

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Hero Header */}
      <section className="bg-linear-to-b from-[#0e1f4d] to-[#14285e] py-16 text-white md:py-20 w-full">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
            <span>⚖️</span>
            Institutional & Parent Terms of Service
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 max-w-3xl text-base text-slate-300 sm:text-lg leading-relaxed">
            Please read these terms carefully before exploring schools, submitting enquiries, or managing an institutional profile.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-400 border-t border-white/10 pt-4">
            <span>Last Updated: November 2026</span>
            <span>•</span>
            <span>Applies to all visitors, parents, and school owners</span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-10">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          {/* Sticky Table of Contents */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Sections</p>
              <nav className="mt-3 space-y-1">
                {SECTIONS.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-[#3441d6] transition-colors"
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

          {/* Policy Sections */}
          <div className="space-y-6">
            {SECTIONS.map((s) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs transition-all hover:border-slate-300"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-xs font-bold text-[#3441d6]">
                    {s.num}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0e1f4d]">
                    {s.title}
                  </h2>
                </div>
                <p className="mt-4 text-[0.92rem] leading-7 text-slate-600">
                  {s.desc}
                </p>
              </section>
            ))}

            {/* Quick Actions Footer Card */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div>
                <p className="text-sm font-bold text-[#0e1f4d]">Have legal or institutional compliance inquiries?</p>
                <p className="text-xs text-slate-500 mt-0.5">Reach out to our compliance operations desk.</p>
              </div>
              <a
                href="mailto:legal@gurukulgateway.com"
                className="rounded-xl bg-[#0e1f4d] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1a3275] transition-colors"
              >
                Contact Legal Desk
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
