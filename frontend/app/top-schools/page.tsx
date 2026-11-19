import type { Metadata } from 'next'
import Link from 'next/link'
import { TOP_LISTS } from '@/lib/top-schools-data'
import TopSchoolsListClient from './TopSchoolsListClient'
import SmartBackButton from '@/components/ui/SmartBackButton'

export const metadata: Metadata = {
  title: 'Top Schools in India 2027-28 | GurukulGateway Rankings',
  description: 'Explore curated Top 20 and Top 10 school lists across India: boarding, day, CBSE, ICSE, international, and budget-friendly schools.',
}

export default function TopSchoolsIndexPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24">
      {/* Hero Banner with Educational Campus Wallpaper Overlay */}
      <section className="relative overflow-hidden bg-[linear-gradient(to_bottom,rgba(14,31,77,0.88),rgba(10,22,56,0.95)),url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center py-16 text-white md:py-24 w-full shadow-md">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="mb-4">
            <SmartBackButton variant="dark" fallbackHref="/home" />
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 backdrop-blur-xs px-4 py-1.5 text-xs font-semibold text-blue-200">
            <span>🏆</span>
            Official GurukulGateway Rankings 2027-28
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl text-white">
            Top Ranked Schools in India
          </h1>
          <p className="mt-4 max-w-3xl text-base text-slate-200 sm:text-lg leading-relaxed font-normal">
            Data-driven rankings evaluated by profile completeness, verified fee structures, faculty ratios, and genuine parent reviews. 100% neutral and transparent.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-300 border-t border-white/15 pt-4 font-medium">
            <span>Academic Session: 2027-28</span>
            <span>•</span>
            <span>Audited &amp; Updated: 15 Nov 2026</span>
          </div>
        </div>
      </section>

      {/* Main Grid of Top Lists (Full Width & Super Admin Editable) */}
      <main className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 mt-10">
        <TopSchoolsListClient initialLists={TOP_LISTS} />

        {/* Bottom Consultation Banner */}
        <div className="mt-14 rounded-2xl bg-linear-to-r from-[#0e1f4d] via-[#16306e] to-[#1e3a8a] p-8 text-white sm:p-10 shadow-xl border border-blue-900/50">
          <div className="max-w-3xl">
            <span className="rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-blue-200 uppercase tracking-wider">
              Transparency Guarantee
            </span>
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl text-white">
              How our neutral school ranking works
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
              Every score is calculated mathematically from profile completeness, verified government affiliation data, verified annual fee disclosures, infrastructure audits, and parent ratings. We never accept payment to move a school up in any ranking list.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                href="/counselling"
                className="rounded-xl bg-white px-6 py-3 text-xs font-bold text-[#0e1f4d] hover:bg-slate-100 transition shadow-sm"
              >
                Book Free Consultation →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
