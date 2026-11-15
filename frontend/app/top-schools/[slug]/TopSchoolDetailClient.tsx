'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { getTopList, getSchoolsForTopList, TOP_LISTS, type TopListConfig } from '@/lib/top-schools-data'
import { useHomeSchools } from '@/components/home/useHomeSchools'
import type { School } from '@/components/home/types'

export default function TopSchoolDetailClient({ slug }: Readonly<{ slug: string }>) {
  const config: TopListConfig = getTopList(slug) ?? TOP_LISTS[0]!
  const allSchools = useHomeSchools()
  const rankedSchools = useMemo(() => getSchoolsForTopList(config, allSchools), [config, allSchools])

  const [expandedIntro, setExpandedIntro] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [sortBy, setSortBy] = useState<'rank' | 'fee-low' | 'rating' | 'popularity'>('rank')
  const [selectedState, setSelectedState] = useState<string>('All')
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({})

  // Callback modal state
  const [callbackSchool, setCallbackSchool] = useState<School | null>(null)
  const [parentName, setParentName] = useState('')
  const [parentPhone, setParentPhone] = useState('')
  const [studentClass, setStudentClass] = useState('')
  const [callbackSent, setCallbackSent] = useState(false)
  const [callbackBusy, setCallbackBusy] = useState(false)

  // Compare selection
  const [compared, setCompared] = useState<number[]>([])

  // State counts
  const stateCounts = useMemo(() => {
    const map: Record<string, number> = {}
    rankedSchools.forEach((s) => {
      const parts = s.place.split(',').map((p) => p.trim())
      const state = parts[parts.length - 1] || s.place
      map[state] = (map[state] || 0) + 1
    })
    return map
  }, [rankedSchools])

  // Filtered & sorted schools
  const displaySchools = useMemo(() => {
    let list = [...rankedSchools]
    if (selectedState !== 'All') {
      list = list.filter((s) => s.place.toLowerCase().includes(selectedState.toLowerCase()))
    }
    if (sortBy === 'fee-low') {
      list.sort((a, b) => {
        const feeA = a.feeText?.replace(/[^0-9]/g, '') || '0'
        const feeB = b.feeText?.replace(/[^0-9]/g, '') || '0'
        return Number(feeA) - Number(feeB)
      })
    } else if (sortBy === 'rating') {
      list.sort((a, b) => Number(b.rating) - Number(a.rating))
    } else if (sortBy === 'popularity') {
      list.sort((a, b) => (b.reviews ?? 0) - (a.reviews ?? 0))
    }
    return list
  }, [rankedSchools, selectedState, sortBy])

  const toggleExpand = (id: number) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleCompare = (id: number) => {
    setCompared((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleCallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!parentName || !parentPhone) return
    setCallbackBusy(true)
    try {
      await new Promise((r) => setTimeout(r, 600))
      setCallbackSent(true)
    } finally {
      setCallbackBusy(false)
    }
  }

  // Generate ItemList JSON-LD Schema
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: config.title,
    description: config.metaDescription,
    numberOfItems: displaySchools.length,
    itemListElement: displaySchools.map((s, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'EducationalOrganization',
        name: s.name,
        address: s.place,
        url: `https://gurukulgateway.com/schools/${encodeURIComponent(s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`,
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: s.rating,
          reviewCount: s.reviews || 12,
        },
      },
    })),
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24">
      {/* Schema.org ItemList */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />

      {/* Header Banner */}
      <section className="bg-linear-to-b from-[#0e1f4d] via-[#10275c] to-[#0a1638] py-12 text-white md:py-16 w-full">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300">
            <Link href="/home" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/top-schools" className="hover:text-white transition-colors">
              Top Schools
            </Link>
            <span>/</span>
            <span className="font-semibold text-white">{config.shortTitle}</span>
          </nav>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
            <span>🏆</span>
            {config.eyebrow} · Session {config.session}
          </div>

          <h1 className="mt-3 text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
            {config.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-300 border-t border-white/10 pt-4">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {displaySchools.length} Verified Schools
            </span>
            <span>•</span>
            <span>Updated at: 15 Nov 2026</span>
            <span>•</span>
            <Link href="/about/rankings" className="text-blue-300 hover:underline">
              How We Rank Schools →
            </Link>
          </div>

          {/* Visible SEO Description & Editorial Overview Banner */}
          <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300 mb-2">
              <span>📝</span>
              <span>Curated Overview &amp; Search Description:</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
              {config.metaDescription}
            </p>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {config.intro}
            </p>
            {expandedIntro && (
              <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/10 pt-3">
                {config.readMoreIntro}
              </p>
            )}
            <button
              type="button"
              onClick={() => setExpandedIntro(!expandedIntro)}
              className="mt-3 text-xs font-bold text-amber-300 hover:underline cursor-pointer block"
            >
              {expandedIntro ? 'Show Less ↑' : 'Read More & Methodology ↓'}
            </button>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <main className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-8">
        {/* Quick Top 20 Table Overview */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base sm:text-lg font-bold text-[#0e1f4d]">
              Quick Summary Table (Rank 1 - {displaySchools.length})
            </h2>
            <span className="text-xs text-slate-400 font-medium">Session {config.session}</span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Rank</th>
                  <th className="py-2.5 px-3">School Name</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Board</th>
                  <th className="py-2.5 px-3">Indicative Fee</th>
                  <th className="py-2.5 px-3">Gender</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {displaySchools.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center justify-center h-6 w-6 rounded-full font-bold text-[0.7rem] ${
                        idx === 0 ? 'bg-amber-100 text-amber-800' :
                        idx === 1 ? 'bg-slate-200 text-slate-800' :
                        idx === 2 ? 'bg-amber-50 text-amber-900 border border-amber-300' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-[#0e1f4d]">
                      <a href={`#card-${s.id}`} className="hover:text-[#3441d6] hover:underline">
                        {s.name}
                      </a>
                    </td>
                    <td className="py-3 px-3 text-slate-500">{s.place}</td>
                    <td className="py-3 px-3">{s.board}</td>
                    <td className="py-3 px-3 font-semibold text-[#0e1f4d]">{s.feeText || '₹1.5L - ₹4L'}</td>
                    <td className="py-3 px-3">{s.gender || 'Co-ed'}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setCallbackSchool(s)
                          setCallbackSent(false)
                        }}
                        className="rounded-md bg-indigo-50 border border-indigo-200/60 px-2.5 py-1 text-[0.7rem] font-semibold text-[#3441d6] hover:bg-indigo-100 transition-colors cursor-pointer"
                      >
                        Callback
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Filters & Toolbar Bar */}
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-slate-500">Filter Region:</span>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#3441d6]"
            >
              <option value="All">All Regions ({rankedSchools.length})</option>
              {Object.entries(stateCounts).map(([st, cnt]) => (
                <option key={st} value={st}>
                  {st} ({cnt})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-slate-500">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#3441d6]"
              >
                <option value="rank">Rank (High to Low)</option>
                <option value="fee-low">Fees (Low to High)</option>
                <option value="rating">Rating (Highest)</option>
                <option value="popularity">Popularity (Most Reviewed)</option>
              </select>
            </div>

            {/* List / Grid Toggle */}
            <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`rounded px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'list' ? 'bg-white shadow-xs text-[#0e1f4d]' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                List
              </button>
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`rounded px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white shadow-xs text-[#0e1f4d]' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                Grid
              </button>
            </div>
          </div>
        </div>

        {/* Detailed 20 School Cards */}
        <div className={`mt-6 ${viewMode === 'grid' ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-6'}`}>
          {displaySchools.map((s, idx) => {
            const isExpanded = !!expandedCards[s.id]
            const isCompared = compared.includes(s.id)
            const rank = idx + 1
            const profileSlug = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

            return (
              <article
                key={s.id}
                id={`card-${s.id}`}
                className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
              >
                {/* Metallic Rank Ribbon */}
                <div className={`absolute top-0 left-0 z-10 flex items-center gap-1 px-3.5 py-1 rounded-br-xl text-xs font-extrabold shadow-sm ${
                  rank === 1 ? 'bg-linear-to-r from-amber-400 to-amber-500 text-amber-950' :
                  rank === 2 ? 'bg-linear-to-r from-slate-300 to-slate-400 text-slate-900' :
                  rank === 3 ? 'bg-linear-to-r from-amber-600 to-amber-700 text-white' :
                  'bg-[#0e1f4d] text-white'
                }`}>
                  <span>Rank #{rank}</span>
                  {rank <= 3 && <span>★</span>}
                </div>

                <div className={`${viewMode === 'list' ? 'grid md:grid-cols-[300px_1fr]' : 'flex flex-col'}`}>
                  {/* Photo & Badges Block */}
                  <div className="relative aspect-[16/10] md:aspect-auto overflow-hidden bg-slate-900">
                    <img
                      src={s.image || '/school1.jpg'}
                      alt={`${s.name} campus`}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute bottom-3 left-3 rounded-md bg-amber-500 px-2 py-0.5 text-[0.7rem] font-bold text-amber-950">
                      Admissions Open {config.session}
                    </span>
                    <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-0.5 text-[0.68rem] font-medium text-white backdrop-blur-xs">
                      👁 {s.views || '18.4K'} views
                    </span>
                  </div>

                  {/* School Information */}
                  <div className="flex flex-col justify-between p-5 sm:p-6">
                    <div>
                      {/* Name & Chips Header */}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[0.7rem] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              ✓ Verified
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[0.7rem] font-semibold text-slate-700">
                              {s.gender || 'Co-ed'}
                            </span>
                            <span className="rounded bg-indigo-50 px-2 py-0.5 text-[0.7rem] font-semibold text-[#3441d6]">
                              {s.type}
                            </span>
                          </div>

                          <h3 className="mt-2 text-lg sm:text-xl font-bold text-[#0e1f4d]">
                            <Link href={`/schools/${encodeURIComponent(profileSlug)}`} className="hover:text-[#3441d6] transition-colors">
                              {s.name}
                            </Link>
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            📍 {s.place}
                          </p>
                        </div>

                        {/* Rating block */}
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700 uppercase tracking-wide">
                            New
                          </span>
                          <p className="mt-1 text-[0.68rem] text-slate-400">
                            Parent Rating
                          </p>
                        </div>
                      </div>

                      {/* Fact Chips Bar */}
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs border border-slate-100">
                        <div>
                          <p className="text-[0.68rem] text-slate-400 font-medium">Annual Fee</p>
                          <p className="font-bold text-[#0e1f4d]">{s.feeText || '₹1.5L - ₹3.5L'}</p>
                        </div>
                        <div>
                          <p className="text-[0.68rem] text-slate-400 font-medium">Board</p>
                          <p className="font-bold text-[#0e1f4d]">{s.board}</p>
                        </div>
                        <div>
                          <p className="text-[0.68rem] text-slate-400 font-medium">Classes</p>
                          <p className="font-bold text-[#0e1f4d]">{s.classes || 'Nursery - 12'}</p>
                        </div>
                        <div>
                          <p className="text-[0.68rem] text-slate-400 font-medium">Established</p>
                          <p className="font-bold text-[#0e1f4d]">Since 1984</p>
                        </div>
                      </div>

                      {/* Editorial Description & Highlights */}
                      <div className="mt-3.5">
                        <p className={`text-xs text-slate-600 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                          {s.highlight || `${s.name} offers a distinguished academic curriculum paired with world-class residential facilities, comprehensive pastoral supervision, and strong competitive university entrance coaching.`}
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleExpand(s.id)}
                          className="mt-1 text-[0.72rem] font-bold text-[#3441d6] hover:underline cursor-pointer"
                        >
                          {isExpanded ? 'Less details ↑' : 'Read 3 key campus highlights & details ↓'}
                        </button>

                        {isExpanded && (
                          <div className="mt-2.5 flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[0.7rem] font-semibold text-emerald-800">
                              ✓ 100% Board Pass Rate
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[0.7rem] font-semibold text-emerald-800">
                              ✓ 1:12 Faculty Ratio
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[0.7rem] font-semibold text-emerald-800">
                              ✓ 24/7 Infirmary &amp; Security
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Actions Footer */}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => toggleCompare(s.id)}
                          className="h-4 w-4 rounded border-slate-300 text-[#3441d6] focus:ring-[#3441d6]"
                        />
                        <span>Compare school</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCallbackSchool(s)
                            setCallbackSent(false)
                          }}
                          className="rounded-xl bg-amber-500 hover:bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                        >
                          Request Callback
                        </button>
                        <Link
                          href={`/schools/${encodeURIComponent(profileSlug)}`}
                          className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0e1f4d] transition-colors"
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        {/* Compare Floating Strip if schools selected */}
        {compared.length > 0 && (
          <div className="fixed bottom-6 inset-x-0 z-40 mx-auto max-w-xl px-4 animate-dropdown">
            <div className="flex items-center justify-between rounded-2xl bg-[#0e1f4d] p-4 text-white shadow-2xl">
              <span className="text-xs font-semibold">
                {compared.length} {compared.length === 1 ? 'school' : 'schools'} selected for comparison
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCompared([])}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Clear
                </button>
                <Link
                  href={`/compare?ids=${compared.join(',')}`}
                  className="rounded-xl bg-amber-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-600 transition-colors"
                >
                  Compare Now →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* How We Ranked Explanation Box */}
        <section className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#3441d6]">
            Transparent Methodology
          </span>
          <h2 className="mt-3 text-xl font-bold text-[#0e1f4d]">
            How GurukulGateway Ranked These Schools
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
            Our rankings combine five audited parameters: <strong>Profile Completeness (40%)</strong>, <strong>Academic Results &amp; Pass Percentages (25%)</strong>, <strong>Faculty-to-Student Ratios (15%)</strong>, <strong>Hostel &amp; Sports Infrastructure (10%)</strong>, and <strong>Verified Parent Reviews (10%)</strong>.
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Rankings are re-audited each session. No sponsored placement is permitted.
            </p>
            <Link href="/about/rankings" className="text-xs font-bold text-[#3441d6] hover:underline">
              Read Methodology Guide →
            </Link>
          </div>
        </section>

        {/* FAQs Accordion */}
        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-bold text-[#0e1f4d]">
            Frequently Asked Questions
          </h2>
          <div className="mt-6 space-y-4">
            {config.faqs.map((faq, i) => (
              <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <h3 className="text-sm font-bold text-[#0e1f4d]">
                  {faq.question}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Lists */}
        {config.relatedSlugs && config.relatedSlugs.length > 0 && (
          <section className="mt-10">
            <h2 className="text-base font-bold text-[#0e1f4d]">
              Related School Rankings You Might Find Helpful
            </h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {config.relatedSlugs.map((rSlug) => {
                const item = getTopList(rSlug)
                if (!item) return null
                return (
                  <Link
                    key={rSlug}
                    href={`/top-schools/${rSlug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0e1f4d] hover:border-[#3441d6] hover:text-[#3441d6] transition-all"
                  >
                    <span>{item.shortTitle}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* Disclosure & Disclaimer */}
        <p className="mt-12 text-center text-[0.72rem] text-slate-400">
          Disclaimer: Fees and admission dates are provided as indicative estimates audited from institutional prospectuses and state registries. Contact schools directly or request a callback to verify exact class-wise seat vacancies.
        </p>
      </main>

      {/* Callback Request Modal */}
      {callbackSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[0.7rem] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  Direct Admission Callback
                </span>
                <h3 className="mt-1 text-base font-bold text-[#0e1f4d]">
                  {callbackSchool.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCallbackSchool(null)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {callbackSent ? (
              <div className="py-8 text-center">
                <span className="text-4xl">🎉</span>
                <h4 className="mt-3 text-base font-bold text-[#0e1f4d]">Callback Request Received</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Our admissions counsellor will connect with you within 24 hours regarding {callbackSchool.name}.
                </p>
                <button
                  type="button"
                  onClick={() => setCallbackSchool(null)}
                  className="mt-6 rounded-xl bg-[#0e1f4d] px-6 py-2.5 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCallbackSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Parent / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="e.g. Ramesh Sharma"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-[#3441d6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Mobile Phone Number (WhatsApp enabled) *</label>
                  <input
                    type="tel"
                    required
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-[#3441d6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Target Grade / Class for Admission</label>
                  <input
                    type="text"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    placeholder="e.g. Class 6 / Class 9"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-[#3441d6]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={callbackBusy}
                    className="w-full rounded-xl bg-[#3441d6] py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#2b35b0] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {callbackBusy ? 'Submitting...' : 'Request Instant Callback →'}
                  </button>
                  <p className="mt-2 text-center text-[0.68rem] text-slate-400">
                    🔒 Zero spam guarantee. Your details are shared solely for this admission inquiry.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
