'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { getStoredNews } from '@/lib/media-content-store'
import type { Article, SchoolType } from '@/components/home/types'

const CATEGORIES = ['All', 'Admissions', 'Boarding Life', 'Curriculum', 'Fee Guides', 'Campus Safety']

export default function NewsIndexPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [activeCategory, setActiveCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<SchoolType | 'All'>('All')

  useEffect(() => {
    setArticles(getStoredNews())
  }, [])

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      const matchCat = activeCategory === 'All' || a.tag.toLowerCase().includes(activeCategory.toLowerCase())
      const matchType = selectedType === 'All' || !a.schoolType || a.schoolType === selectedType
      const q = searchQuery.toLowerCase().trim()
      const matchSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        (a.city && a.city.toLowerCase().includes(q))
      return matchCat && matchType && matchSearch
    })
  }, [articles, activeCategory, selectedType, searchQuery])

  const featured = filtered[0] || articles[0]
  const rest = filtered.length > 1 ? filtered.slice(1) : filtered

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16 w-full">
      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link href="/home" className="font-semibold text-brand hover:underline">
              ← Home
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-800">Education Desk & Articles</span>
          </div>

          <Link
            href="/explore-schools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            ← Back to Schools
          </Link>
        </div>

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
              Education Desk
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
              School Insights, News & Guidance
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              In-depth research, syllabus breakdowns, boarding checklists, and admission circulars published by our education analysts.
            </p>
          </div>

          {/* Search Bar */}
          <div className="w-full md:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles or city..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 shadow-xs"
            />
          </div>
        </div>

        {/* Category Filters */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-200/60 pb-4">
          <span className="text-xs font-bold text-slate-500 mr-2">Categories:</span>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCategory(c)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeCategory === c
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {c}
            </button>
          ))}

          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">School Type:</span>
            {(['All', 'Boarding School', 'Day School', 'Play School'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  selectedType === t
                    ? 'bg-[#0e1f4d] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Large Featured Article at Top */}
        {featured && (
          <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(14,34,80,.06)]">
            <div className="grid md:grid-cols-2">
              <div className="relative aspect-[16/10] md:aspect-auto w-full bg-slate-900 min-h-[260px]">
                <Image
                  src={featured.image || 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1000&q=80'}
                  alt={featured.title}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 600px"
                  className="object-cover"
                  unoptimized
                />
                <span className="absolute left-4 top-4 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shadow-md">
                  ★ Featured Story
                </span>
              </div>
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-bold text-brand">
                      {featured.tag}
                    </span>
                    <span>•</span>
                    <span>{featured.readTime || '6 min read'}</span>
                    {featured.city && (
                      <>
                        <span>•</span>
                        <span className="font-semibold text-slate-600">📍 {featured.city}</span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-4 text-xl sm:text-2xl lg:text-3xl font-extrabold leading-snug text-[#0e1f4d]">
                    <Link
                      href={`/news/${encodeURIComponent(featured.slug || featured.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                      className="hover:text-brand transition"
                    >
                      {featured.title}
                    </Link>
                  </h2>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {featured.excerpt}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    By {featured.author?.name || 'Education Desk'}
                  </span>
                  <Link
                    href={`/news/${encodeURIComponent(featured.slug || featured.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                    className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand/90 transition shadow-sm"
                  >
                    Read Full Article →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Card Grid */}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((art) => (
            <article
              key={art.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-[0_4px_18px_rgba(14,34,80,.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(14,34,80,.1)]"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <Image
                    src={art.image || 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80'}
                    alt={art.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 360px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    unoptimized
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-brand shadow-xs">
                      {art.tag}
                    </span>
                    {art.schoolType && (
                      <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                        {art.schoolType}
                      </span>
                    )}
                  </div>
                  {art.city && (
                    <span className="absolute bottom-3 left-3 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      📍 {art.city}
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                    <span>{art.date || 'Nov 2026'}</span>
                    <span>{art.readTime || '5 min read'}</span>
                  </div>

                  <h3 className="mt-2 text-base font-bold text-[#0e1f4d] group-hover:text-brand transition line-clamp-2 leading-snug">
                    <Link href={`/news/${encodeURIComponent(art.slug || art.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}>
                      {art.title}
                    </Link>
                  </h3>

                  <p className="mt-2 text-xs leading-relaxed text-slate-500 line-clamp-2">
                    {art.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-slate-100 text-xs">
                <span className="text-slate-400 font-medium">
                  {art.author?.name || 'Education Desk'}
                </span>
                <Link
                  href={`/news/${encodeURIComponent(art.slug || art.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                  className="font-bold text-brand hover:underline"
                >
                  Read story →
                </Link>
              </div>
            </article>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="rounded-2xl bg-white p-12 text-center border border-slate-200 mt-8 text-slate-500">
            <p className="text-base font-bold">No articles matched your criteria.</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All')
                setSelectedType('All')
                setSearchQuery('')
              }}
              className="mt-3 text-xs font-bold text-brand hover:underline"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
