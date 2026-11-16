import type { Metadata } from 'next'
import Link from 'next/link'
import { TOP_LISTS } from '@/lib/top-schools-data'
import TopSchoolsListClient from './TopSchoolsListClient'

export const metadata: Metadata = {
  title: 'Top Schools in India 2027-28 | GurukulGateway Rankings',
  description: 'Explore curated Top 20 and Top 10 school lists across India: boarding, day, CBSE, ICSE, international, and budget-friendly schools.',
}

export default function TopSchoolsIndexPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24">
      {/* Hero Banner */}
      <section className="bg-linear-to-b from-[#0e1f4d] via-[#10275c] to-[#0a1638] py-16 text-white md:py-24 w-full">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-300">
            <span>🏆</span>
            Official GurukulGateway Rankings 2027-28
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl text-white">
            Top Ranked Schools in India
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg leading-relaxed">
            Data-driven rankings evaluated by profile completeness, verified fee structures, faculty ratios, and genuine parent reviews. 100% neutral and transparent.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-400 border-t border-white/10 pt-4">
            <span>Academic Session: 2027-28</span>
            <span>•</span>
            <span>Audited &amp; Updated: 15 Nov 2026</span>
            <span>•</span>
            <Link href="/about/rankings" className="text-blue-300 hover:underline">
              How We Rank Schools →
            </Link>
          </div>
        </div>
      </section>

      {/* Main Grid of Top Lists (Dynamic & Super Admin Editable) */}
      <main className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-12">
        <TopSchoolsListClient initialLists={TOP_LISTS} />

        {/* Methodology Callout */}
        <div className="mt-14 rounded-2xl bg-linear-to-r from-[#0e1f4d] to-[#1a3880] p-8 text-white sm:p-10 shadow-lg">
          <div className="max-w-3xl">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-blue-200">
              Transparency Guarantee
            </span>
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
              How our neutral school ranking works
            </h2>
            <p className="mt-3 text-sm text-slate-200 leading-relaxed">
              Every score is calculated mathematically from profile completeness, verified government affiliation data, verified annual fee disclosures, infrastructure audits, and parent ratings. We never accept payment to move a school up in any ranking list.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link
                href="/about/rankings"
                className="rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-slate-100 transition-colors"
              >
                Read Full Methodology
              </Link>
              <Link
                href="/counselling"
                className="rounded-xl border border-white/30 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition-colors"
              >
                Book Free Consultation
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
