'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { getStoredFaqs, type FaqItem } from '@/lib/site-settings-store'

export default function FaqPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>([])
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    setFaqs(getStoredFaqs())
  }, [])

  const categories = useMemo(() => {
    const set = new Set<string>()
    faqs.forEach((f) => set.add(f.category))
    return ['All', ...Array.from(set)]
  }, [faqs])

  const filtered = useMemo(() => {
    return faqs.filter((f) => {
      const matchCat = activeCategory === 'All' || f.category === activeCategory
      const q = query.toLowerCase().trim()
      const matchQuery = !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
      return matchCat && matchQuery
    })
  }, [faqs, activeCategory, query])

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16">
      <div className="container-x max-w-4xl">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/home" className="font-semibold text-brand hover:underline">
            ← Home
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-800">Frequently Asked Questions</span>
        </div>

        {/* Page Header */}
        <div className="text-center sm:text-left">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Help & Guidance
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Clear, honest answers about admissions, boarding life, school fees, and counselling support.
          </p>
        </div>

        {/* Search Bar */}
        <div className="mt-8 rounded-2xl bg-white p-3 shadow-[0_4px_20px_rgba(14,34,80,.05)] border border-slate-200/80">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search answers (e.g. fee payment, board syllabus, direct call)..."
              className="w-full rounded-xl bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-brand/30 border border-slate-200/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setActiveCategory(c)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeCategory === c
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* FAQ Accordion List */}
        <div className="mt-8 space-y-3">
          {filtered.length > 0 ? (
            filtered.map((item) => {
              const isOpen = expandedId === item.id
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/80 bg-white transition hover:border-slate-300 shadow-[0_2px_12px_rgba(14,34,80,.03)]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between p-5 text-left text-sm sm:text-base font-bold text-[#0e1f4d]"
                  >
                    <span className="pr-4">{item.question}</span>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 pb-5 pt-3">
                      <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                        {item.answer}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                        <span>Category: {item.category}</span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          ) : (
            <div className="rounded-2xl bg-white p-8 text-center border border-slate-200/70 text-slate-500">
              <p className="text-base font-semibold">No questions matched your search.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setActiveCategory('All')
                }}
                className="mt-2 text-xs font-semibold text-brand hover:underline"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>

        {/* Still Have Questions CTA */}
        <div className="mt-12 rounded-3xl bg-linear-to-r from-[#0e1f4d] to-[#1e3a8a] p-8 text-white shadow-xl text-center sm:text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h3 className="text-lg font-bold">Still have questions about admissions?</h3>
            <p className="mt-1 text-sm text-white/80">
              Speak directly with an education counselor. Free advice with zero sales pressure.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <Link
              href="/counselling"
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition"
            >
              Book Free Counselling →
            </Link>
            <a
              href="tel:+918828912891"
              className="rounded-xl bg-white/10 border border-white/30 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
            >
              Call +91 8828912891
            </a>
          </div>
        </div>
      </div>
    </main>
  )
}
