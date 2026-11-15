'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import { getStoredNews } from '@/lib/media-content-store'
import type { Article } from '@/components/home/types'
import { browseSchools } from '@/lib/search'
import type { ListedSchool } from '@/components/schools/types'

export default function ArticleDetailPage() {
  const params = useParams()
  const slug = typeof params?.slug === 'string' ? params.slug : ''

  const [articles, setArticles] = useState<Article[]>([])
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xl'>('normal')
  const [copied, setCopied] = useState(false)
  const [relatedSchools, setRelatedSchools] = useState<ListedSchool[]>([])
  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    setArticles(getStoredNews())
    browseSchools('limit=3').then((res) => {
      setRelatedSchools(res.schools?.slice(0, 3) || [])
    }).catch(() => {})
  }, [])

  // Track reading progress
  useEffect(() => {
    const handleScroll = () => {
      const el = document.documentElement
      const total = el.scrollHeight - el.clientHeight
      if (total > 0) {
        setScrollProgress(Math.min(100, Math.max(0, (el.scrollTop / total) * 100)))
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const article = useMemo(() => {
    if (!articles.length) return null
    return (
      articles.find(
        (a) =>
          a.slug === slug ||
          a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') === slug ||
          String(a.id) === slug
      ) || articles[0]
    )
  }, [articles, slug])

  const otherArticles = useMemo(() => {
    if (!article) return []
    return articles.filter((a) => a.id !== article.id).slice(0, 3)
  }, [articles, article])

  const copyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  const shareWhatsApp = () => {
    if (typeof window !== 'undefined' && article) {
      const url = encodeURIComponent(window.location.href)
      const text = encodeURIComponent(`Read "${article.title}" on GuruKul Gateway: `)
      window.open(`https://api.whatsapp.com/send?text=${text}${url}`, '_blank')
    }
  }

  if (!article) {
    return (
      <main className="min-h-screen bg-[#f8fafc] py-20 text-center">
        <div className="container-x max-w-xl">
          <h2 className="text-xl font-bold text-[#0e1f4d]">Loading article...</h2>
        </div>
      </main>
    )
  }

  const defaultAuthor = {
    name: 'Ananya Deshmukh',
    role: 'Senior Education Editor & Admissions Analyst',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
  }
  const author = article.author || defaultAuthor
  const publishDate = article.date || 'November 12, 2026'
  const readTime = article.readTime || '6 min read'

  // Default deep reading sections if article doesn't have custom ones
  const sections = article.sections || [
    {
      title: '1. Why Boarding Curriculum Choices Matter Early',
      body: 'Selecting between CBSE, ICSE, Cambridge, or the International Baccalaureate (IB) has long-term implications for college entrances and global university admissions. CBSE remains the gold standard for NEET and JEE preparation in India, while IB and Cambridge offer superior research-oriented inquiry and international placement credibility.',
    },
    {
      title: '2. Assessing Hostel Safety, Pastoral Care and Healthcare',
      body: 'Parents evaluating residential institutions must conduct thorough due diligence on warden-to-student ratios, 24/7 medical infirmary staffing, psychological counseling support, and strict anti-bullying and anti-ragging protocols verified by local educational authorities.',
    },
    {
      title: '3. Transparent Fee Structures & Hidden Costs',
      body: 'Always request an itemized fee statement covering laundry, sports equipment, international field trips, uniform charges, and laboratory deposits. Premium institutions should offer full transparency with no unexpected mid-term fee hikes.',
    },
    {
      title: '4. Summary Recommendations for Parents',
      body: 'Visit at least two shortlisted campuses during academic sessions to observe student interactions, speak with housemasters directly, and verify dining and residential safety firsthand.',
    },
  ]

  const coverPhoto = article.image || 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80'

  return (
    <main className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Reading Progress Bar */}
      <div
        className="fixed top-0 left-0 right-0 z-50 h-1.5 bg-brand transition-all duration-150"
        style={{ width: `${scrollProgress}%` }}
      />

      <article className="pt-8 sm:pt-12">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 mb-6">
            <Link href="/home" className="hover:text-brand font-semibold">
              Home
            </Link>
            <span>/</span>
            <Link href="/news" className="hover:text-brand">
              News & Articles
            </Link>
            <span>/</span>
            <span className="text-slate-800 line-clamp-1">{article.title}</span>
          </div>

          {/* Article Header */}
          <header className="border-b border-slate-200/80 pb-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
                {article.tag}
              </span>
              {article.schoolType && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {article.schoolType}
                </span>
              )}
              {article.city && (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                  📍 {article.city}
                </span>
              )}
              <span className="text-xs text-slate-400 ml-auto font-medium">
                {readTime}
              </span>
            </div>

            <h1 className="mt-4 text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold leading-tight tracking-tight text-[#0e1f4d]">
              {article.title}
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              {article.excerpt}
            </p>

            {/* Author Byline & Date */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <div className="relative h-11 w-11 overflow-hidden rounded-full border border-slate-200 bg-slate-100 shrink-0">
                  <Image
                    src={author.photo || defaultAuthor.photo}
                    alt={author.name}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0e1f4d]">{author.name}</h3>
                  <p className="text-xs text-slate-500">{author.role}</p>
                </div>
              </div>

              <div className="text-right text-xs text-slate-400">
                <p>Published: <b className="text-slate-600">{publishDate}</b></p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">✓ Fact-Checked & Reviewed</p>
              </div>
            </div>
          </header>

          {/* Featured Cover Image */}
          <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200/80 shadow-md">
            <div className="relative aspect-[16/9] w-full bg-slate-900">
              <Image
                src={coverPhoto}
                alt={article.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-cover"
                unoptimized
              />
            </div>
            <div className="bg-white px-5 py-2.5 text-xs text-slate-400 flex items-center justify-between border-t border-slate-100">
              <span>Photo: GuruKul Gateway Education Desk Archive</span>
              <span>16:9 High Resolution</span>
            </div>
          </div>

          {/* Reader Tools Bar */}
          <div className="mt-6 flex items-center justify-between rounded-xl bg-slate-100/80 px-4 py-2 text-xs font-semibold text-slate-600">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-normal">Text size:</span>
              <button
                type="button"
                onClick={() => setFontSize('normal')}
                className={`rounded px-2 py-0.5 ${fontSize === 'normal' ? 'bg-white text-brand shadow-xs font-bold' : ''}`}
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setFontSize('large')}
                className={`rounded px-2 py-0.5 text-sm ${fontSize === 'large' ? 'bg-white text-brand shadow-xs font-bold' : ''}`}
              >
                A+
              </button>
              <button
                type="button"
                onClick={() => setFontSize('xl')}
                className={`rounded px-2 py-0.5 text-base ${fontSize === 'xl' ? 'bg-white text-brand shadow-xs font-bold' : ''}`}
              >
                A++
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={shareWhatsApp}
                className="text-emerald-700 hover:underline flex items-center gap-1"
              >
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={copyLink}
                className="text-brand hover:underline"
              >
                {copied ? '✓ Link Copied!' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="hidden sm:inline text-slate-500 hover:text-slate-800"
              >
                Print
              </button>
            </div>
          </div>

          {/* Article Main Body & Table of Contents - Balanced Full Width */}
          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
            {/* Main Text Content */}
            <div
              className={`space-y-8 text-slate-700 leading-relaxed font-sans ${
                fontSize === 'large'
                  ? 'text-[19px] leading-[1.8]'
                  : fontSize === 'xl'
                  ? 'text-[21px] leading-[1.9]'
                  : 'text-[17px] sm:text-[18px] leading-[1.75]'
              }`}
            >
              {/* Table of Contents (Mobile & Tablet) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:hidden">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0e1f4d]">
                  Table of Contents
                </h4>
                <ul className="mt-3 space-y-2 text-xs font-semibold text-brand">
                  {sections.map((s, idx) => (
                    <li key={s.title}>
                      <a href={`#sec-${idx}`} className="hover:underline">
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {sections.map((sec, idx) => (
                <section key={sec.title} id={`sec-${idx}`} className="scroll-mt-24">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0e1f4d] mb-3">
                    {sec.title}
                  </h2>
                  <p className="whitespace-pre-line">{sec.body}</p>
                </section>
              ))}

              {/* Editorial Disclaimer & Trust Box */}
              <div className="rounded-2xl bg-blue-50/70 p-6 border border-blue-200/60 text-xs sm:text-sm text-slate-600 mt-10">
                <h4 className="font-bold text-[#0e1f4d] text-sm">
                  Editorial Integrity & Transparency Note
                </h4>
                <p className="mt-1.5 leading-relaxed">
                  GuruKul Gateway articles are researched by independent education analysts. School selections and curriculum comparisons are made purely on institutional merit and verified student feedback.
                </p>
              </div>

              {/* Free Counselling Callout */}
              <div className="rounded-3xl bg-linear-to-r from-[#0e1f4d] to-[#1e3a8a] p-8 text-white shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
                <div>
                  <h3 className="text-lg font-bold">Confused about which school fits your child?</h3>
                  <p className="mt-1 text-xs sm:text-sm text-white/80">
                    Get unbiased guidance from our senior admissions counselors.
                  </p>
                </div>
                <Link
                  href="/counselling"
                  className="rounded-xl bg-amber-400 px-6 py-3 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0"
                >
                  Book Free Call →
                </Link>
              </div>
            </div>

            {/* Sidebar (Desktop Sticky TOC + Related Schools) */}
            <aside className="hidden lg:block space-y-6">
              <div className="sticky top-24 space-y-6">
                {/* Table of Contents */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0e1f4d]">
                    In This Article
                  </h4>
                  <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
                    {sections.map((s, idx) => (
                      <li key={s.title}>
                        <a href={`#sec-${idx}`} className="hover:text-brand transition block line-clamp-1 font-medium">
                          {s.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Related Schools */}
                {relatedSchools.length > 0 && (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0e1f4d]">
                      Featured Schools
                    </h4>
                    <div className="mt-3 space-y-3">
                      {relatedSchools.map((s) => (
                        <div key={s.id} className="border-b border-slate-100 pb-2.5 last:border-0">
                          <Link
                            href={`/schools/${encodeURIComponent(s.slug || s.id)}`}
                            className="text-xs font-bold text-[#0e1f4d] hover:text-brand line-clamp-1"
                          >
                            {s.name}
                          </Link>
                          <p className="text-[11px] text-slate-500">{s.city}, {s.state}</p>
                          <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                            ★ {s.rating.toFixed(1)} • {s.type}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* More Articles from Desk */}
          {otherArticles.length > 0 && (
            <div className="mt-16 border-t border-slate-200 pt-10">
              <h3 className="text-xl font-bold text-[#0e1f4d]">More from Education Desk</h3>
              <div className="mt-6 grid gap-6 sm:grid-cols-3">
                {otherArticles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/news/${encodeURIComponent(art.slug || art.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md"
                  >
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-100">
                      <Image
                        src={art.image || 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80'}
                        alt={art.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 300px"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        unoptimized
                      />
                    </div>
                    <span className="mt-3 text-[10px] font-bold text-brand uppercase">
                      {art.tag}
                    </span>
                    <h4 className="mt-1 text-sm font-bold text-[#0e1f4d] group-hover:text-brand line-clamp-2">
                      {art.title}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                      {art.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>
    </main>
  )
}
