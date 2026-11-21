'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import {
  DEFAULT_ABOUT_BESIDE_FAQ,
  getAboutBesideFaqContent,
  getStoredFaqs,
  type AboutBesideFaqContent,
} from '@/lib/site-settings-store'
import { FAQS } from './data'
import SectionHeading from './SectionHeading'

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? 'https://gurukul-backend-0scx.onrender.com/api'
    : process.env.NODE_ENV === 'production'
      ? 'https://gurukul-backend-0scx.onrender.com/api'
      : 'http://localhost:8000/api')
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-0scx.onrender.com')
  .replace(/\/+$/, '')

export default function AboutFaq() {
  const uid = useId()
  const [open, setOpen] = useState<number | null>(0)
  const [isExpandedAbout, setIsExpandedAbout] = useState(false)
  const [showAllFaqs, setShowAllFaqs] = useState(false)
  const [about, setAbout] = useState<AboutBesideFaqContent>(DEFAULT_ABOUT_BESIDE_FAQ)
  const [faqList, setFaqList] = useState<Array<{ question: string; answer: string; category?: string }>>(() => [...FAQS])

  const INITIAL_FAQ_COUNT = 4
  const visibleFaqs = showAllFaqs ? faqList : faqList.slice(0, INITIAL_FAQ_COUNT)
  const hasMoreFaqs = faqList.length > INITIAL_FAQ_COUNT

  useEffect(() => {
    // 1. Instant local fallback
    setAbout(getAboutBesideFaqContent())
    const stored = getStoredFaqs()
    if (stored && stored.length > 0) {
      setFaqList(stored.map((f) => ({ question: f.question, answer: f.answer, category: f.category })))
    }

    // 2. Live DB override from Super Admin -> FAQs (/api/site/faqs)
    fetch(`${API_URL}/site/faqs`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (!body?.data) return
        if (body.data.about && body.data.about.title) {
          setAbout(body.data.about)
        }
        if (Array.isArray(body.data.faqs) && body.data.faqs.length > 0) {
          setFaqList(body.data.faqs)
        }
      })
      .catch(() => {})
  }, [])

  const hasExtraAbout = Boolean(about.p2 || about.p3 || (about.p1 && about.p1.length > 220))

  return (
    <section id="faq" className="w-full bg-linear-to-b from-white via-[#f8faff] to-white py-12 sm:py-16 lg:py-20 border-t border-slate-100">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Column: About Section - Clean typography without enclosing box/card */}
          <div
            id="about"
            className={`${faqList.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} flex flex-col justify-start py-1`}
          >
            <div>
              <SectionHeading eyebrow={about.eyebrow} title={about.title} tight />
              
              <div className="mt-5 space-y-3 text-sm sm:text-[0.92rem] leading-relaxed text-slate-600">
                {about.p1 && (
                  <p className={!isExpandedAbout && !about.p2 && about.p1.length > 220 ? 'line-clamp-4' : ''}>
                    {about.p1}
                  </p>
                )}

                {/* Collapsible extra paragraphs if updated from Super Admin */}
                {isExpandedAbout ? (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    {about.p2 && <p>{about.p2}</p>}
                    {about.p3 && <p>{about.p3}</p>}
                  </div>
                ) : (
                  about.p2 && (
                    <p className="line-clamp-2 text-slate-500 text-xs sm:text-[0.88rem]">
                      {about.p2}
                    </p>
                  )
                )}
              </div>

              {/* Minimalist Read More / Read Less Toggle */}
              {hasExtraAbout && (
                <button
                  type="button"
                  onClick={() => setIsExpandedAbout((prev) => !prev)}
                  className="mt-3 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#3441d6] hover:bg-blue-50 transition cursor-pointer"
                >
                  <span>{isExpandedAbout ? 'Read less ↑' : 'Read more ↓'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Frequently Asked Questions */}
          {faqList.length > 0 && (
            <div className="lg:col-span-7 w-full flex flex-col space-y-4">
              <div className="mb-2">
                <SectionHeading eyebrow="FAQ" title="Frequently asked questions" tight />
              </div>

              <ul className="space-y-3">
                {visibleFaqs.map((item, i) => {
                  const isOpen = open === i
                  const panelId = `${uid}-panel-${i}`
                  return (
                    <li
                      key={`${item.question}-${i}`}
                      className={`rounded-2xl border bg-white transition-all duration-200 ${
                        isOpen
                          ? 'border-[#3441d6]/40 shadow-[0_10px_28px_rgba(52,65,214,.08)]'
                          : 'border-slate-200 hover:border-[#3441d6]/30 shadow-2xs'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpen(isOpen ? null : i)}
                        className="group flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-4.5 text-left text-sm sm:text-[0.95rem] font-bold text-[#0e1f4d] transition-colors hover:text-[#3441d6] cursor-pointer"
                      >
                        <span className="min-w-0 leading-snug">{item.question}</span>
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-base font-semibold leading-none transition-all duration-200 ${
                            isOpen
                              ? 'bg-[#3441d6] text-white rotate-45'
                              : 'bg-blue-50 text-[#3441d6] group-hover:bg-blue-100'
                          }`}
                          aria-hidden="true"
                        >
                          +
                        </span>
                      </button>
                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div id={panelId} role="region" className="overflow-hidden">
                          <p className="border-t border-slate-100 px-5 py-4 sm:px-6 text-xs sm:text-sm leading-relaxed text-slate-600">
                            {item.answer}
                          </p>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                {hasMoreFaqs ? (
                  <button
                    type="button"
                    onClick={() => setShowAllFaqs(!showAllFaqs)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2 text-xs font-bold text-[#3441d6] hover:bg-blue-100 transition cursor-pointer shadow-2xs"
                  >
                    <span>{showAllFaqs ? 'Show Less FAQs ↑' : `View More FAQs (${faqList.length - INITIAL_FAQ_COUNT} more) ↓`}</span>
                  </button>
                ) : <div />}

                <Link
                  href="/faq"
                  className="text-xs font-semibold text-[#3441d6] hover:underline"
                >
                  Visit Full FAQ Library →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
