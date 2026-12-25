import type { Metadata } from 'next'
import Link from 'next/link'
import { TOP_LISTS } from '@/lib/top-schools-data'
import TopSchoolsListClient from './TopSchoolsListClient'
import SmartBackButton from '@/components/ui/SmartBackButton'
import { SITE_URL, safeJsonLd } from '@/lib/seo'
import { buildGurukulOrganizationAndWebsiteJsonLd } from '@/lib/gurukul-seo-helpers'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  title: 'Top Schools in India 2027-28 | GurukulGateway Rankings',
  description: 'Explore curated Top 20 and Top 10 school lists across India: boarding, day, CBSE, ICSE, international, and budget-friendly schools.',
}

export default function TopSchoolsIndexPage() {
  const base = SITE_URL.replace(/\/+$/, '')
  const canonicalUrl = `${base}/top-schools`
  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildGurukulOrganizationAndWebsiteJsonLd()['@graph'],
      {
        '@type': ['WebPage', 'CollectionPage'],
        '@id': `${canonicalUrl}#webpage`,
        name: 'Top Schools in India 2027-28 | GurukulGateway Rankings',
        description:
          'Explore curated Top 20 and Top 10 school lists across India: boarding, day, CBSE, ICSE, international, and budget-friendly schools.',
        url: canonicalUrl,
        isPartOf: { '@id': `${base}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/home` },
          { '@type': 'ListItem', position: 2, name: 'Top Ranked Schools', item: canonicalUrl },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'Top Ranked School Collections in India',
        numberOfItems: TOP_LISTS.length,
        itemListElement: TOP_LISTS.slice(0, 25).map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.title,
          url: `${base}/top-schools/${encodeURIComponent(item.slug)}`,
        })),
      },
    ],
  })

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      {/* Hero Banner with Educational Campus Wallpaper Overlay & Full Width Alignment */}
      <section className="relative overflow-hidden bg-[linear-gradient(to_bottom,rgba(11,26,66,0.90),rgba(8,18,48,0.96)),url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center pt-8 pb-14 text-white md:pt-10 md:pb-20 w-full shadow-md">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16">
          {/* Top Breadcrumb & Back Bar */}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <SmartBackButton variant="dark" fallbackHref="/home" />
            <span className="text-white/30 text-xs hidden sm:inline">|</span>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 backdrop-blur-md px-3.5 py-1 text-[11px] font-semibold text-blue-200">
              <span className="text-amber-400">★</span>
              Official GurukulGateway Rankings 2027-28
            </div>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Top Ranked Schools in India
          </h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base md:text-lg text-slate-200 leading-relaxed font-normal">
            Data-driven rankings evaluated by profile completeness, verified fee structures, faculty ratios, and genuine parent reviews. 100% neutral and transparent.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-300 border-t border-white/15 pt-4 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Academic Session: 2027-28
            </span>
            <span className="text-white/30 hidden sm:inline">•</span>
            <span>Audited &amp; Updated: 15 Nov 2026</span>
            <span className="text-white/30 hidden sm:inline">•</span>
            <span className="text-blue-300">Algorithmic Scoring (Zero Sponsored Bias)</span>
          </div>
        </div>
      </section>

      {/* Main Grid of Top Lists (Full Width & Super Admin Editable) */}
      <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16 mt-8 sm:mt-10">
        <TopSchoolsListClient initialLists={TOP_LISTS} />

        {/* Compact & High-Impact Transparency Guarantee Showcase (Redesigned from Image 3) */}
        <div className="mt-12 rounded-2xl bg-gradient-to-br from-[#0e1f4d] via-[#142d68] to-[#1a3880] p-6 sm:p-8 text-white shadow-xl border border-blue-800/60">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 px-3 py-1 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                🛡️ 100% Neutral &amp; Audited
              </span>
              <h2 className="mt-3 text-xl sm:text-2xl md:text-3xl font-extrabold text-white leading-snug">
                How our neutral school ranking works
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
                Every score is calculated mathematically from profile completeness, verified government affiliation data, audited annual fee schedules, campus infrastructure checks, and verified parent reviews. <b>We never accept payment to move a school up in any ranking list.</b>
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/counselling"
                  className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition shadow-sm"
                >
                  Book Free Consultation →
                </Link>
                <Link
                  href="/about"
                  className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-semibold text-white transition backdrop-blur-xs"
                >
                  Our Verification Story
                </Link>
              </div>
            </div>

            {/* Right side compact feature highlights */}
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <div className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-blue-300 text-sm font-bold">
                  ✓
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">Mathematical Scoring</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Objective rubric across 14 quality dimensions.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 text-sm font-bold">
                  ₹
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">Itemized Fee Disclosures</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Tuition, residential, mess, and one-time fees audited.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300 text-sm font-bold">
                  🚫
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">Zero Paid Placements</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Sponsored promotions in rankings are strictly banned.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
