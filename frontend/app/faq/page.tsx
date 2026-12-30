'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { DEFAULT_FAQS, getStoredFaqs, logUnansweredFaqQuery, type FaqItem } from '@/lib/site-settings-store'
import { getGgApiOrigin } from '@/lib/listing-guide-defaults'

export default function FaqPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>(() => DEFAULT_FAQS)
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [loggedQueries, setLoggedQueries] = useState<Set<string>>(new Set())
  const logTimerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const local = getStoredFaqs()
    if (local.length > 0) setFaqs(local)
    fetch(`${getGgApiOrigin()}/api/site/faqs`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : []
        if (list.length > 0) setFaqs(list)
      })
      .catch(() => {})
  }, [])

  const categories = useMemo(() => {
    const set = new Set<string>()
    faqs.forEach((f) => {
      if (f.category) set.add(f.category)
    })
    return ['All', ...Array.from(set)]
  }, [faqs])

  // Intelligent Search System: analyzes tokens, question text, answer content, and categories
  const filtered = useMemo(() => {
    const rawQ = query.toLowerCase().trim()
    if (!rawQ) {
      if (activeCategory === 'All') return faqs
      return faqs.filter((f) => f.category === activeCategory)
    }

    const tokens = rawQ.split(/\s+/).filter(Boolean)

    return faqs.filter((f) => {
      const matchCat = activeCategory === 'All' || f.category === activeCategory
      if (!matchCat) return false

      const qText = f.question.toLowerCase()
      const aText = f.answer.toLowerCase()
      const cText = (f.category || '').toLowerCase()

      // Full substring match has highest priority
      if (qText.includes(rawQ) || aText.includes(rawQ) || cText.includes(rawQ)) {
        return true
      }

      // Token-based matching: matches if all tokens or majority of tokens match
      const matchedTokens = tokens.filter(
        (t) => qText.includes(t) || aText.includes(t) || cText.includes(t)
      )
      return matchedTokens.length === tokens.length || (tokens.length > 2 && matchedTokens.length >= 2)
    })
  }, [faqs, activeCategory, query])

  // Automatically record unmatched questions to Super Admin so admins can analyze and add content
  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 3) return

    if (logTimerRef.current) clearTimeout(logTimerRef.current)

    logTimerRef.current = setTimeout(() => {
      if (filtered.length === 0 && !loggedQueries.has(trimmed.toLowerCase())) {
        logUnansweredFaqQuery(trimmed)
        setLoggedQueries((prev) => new Set(prev).add(trimmed.toLowerCase()))
      }
    }, 1200)

    return () => {
      if (logTimerRef.current) clearTimeout(logTimerRef.current)
    }
  }, [query, filtered.length, loggedQueries])

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      {/* Full width container */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Compact Back Button for Previous Page (takes minimal space) */}
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                window.history.back()
              } else {
                window.location.href = '/home'
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer"
            aria-label="Back to previous page"
          >
            <span>← Back</span>
          </button>

          <span className="text-xs font-semibold text-slate-500">
            Frequently Asked Questions
          </span>
        </div>

        {/* Professional Header & Description */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-100">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
                Knowledge Base &amp; FAQ
              </span>
              <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
                Frequently Asked Questions
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
                Clear, verified answers regarding school admissions, fee structures, boarding facilities, curriculum options, and student counselling.
              </p>
            </div>

            <Link
              href="/counselling"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 transition shrink-0"
            >
              <span>Ask a Free Counselor</span>
              <span>→</span>
            </Link>
          </div>

          {/* Smart Search Bar */}
          <div className="mt-6 rounded-2xl bg-slate-50/80 p-3 sm:p-4 border border-slate-200/80">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base text-slate-400">
                🔍
              </span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search answers (e.g. fee payment, board syllabus, direct call, admission cut-offs)..."
                className="w-full rounded-xl bg-white py-3.5 pl-11 pr-20 text-sm text-[#0e1f4d] placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 border border-slate-200 shadow-2xs font-medium"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500 hover:bg-slate-200 transition cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60">
              <span className="text-[0.76rem] font-bold text-slate-500 mr-1">Filter by Topic:</span>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveCategory(c)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    activeCategory === c
                      ? 'bg-[#0e1f4d] text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-[#0e1f4d]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Full Width FAQ Accordion List */}
          <div className="mt-8 space-y-3">
            {filtered.length > 0 ? (
              filtered.map((item) => {
                const isOpen = expandedId === item.id
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200/80 bg-white transition-all duration-200 hover:border-blue-300 shadow-[0_2px_10px_rgba(14,34,80,.02)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      className="flex w-full items-center justify-between p-5 sm:p-6 text-left text-sm sm:text-base font-bold text-[#0e1f4d] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 pr-4">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[11px] font-extrabold text-blue-600">
                          Q
                        </span>
                        <span>{item.question}</span>
                      </div>
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold transition-all duration-200 ${
                          isOpen ? 'bg-[#0e1f4d] text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 bg-slate-50/40 px-5 sm:px-6 pb-6 pt-4">
                        <p className="text-sm sm:text-[0.94rem] leading-relaxed text-slate-700 whitespace-pre-line">
                          {item.answer}
                        </p>
                        <div className="mt-4 flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-200/50">
                          <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                            Topic: {item.category}
                          </span>
                          <span>Verified by GurukulGateway Admissions Desk</span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            ) : (
              /* No Content Found State with Super Admin Auto-Notification */
              <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-8 text-center text-[#0e1f4d]">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-2xl shadow-xs">
                  ❓
                </div>
                <h3 className="mt-4 text-base sm:text-lg font-bold">
                  No direct FAQ found for &ldquo;{query}&rdquo;
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                  We have forwarded this query to our Super Admin and Editorial Team so an official answer can be researched and added to this knowledge base.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/counselling"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
                  >
                    <span>Talk to a Free Admission Counselor</span>
                    <span>→</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setActiveCategory('All')
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Reset Search &amp; View All
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Full Width Still Have Questions CTA Banner (Contact number removed) */}
          <div className="mt-12 rounded-3xl bg-linear-to-r from-[#0e1f4d] via-[#122b68] to-[#1e3a8a] p-8 sm:p-10 text-white shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-1">
              <h3 className="text-lg sm:text-xl font-bold">Still have questions about school admissions?</h3>
              <p className="text-xs sm:text-sm text-slate-200 max-w-xl">
                Speak directly with an education counselor. Objective guidance on fee schedules, hostel security, and board criteria with zero commercial pressure.
              </p>
            </div>
            <div className="flex items-center shrink-0">
              <Link
                href="/counselling"
                className="rounded-xl bg-amber-400 px-6 py-3 text-xs sm:text-sm font-bold text-[#0e1f4d] hover:bg-amber-300 shadow-md transition"
              >
                Book Free Counselling →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
