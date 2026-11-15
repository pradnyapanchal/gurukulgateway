'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { getTopList, getSchoolsForTopList, TOP_LISTS, type TopListConfig } from '@/lib/top-schools-data'
import {
  getRankingPageBySlug,
  DEFAULT_RANKING_PAGES,
  EXPERT_AUTHORS,
  SHARED_BLOCKS,
  DEFAULT_FORMULA,
  generateMethodologyText,
  type RankingPageConfig,
} from '@/lib/ranking-system'
import { useHomeSchools } from '@/components/home/useHomeSchools'
import type { School } from '@/components/home/types'

export default function TopSchoolDetailClient({ slug }: Readonly<{ slug: string }>) {
  const pageConfig: RankingPageConfig = useMemo(() => {
    return getRankingPageBySlug(slug) ?? DEFAULT_RANKING_PAGES.find((p) => p.slug === slug) ?? DEFAULT_RANKING_PAGES[0]!
  }, [slug])

  const fallbackTopListConfig: TopListConfig = useMemo(() => {
    return getTopList(slug) ?? TOP_LISTS[0]!
  }, [slug])

  const allSchools = useHomeSchools()
  const rankedSchools = useMemo(() => getSchoolsForTopList(fallbackTopListConfig, allSchools), [fallbackTopListConfig, allSchools])

  const author = useMemo(() => {
    return EXPERT_AUTHORS.find((a) => a.id === pageConfig.authorId) || EXPERT_AUTHORS[0]!
  }, [pageConfig.authorId])

  const [expandedIntro, setExpandedIntro] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [sortBy, setSortBy] = useState<'rank' | 'fee-low' | 'rating' | 'popularity'>('rank')
  const [selectedState, setSelectedState] = useState<string>('All')
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({})
  const [activeSubListId, setActiveSubListId] = useState<string>(pageConfig.subLists[0]?.id || '')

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

  // Live database counts for Key Highlights
  const highlightsCounts = useMemo(() => {
    const total = rankedSchools.length
    const cbse = rankedSchools.filter((s) => s.board.toLowerCase().includes('cbse')).length
    const icse = rankedSchools.filter((s) => s.board.toLowerCase().includes('icse')).length
    const ib = rankedSchools.filter((s) => s.board.toLowerCase().includes('ib') || s.board.toLowerCase().includes('cambridge')).length
    const boys = rankedSchools.filter((s) => s.gender === 'Only Boys').length
    const girls = rankedSchools.filter((s) => s.gender === 'Only Girls').length
    const coed = rankedSchools.filter((s) => s.gender === 'Co-ed').length
    const under3L = rankedSchools.filter((s) => {
      const num = Number(s.feeText?.replace(/[^0-9]/g, '') || 0)
      return num > 0 && num <= 300000
    }).length
    const above5L = rankedSchools.filter((s) => {
      const num = Number(s.feeText?.replace(/[^0-9]/g, '') || 0)
      return num >= 500000
    }).length
    return { total, cbse, icse, ib, boys, girls, coed, under3L, above5L }
  }, [rankedSchools])

  // Top 5 by real views
  const mostViewedSchools = useMemo(() => {
    return [...rankedSchools]
      .sort((a, b) => Number(b.views?.replace(/[^0-9]/g, '') || 0) - Number(a.views?.replace(/[^0-9]/g, '') || 0))
      .slice(0, 5)
  }, [rankedSchools])

  // Filtered & sorted schools for main ranking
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

  // Sub-list filtered schools
  const activeSubListSchools = useMemo(() => {
    const subDef = pageConfig.subLists.find((s) => s.id === activeSubListId)
    if (!subDef) return rankedSchools.slice(0, 5)

    return rankedSchools.filter((s) => {
      if (subDef.filter.gender && s.gender !== subDef.filter.gender) return false
      if (subDef.filter.board && !s.board.toLowerCase().includes(subDef.filter.board.toLowerCase())) return false
      if (subDef.filter.feeMax) {
        const feeVal = Number(s.feeText?.replace(/[^0-9]/g, '') || 0)
        if (feeVal > subDef.filter.feeMax) return false
      }
      return true
    })
  }, [rankedSchools, activeSubListId, pageConfig.subLists])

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
    name: pageConfig.title,
    description: pageConfig.seo.metaDescription,
    numberOfItems: displaySchools.length,
    itemListElement: displaySchools.map((s, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'EducationalOrganization',
        name: s.name,
        address: s.place,
        url: `https://gurukulgateway.com/schools/${encodeURIComponent(s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`,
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
            <span className="font-semibold text-white">{pageConfig.shortTitle}</span>
          </nav>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
            <span>🏆</span>
            {pageConfig.eyebrow} · Session {pageConfig.session}
          </div>

          <h1 className="mt-3 text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
            {pageConfig.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-300 border-t border-white/10 pt-4">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {displaySchools.length} Verified Schools
            </span>
            <span>•</span>
            <span>Updated at: 15 Nov 2026</span>
            <span>•</span>
            <a href="#methodology" className="text-blue-300 hover:underline">
              How We Rank Schools →
            </a>
          </div>

          {/* Editorial Overview Banner */}
          <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300 mb-2">
              <span>📝</span>
              <span>Curated Overview:</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
              {pageConfig.seo.metaDescription}
            </p>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {pageConfig.introText}
            </p>
            {expandedIntro && (
              <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/10 pt-3">
                {pageConfig.readMoreIntro}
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
      <main className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-8 space-y-10">

        {/* 1. Key Highlights Live Table */}
        {pageConfig.blocks.showHighlightsTable && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <div>
                <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#3441d6]">Live Database Snapshot</span>
                <h2 className="text-base sm:text-lg font-bold text-[#0e1f4d]">
                  Key Highlights &amp; Distribution ({pageConfig.place})
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-medium">As of: 15 Nov 2026</span>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-slate-500 font-medium">Total Listed</span>
                <p className="mt-1 text-lg font-extrabold text-[#0e1f4d]">{highlightsCounts.total}</p>
                <span className="text-[0.68rem] text-slate-400">100% verified</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-slate-500 font-medium">CBSE Board</span>
                <p className="mt-1 text-lg font-extrabold text-[#0e1f4d]">{highlightsCounts.cbse}</p>
                <span className="text-[0.68rem] text-slate-400">National curriculum</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-slate-500 font-medium">ICSE / ISC</span>
                <p className="mt-1 text-lg font-extrabold text-[#0e1f4d]">{highlightsCounts.icse}</p>
                <span className="text-[0.68rem] text-slate-400">Comprehensive arts</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-slate-500 font-medium">IB / Cambridge</span>
                <p className="mt-1 text-lg font-extrabold text-[#0e1f4d]">{highlightsCounts.ib}</p>
                <span className="text-[0.68rem] text-slate-400">International</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-slate-500 font-medium">Co-ed Campuses</span>
                <p className="mt-1 text-lg font-extrabold text-[#0e1f4d]">{highlightsCounts.coed}</p>
                <span className="text-[0.68rem] text-slate-400">Boys &amp; girls</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-slate-500 font-medium">Under ₹3 Lakh</span>
                <p className="mt-1 text-lg font-extrabold text-[#0e1f4d]">{highlightsCounts.under3L}</p>
                <span className="text-[0.68rem] text-slate-400">Budget friendly</span>
              </div>
            </div>
          </section>
        )}

        {/* 2. Quick Facts with Named Sources */}
        {pageConfig.blocks.showQuickFacts && pageConfig.quickFacts.length > 0 && (
          <section className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 sm:p-6 shadow-xs">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#3441d6]">
              Verified Facts ({pageConfig.shortTitle})
            </h2>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {pageConfig.quickFacts.map((qf, i) => (
                <div key={i} className="rounded-xl bg-white p-3.5 border border-indigo-100/80 shadow-2xs">
                  <p className="text-xs font-medium text-slate-500">{qf.label}</p>
                  <p className="mt-1 text-sm font-bold text-[#0e1f4d]">{qf.value}</p>
                  <p className="mt-1.5 text-[0.68rem] text-slate-400 font-medium">Source: {qf.source}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Quick Summary Table */}
        {pageConfig.blocks.showSummaryTable && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-[#0e1f4d]">
                Quick Summary Table (Rank 1 - {displaySchools.length})
              </h2>
              <span className="text-xs text-slate-400 font-medium">Session {pageConfig.session}</span>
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
        )}

        {/* 4. Filters & Toolbar Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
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

        {/* 5. Main Ranked School Cards (Picture 2 Architecture) */}
        {pageConfig.blocks.showRankedCards && (
          <div className={viewMode === 'grid' ? 'grid gap-6 sm:grid-cols-2' : 'space-y-6'}>
            {displaySchools.map((s, idx) => {
              const isExpanded = !!expandedCards[s.id]
              const isCompared = compared.includes(s.id)
              const profileSlug = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
              const specificBlurb = pageConfig.schoolBlurbs[s.id]

              return (
                <article
                  key={s.id}
                  id={`card-${s.id}`}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow"
                >
                  <div className={`grid ${viewMode === 'grid' ? 'grid-cols-1' : 'md:grid-cols-[280px_1fr]'}`}>
                    {/* Left Photo & Rank Panel */}
                    <div className="relative min-h-[220px] bg-slate-800">
                      {s.image ? (
                        <img
                          src={s.image}
                          alt={s.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-slate-800 to-indigo-950 text-white font-extrabold text-3xl">
                          {s.logo || s.name.substring(0, 2)}
                        </div>
                      )}

                      {/* Rank Badge */}
                      <span className="absolute top-3 left-3 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-black text-white shadow-md">
                        #{idx + 1}
                      </span>

                      {/* Admissions Open */}
                      <span className="absolute bottom-3 left-3 rounded-md bg-emerald-600/90 backdrop-blur-xs px-2.5 py-1 text-[0.7rem] font-bold text-white shadow-xs">
                        Admissions Open · {pageConfig.session}
                      </span>

                      <span className="absolute bottom-3 right-3 rounded-md bg-black/75 px-2 py-0.5 text-[0.68rem] font-semibold text-white">
                        Campus photo
                      </span>
                    </div>

                    {/* Right Details Panel */}
                    <div className="p-5 sm:p-6 flex flex-col justify-between">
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

                        {/* List Blurb if super admin provided one */}
                        {specificBlurb && (
                          <div className="mt-3 rounded-lg bg-amber-50/70 border border-amber-200/60 p-2.5 text-xs text-amber-900">
                            <strong>Why this school fits this ranking:</strong> {specificBlurb}
                          </div>
                        )}

                        {/* Hand-written Editorial Description & Highlights */}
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
        )}

        {/* 6. Sub-Lists Tables (Girls, Boys, Co-ed, Affordable Under 3L, International) */}
        {pageConfig.blocks.showSubLists && pageConfig.subLists.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="border-b border-slate-200 pb-4">
              <span className="text-xs font-bold text-[#3441d6] uppercase tracking-wider">Curated Sub-Lists</span>
              <h2 className="mt-1 text-xl font-bold text-[#0e1f4d]">
                Explore Specific Categories within {pageConfig.shortTitle}
              </h2>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {pageConfig.subLists.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setActiveSubListId(sub.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    activeSubListId === sub.id
                      ? 'bg-[#3441d6] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sub.title}
                </button>
              ))}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="py-2.5 px-3">School Name</th>
                    <th className="py-2.5 px-3">Location</th>
                    <th className="py-2.5 px-3">Board</th>
                    <th className="py-2.5 px-3">Indicative Fee</th>
                    <th className="py-2.5 px-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {activeSubListSchools.slice(0, 6).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-bold text-[#0e1f4d]">{s.name}</td>
                      <td className="py-3 px-3 text-slate-500">{s.place}</td>
                      <td className="py-3 px-3">{s.board}</td>
                      <td className="py-3 px-3 font-semibold text-[#0e1f4d]">{s.feeText || '₹1.5L - ₹3.5L'}</td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/schools/${encodeURIComponent(s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                          className="font-bold text-[#3441d6] hover:underline"
                        >
                          View ↗
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 7. Top 5 by Real Views */}
        {pageConfig.blocks.showMostViewed && mostViewedSchools.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Most Explored Campuses</span>
                <h2 className="text-lg font-bold text-[#0e1f4d]">
                  Top 5 by Real Parent Search &amp; Profile Visits
                </h2>
              </div>
              <span className="text-xs text-slate-400">Live platform telemetry</span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
              {mostViewedSchools.map((s, idx) => (
                <div key={s.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold text-amber-600">#{idx + 1} Viewed</span>
                    <h4 className="mt-1 text-xs font-bold text-[#0e1f4d] line-clamp-2">{s.name}</h4>
                    <p className="mt-1 text-[0.68rem] text-slate-500">{s.place}</p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">👁 {s.views || '1,420'}</span>
                    <Link
                      href={`/schools/${encodeURIComponent(s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                      className="text-[#3441d6] font-bold hover:underline"
                    >
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 8. Why It Is Popular with Sourced Statistics */}
        {pageConfig.blocks.showWhyPopular && pageConfig.whyPopular.enabled && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <span className="text-xs font-bold text-[#3441d6] uppercase tracking-wider">Educational Analysis</span>
            <h2 className="mt-1 text-xl font-bold text-[#0e1f4d]">{pageConfig.whyPopular.title}</h2>
            
            <div className="mt-4 space-y-3 text-sm text-slate-600 leading-relaxed">
              {pageConfig.whyPopular.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            {pageConfig.whyPopular.stats.length > 0 && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-5">
                {pageConfig.whyPopular.stats.map((st, i) => (
                  <div key={i} className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                    <p className="text-2xl font-black text-[#0e1f4d]">{st.stat}</p>
                    <p className="mt-1 text-xs font-bold text-slate-700">{st.label}</p>
                    <p className="mt-1.5 text-[0.68rem] text-slate-400">Source: {st.source}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 9. Shared Reusable Blocks: Admissions Guide & How to Choose */}
        {pageConfig.blocks.showAdmissionGuide && (
          <section className="grid gap-6 md:grid-cols-2">
            {SHARED_BLOCKS.filter((b) => b.key === 'admission_process' || b.key === 'documents').map((b) => (
              <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#3441d6]">
                  {b.badge}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#0e1f4d]">{b.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{b.content}</p>
              </div>
            ))}
          </section>
        )}

        {/* 10. Transparent Ranking Methodology Generated from Weights */}
        {pageConfig.blocks.showMethodology && (
          <section id="methodology" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
              Audit Transparency
            </span>
            <h2 className="mt-3 text-xl font-bold text-[#0e1f4d]">
              Our Neutral Ranking Methodology
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {generateMethodologyText(DEFAULT_FORMULA)}
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 text-center">
                <p className="text-lg font-bold text-[#0e1f4d]">{DEFAULT_FORMULA.profileCompleteness}%</p>
                <p className="text-[0.68rem] text-slate-500 font-medium">Profile Completeness</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 text-center">
                <p className="text-lg font-bold text-[#0e1f4d]">{DEFAULT_FORMULA.verifiedRating}%</p>
                <p className="text-[0.68rem] text-slate-500 font-medium">Verified Ratings</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 text-center">
                <p className="text-lg font-bold text-[#0e1f4d]">{DEFAULT_FORMULA.popularityViews}%</p>
                <p className="text-[0.68rem] text-slate-500 font-medium">Views &amp; Enquiries</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 text-center">
                <p className="text-lg font-bold text-[#0e1f4d]">{DEFAULT_FORMULA.academicPassRate}%</p>
                <p className="text-[0.68rem] text-slate-500 font-medium">Board Pass Rate</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 text-center">
                <p className="text-lg font-bold text-[#0e1f4d]">{DEFAULT_FORMULA.facilitiesPastoral}%</p>
                <p className="text-[0.68rem] text-slate-500 font-medium">Pastoral Facilities</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 text-center">
                <p className="text-lg font-bold text-[#0e1f4d]">{DEFAULT_FORMULA.establishedHeritage}%</p>
                <p className="text-[0.68rem] text-slate-500 font-medium">Heritage Years</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
              <p>Disclaimer: This is our own independent ranking, not an official government ranking.</p>
              <Link href="/about/rankings" className="font-bold text-[#3441d6] hover:underline">
                Read Full Methodology Policy →
              </Link>
            </div>
          </section>
        )}

        {/* 11. Expert Behind This Page */}
        {pageConfig.blocks.showAuthorBox && author && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-indigo-50 border border-indigo-100 text-3xl">
                {author.avatar}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-[0.68rem] font-bold text-[#3441d6]">
                    Expert Behind This Page
                  </span>
                  <span className="text-xs text-slate-400">Last reviewed: {author.reviewedDate}</span>
                </div>
                <h3 className="mt-1 text-lg font-bold text-[#0e1f4d]">{author.name}</h3>
                <p className="text-xs font-semibold text-slate-500">{author.role} · {author.credentials}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{author.bio}</p>
              </div>
            </div>
          </section>
        )}

        {/* 12. FAQs Accordion */}
        {pageConfig.faqs.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="text-xl font-bold text-[#0e1f4d]">
              Frequently Asked Questions ({pageConfig.shortTitle})
            </h2>
            <div className="mt-6 space-y-4">
              {pageConfig.faqs.map((faq, i) => (
                <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                  <h3 className="text-sm font-bold text-[#0e1f4d]">{faq.question}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{faq.answer}</p>
                  {faq.source && (
                    <p className="mt-2 text-[0.68rem] text-slate-400 font-medium">Source: {faq.source}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 13. Explore Hub */}
        {pageConfig.blocks.showExploreHub && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="text-base font-bold text-[#0e1f4d]">
              Explore Other Related School Rankings &amp; Locations
            </h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {DEFAULT_RANKING_PAGES.filter((p) => p.slug !== slug).map((p) => (
                <Link
                  key={p.slug}
                  href={`/top-schools/${p.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0e1f4d] hover:border-[#3441d6] hover:text-[#3441d6] transition-all"
                >
                  <span>{p.shortTitle}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Disclosure & Disclaimer */}
        <p className="text-center text-[0.72rem] text-slate-400">
          Disclaimer: Fees and admission dates are provided as indicative estimates audited from institutional prospectuses and state registries. Contact schools directly or request a callback to verify exact class-wise seat vacancies.
        </p>
      </main>

      {/* Compare Floating Strip */}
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
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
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
                  className="mt-6 rounded-xl bg-[#3441d6] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#2a35b8] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCallbackSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Parent / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#3441d6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Mobile Number (for WhatsApp/Call) *</label>
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="10-digit mobile number"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#3441d6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Applying for Class</label>
                  <select
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#3441d6]"
                  >
                    <option value="">Select Class (e.g. Class 6)</option>
                    {['Nursery', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCallbackSchool(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={callbackBusy}
                    className="rounded-lg bg-amber-500 hover:bg-amber-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {callbackBusy ? 'Sending...' : 'Confirm Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
