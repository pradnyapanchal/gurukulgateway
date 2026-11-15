'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { getStoredNews } from '@/lib/media-content-store'
import type { Article } from '@/components/home/types'

const BLOG_TOPICS = ['All', 'Curriculum Comparisons', 'Parenting & Life', 'Fee & Budgeting', 'Admissions Advice']

export default function BlogsIndexPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [activeTopic, setActiveTopic] = useState('All')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setArticles(getStoredNews())
  }, [])

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      const matchTopic = activeTopic === 'All' || a.tag.toLowerCase().includes(activeTopic.toLowerCase())
      const q = search.toLowerCase().trim()
      const matchSearch = !q || a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q)
      return matchTopic && matchSearch
    })
  }, [articles, activeTopic, search])

  const featured = filtered[0] || articles[0]
  const list = filtered.length > 1 ? filtered.slice(1) : filtered

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Hero Banner */}
      <section className="bg-linear-to-b from-[#0e1f4d] to-[#122456] py-12 text-white md:py-16 w-full">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
          <div className="mb-6 flex items-center justify-between gap-4">
            <Link
              href="/home"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white/90 hover:bg-white/20 transition backdrop-blur-xs"
            >
              ← Back to Home
            </Link>
            <Link
              href="/explore-schools"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white/90 hover:bg-white/20 transition backdrop-blur-xs"
            >
              Explore Schools →
            </Link>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
            <span>✍️</span>
            The Gurukul Gateway Blog
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
            Parenting Insights &amp; School Selection Guides
          </h1>
          <p className="mt-3 max-w-3xl text-base text-slate-300 sm:text-lg leading-relaxed">
            Unbiased articles, curriculum deep-dives, and financial advice written by seasoned educational counsellors to help you choose with confidence.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-10">
        {/* Filters and Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            {BLOG_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setActiveTopic(topic)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  activeTopic === topic
                    ? 'bg-[#3441d6] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {topic}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guides & blogs..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#3441d6] focus:outline-none focus:ring-2 focus:ring-[#3441d6]/10"
            />
          </div>
        </div>

        {/* Featured Blog Card */}
        {featured && (
          <article className="mt-8 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition-all hover:shadow-md">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="relative aspect-[16/10] lg:aspect-auto">
                <Image
                  src={featured.image || '/blog1.jpg'}
                  alt={featured.title}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:py-10">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#3441d6]">
                      {featured.tag}
                    </span>
                    <span className="text-xs text-slate-400">
                      {featured.readTime || '5 min read'}
                    </span>
                  </div>
                  <h2 className="mt-4 text-xl sm:text-2xl font-extrabold text-[#0e1f4d] leading-snug">
                    <Link href={`/news/${featured.slug}`} className="hover:text-[#3441d6] transition-colors">
                      {featured.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {featured.excerpt}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-8 w-8 place-items-center rounded-full bg-[#0e1f4d] text-xs font-bold text-white">
                      {(typeof featured.author === 'object' ? featured.author.name : (featured.author || 'GG')).charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0e1f4d]">
                        {typeof featured.author === 'object' ? featured.author.name : (featured.author || 'Academic Editorial Desk')}
                      </p>
                      <p className="text-[0.7rem] text-slate-400">{featured.date || 'November 2026'}</p>
                    </div>
                  </div>
                  <Link
                    href={`/news/${featured.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#3441d6] hover:underline"
                  >
                    Read Guide →
                  </Link>
                </div>
              </div>
            </div>
          </article>
        )}

        {/* Blog Grid */}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((post) => (
            <article
              key={post.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <Image
                    src={post.image || '/blog2.jpg'}
                    alt={post.title}
                    fill
                    className="object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[0.68rem] font-bold text-[#0e1f4d] shadow-xs backdrop-blur-xs">
                    {post.tag}
                  </span>
                </div>
                <div className="p-5">
                  <span className="text-[0.72rem] font-medium text-slate-400">{post.readTime || '4 min read'}</span>
                  <h3 className="mt-1.5 text-base font-bold text-[#0e1f4d] leading-snug hover:text-[#3441d6]">
                    <Link href={`/news/${post.slug}`}>
                      {post.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
                <span className="text-slate-400 text-[0.72rem]">{post.date || 'Nov 2026'}</span>
                <Link href={`/news/${post.slug}`} className="font-semibold text-[#3441d6] hover:underline">
                  Read article →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
