'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import SmartBackButton from '@/components/ui/SmartBackButton'
import { formatIstDateShort, type BlogCategory, type BlogPost } from '@/lib/blog-types'
import { getStoredBlogPosts } from '@/lib/blog-client-store'

const RAW_API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? 'https://gurukul-backend-tgj8.onrender.com/api'
    : process.env.NODE_ENV === 'production'
      ? 'https://gurukul-backend-tgj8.onrender.com/api'
      : 'http://localhost:8000/api')
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const API_URL = RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`

export default function BlogsHomePage() {
  const [posts, setPosts] = useState<BlogPost[]>(() => getStoredBlogPosts())
  const [categories, setCategories] = useState<BlogCategory[]>([
    { id: 'cat-boarding', name: 'Boarding Schools', slug: 'boarding-schools' },
    { id: 'cat-fees', name: 'Fees & Budgeting', slug: 'fees-and-budgeting' },
    { id: 'cat-admissions', name: 'Admissions & Dates', slug: 'admissions-and-dates' },
    { id: 'cat-curriculum', name: 'Curriculum Comparisons', slug: 'curriculum-comparisons' },
  ])
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    const qs = new URLSearchParams({ page: String(page), limit: '10' })
    if (activeCategory !== 'All') qs.set('category', activeCategory)
    if (search.trim()) qs.set('q', search.trim())

    fetch(`${API_URL}/blogs?${qs.toString()}&_t=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body && Array.isArray(body.data) && body.data.length > 0) {
          setPosts(body.data as BlogPost[])
          if (Array.isArray(body.categories) && body.categories.length > 0) setCategories(body.categories)
          setTotalPages(body.meta?.pages ?? 1)
        } else {
          // Fallback to local stored posts
          const local = getStoredBlogPosts()
          const filtered = local.filter((p) => {
            const matchesCat = activeCategory === 'All' || p.categoryId === activeCategory
            const matchesQ =
              !search.trim() ||
              p.title.toLowerCase().includes(search.toLowerCase()) ||
              p.excerpt.toLowerCase().includes(search.toLowerCase())
            return matchesCat && matchesQ
          })
          setPosts(filtered)
        }
      })
      .catch(() => {
        const local = getStoredBlogPosts()
        setPosts(local)
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [activeCategory, search, page])

  const featured = page === 1 && !search.trim() ? posts[0] : null
  const gridPosts = featured ? posts.slice(1) : posts

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Hero Banner */}
      <section className="bg-linear-to-b from-[#0e1f4d] to-[#122456] py-12 text-white md:py-16 w-full">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <SmartBackButton variant="dark" fallbackHref="/home" />
            <div className="flex items-center gap-2">
              <Link
                href="/super-admin/news-desk"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white/90 hover:bg-white/20 transition"
              >
                ⚙️ Manage in Super Admin
              </Link>
              <Link
                href="/blogs/rss.xml"
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-white/20 transition"
              >
                RSS Feed
              </Link>
              <Link
                href="/top-schools"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white/90 hover:bg-white/20 transition"
              >
                Top Ranked Schools →
              </Link>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
            <span>✍️</span>
            The GurukulGateway Blog
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
            Parenting Insights, Fee Guides &amp; School Selection Advice
          </h1>
          <p className="mt-3 max-w-3xl text-base text-slate-300 sm:text-lg leading-relaxed">
            Researched articles, boarding school fee guides, curriculum comparisons, and admission timelines curated by the GurukulGateway editorial team.
          </p>
        </div>
      </section>

      <main className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-10 space-y-8">
        {/* Category Chips + Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All')
                setPage(1)
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeCategory === 'All'
                  ? 'bg-[#3441d6] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id)
                  setPage(1)
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-[#3441d6] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search guides & blogs…"
            className="w-full sm:w-64 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#3441d6] focus:outline-none"
          />
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-base font-bold text-[#0e1f4d]">No live blog posts match your search yet</p>
            <p className="mt-1 text-xs text-slate-500">Try clearing your category filter or search query.</p>
          </div>
        ) : (
          <>
            {/* Featured Post */}
            {featured && (
              <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition">
                <div className="grid lg:grid-cols-2">
                  <div className="relative min-h-[260px] bg-slate-100">
                    {featured.coverImage?.url ? (
                      <img
                        src={
                          featured.coverImage.url.startsWith('/blog-images/')
                            ? 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80'
                            : featured.coverImage.url
                        }
                        alt={featured.coverImage.alt || featured.title}
                        onError={(e) => {
                          e.currentTarget.src =
                            'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80'
                        }}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[#0e1f4d] text-white font-extrabold text-xl p-8 text-center">
                        {featured.title}
                      </div>
                    )}
                  </div>
                  <div className="p-6 sm:p-8 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-indigo-50 px-3 py-0.5 font-bold text-[#3441d6]">
                          Featured · {featured.categoryName}
                        </span>
                        {featured.showDate !== false && (
                          <span className="text-slate-400">
                            {formatIstDateShort(featured.displayDate || featured.publishedAt || featured.goLiveAt)}
                          </span>
                        )}
                        {featured.showReadingTime !== false && (
                          <span className="text-slate-400">· {featured.readingMinutes} min read</span>
                        )}
                      </div>
                      <h2 className="mt-3 text-2xl font-extrabold text-[#0e1f4d] leading-snug">
                        <Link href={`/blogs/${encodeURIComponent(featured.slug)}`} className="hover:text-[#3441d6]">
                          {featured.title}
                        </Link>
                      </h2>
                      <p className="mt-3 text-sm text-slate-600 leading-relaxed">{featured.excerpt}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                      <span className="font-semibold text-slate-700">By {featured.authorName}</span>
                      <Link
                        href={`/blogs/${encodeURIComponent(featured.slug)}`}
                        className="font-bold text-[#3441d6] hover:underline"
                      >
                        Read full article →
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* Posts Grid */}
            {gridPosts.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {gridPosts.map((p) => (
                  <article
                    key={p.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition flex flex-col"
                  >
                    <Link href={`/blogs/${encodeURIComponent(p.slug)}`} className="block h-44 bg-slate-100 overflow-hidden">
                      {p.coverImage?.url ? (
                        <img
                          src={
                            p.coverImage.url.startsWith('/blog-images/')
                              ? 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80'
                              : p.coverImage.url
                          }
                          alt={p.coverImage.alt || p.title}
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80'
                          }}
                          className="h-full w-full object-cover transition duration-300 hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-[#0e1f4d] text-white font-bold text-sm p-4 text-center">
                          {p.categoryName}
                        </div>
                      )}
                    </Link>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-[#3441d6]">{p.categoryName}</span>
                          <span>{formatIstDateShort(p.publishedAt || p.goLiveAt)}</span>
                          <span>· {p.readingMinutes} min</span>
                        </div>
                        <h3 className="mt-2 text-base font-extrabold text-[#0e1f4d] leading-snug">
                          <Link href={`/blogs/${encodeURIComponent(p.slug)}`} className="hover:text-[#3441d6]">
                            {p.title}
                          </Link>
                        </h3>
                        <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">{p.excerpt}</p>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="text-slate-500 font-medium">{p.authorName}</span>
                        <Link
                          href={`/blogs/${encodeURIComponent(p.slug)}`}
                          className="font-bold text-[#3441d6] hover:underline"
                        >
                          Read →
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-4 text-xs">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-bold disabled:opacity-40 cursor-pointer"
                >
                  ← Previous
                </button>
                <span className="font-bold text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-bold disabled:opacity-40 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
