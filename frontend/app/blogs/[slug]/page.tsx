import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import SmartBackButton from '@/components/ui/SmartBackButton'
import { SERVER_API_URL, SITE_URL } from '@/lib/seo'
import { formatIstDateShort, type BlogPost } from '@/lib/blog-types'
import { DEFAULT_SEED_BLOGS } from '@/lib/blog-client-store'
import { BlogShareBar, BlogToc, BlogAdminQuickEdit } from '@/components/blog/BlogInteractiveComponents'

type Params = Promise<{ slug: string }>
type Query = Promise<Record<string, string | string[] | undefined>>

async function fetchBlog(slug: string, previewToken?: string): Promise<{ post?: BlogPost; redirectTo?: string } | null> {
  const qs = previewToken ? `?preview=${encodeURIComponent(previewToken)}` : ''
  try {
    const res = await fetch(`${SERVER_API_URL}/blogs/${encodeURIComponent(slug)}${qs}`, {
      next: previewToken ? { revalidate: 0 } : { revalidate: 30 },
      signal: AbortSignal.timeout(6000),
    })
    if (res.ok) {
      const body = (await res.json()) as { data?: BlogPost & { redirectTo?: string } }
      if (body?.data?.redirectTo) return { redirectTo: body.data.redirectTo }
      if (body?.data) return { post: body.data }
    }
  } catch {}

  // Fallback to static seed data if backend is offline or during SSR
  const cleanSlug = decodeURIComponent(slug).toLowerCase().trim()
  const fallback = DEFAULT_SEED_BLOGS.find(
    (b) => b.slug.toLowerCase().trim() === cleanSlug || b.id.toLowerCase() === cleanSlug
  )
  if (fallback) return { post: fallback }

  return null
}

/** Extract H2/H3 headings from HTML for automatic Table of Contents and inject anchor IDs. */
function buildTocAndBody(html: string): { toc: Array<{ id: string; text: string; level: number }>; htmlWithIds: string } {
  const toc: Array<{ id: string; text: string; level: number }> = []
  let idx = 0
  const htmlWithIds = (html || '').replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi, (_m, tag, attrs, inner) => {
    const plain = inner.replace(/<[^>]+>/g, '').trim()
    const id = `sec-${++idx}-${plain.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
    toc.push({ id, text: plain, level: tag.toLowerCase() === 'h2' ? 2 : 3 })
    return `<${tag}${attrs} id="${id}">${inner}</${tag}>`
  })
  return { toc, htmlWithIds }
}

export async function generateMetadata({
  params,
  searchParams,
}: Readonly<{ params: Params; searchParams: Query }>): Promise<Metadata> {
  const { slug } = await params
  const sp = await searchParams
  const preview = typeof sp['preview'] === 'string' ? sp['preview'] : undefined
  const res = await fetchBlog(slug, preview)
  if (!res?.post) return { title: 'Article Not Found | GurukulGateway' }
  const post = res.post
  const title = post.seo?.metaTitle || `${post.title} | GurukulGateway Blog`
  const description = post.seo?.metaDescription || post.excerpt || post.title
  const canonical = post.seo?.canonicalUrl || `${SITE_URL.replace(/\/+$/, '')}/blogs/${encodeURIComponent(post.slug)}`
  const ogImg = post.socialImage?.url || post.coverImage?.url

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: post.isPreview || post.seo?.noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'article',
      publishedTime: post.publishedAt || post.goLiveAt || undefined,
      modifiedTime: post.updatedAt || undefined,
      ...(ogImg ? { images: [{ url: ogImg, alt: post.coverImage?.alt || post.title }] } : {}),
    },
  }
}

export default async function BlogArticlePage({
  params,
  searchParams,
}: Readonly<{ params: Params; searchParams: Query }>) {
  const { slug } = await params
  const sp = await searchParams
  const preview = typeof sp['preview'] === 'string' ? sp['preview'] : undefined

  const res = await fetchBlog(slug, preview)
  if (res?.redirectTo) {
    permanentRedirect(`/blogs/${encodeURIComponent(res.redirectTo)}`)
  }
  if (!res?.post) notFound()

  const post = res.post
  const { toc, htmlWithIds } = buildTocAndBody(post.body)
  const shownDate = post.publishedAt || post.goLiveAt || post.createdAt
  const showUpdated = Boolean(post.updatedAt && shownDate && post.updatedAt.slice(0, 10) !== shownDate.slice(0, 10))
  const canonical = `${SITE_URL.replace(/\/+$/, '')}/blogs/${encodeURIComponent(post.slug)}`

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seo?.metaDescription || post.excerpt,
    image: post.coverImage?.url || undefined,
    datePublished: shownDate,
    dateModified: post.updatedAt || shownDate,
    author: { '@type': 'Person', name: post.authorName || 'GurukulGateway Editorial Team' },
    publisher: { '@type': 'Organization', name: 'GurukulGateway' },
    mainEntityOfPage: canonical,
  }

  const faqSchema =
    post.faqs && post.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: post.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }
      : null

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24 w-full">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}

      {post.isPreview && (
        <div className="bg-amber-500 text-white text-center py-2 px-4 text-xs font-extrabold shadow-sm">
          PRIVATE PREVIEW MODE — This draft/scheduled post is NOT visible to public visitors yet.
        </div>
      )}

      {/* Full-Width Header Hero Banner */}
      <header className="relative overflow-hidden bg-linear-to-b from-[#0b1f4d] via-[#10275c] to-[#0a1638] text-white py-12 md:py-16 w-full shadow-md">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />

        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <SmartBackButton variant="dark" fallbackHref="/blogs" />
              <span className="text-white/30">|</span>
              <Link href="/home" className="hover:text-white transition">Home</Link>
              <span>›</span>
              <Link href="/blogs" className="hover:text-white transition">Blog</Link>
              <span>›</span>
              <span className="text-amber-300 font-semibold">{post.categoryName}</span>
            </nav>

            {/* Quick Super Admin Direct Link */}
            <BlogAdminQuickEdit postSlug={post.slug} postId={post.id} />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/15 backdrop-blur-xs px-3.5 py-1 text-xs font-semibold text-amber-300">
            <span>✍️</span>
            <span>{post.categoryName || 'Education Guide'}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight text-white max-w-5xl">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-sm sm:text-base md:text-lg text-slate-200 max-w-4xl leading-relaxed font-normal">
              {post.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-3 border-t border-white/15">
            <span className="flex items-center gap-1.5 font-bold text-white">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              By {post.authorName || 'GurukulGateway Editorial Team'}
            </span>
            {post.showDate !== false && (
              <>
                <span>•</span>
                <span>Published: {formatIstDateShort(shownDate)}</span>
                {showUpdated && (
                  <>
                    <span>•</span>
                    <span className="text-amber-300 font-semibold">Updated: {formatIstDateShort(post.updatedAt)}</span>
                  </>
                )}
              </>
            )}
            {post.showReadingTime !== false && (
              <>
                <span>•</span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-blue-200">
                  ⏱ {post.readingMinutes || 2} min read
                </span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Full-Width Main Content Grid */}
      <main className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mt-8 grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px] 2xl:grid-cols-[1fr_400px]">
        {/* Main Article Column */}
        <article className="space-y-8 min-w-0">
          {/* Cover Image */}
          {post.coverImage?.url && (
            <figure className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-md">
              <img
                src={
                  post.coverImage.url.startsWith('/blog-images/')
                    ? 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80'
                    : post.coverImage.url
                }
                alt={post.coverImage.alt || post.title}
                onError={(e) => {
                  e.currentTarget.src =
                    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80'
                }}
                className="w-full aspect-[21/9] sm:aspect-[2.4/1] max-h-[500px] object-cover transition duration-300 hover:scale-[1.01]"
              />
              {post.coverImage.alt && (
                <figcaption className="px-5 py-2.5 text-xs text-slate-500 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
                  <span>{post.coverImage.alt}</span>
                  <span className="text-[11px] text-slate-400">GurukulGateway Editorial</span>
                </figcaption>
              )}
            </figure>
          )}

          {/* Interactive Share Bar */}
          <BlogShareBar title={post.title} url={canonical} />

          {/* Rich Article Body (Full Width with Enhanced Typography) */}
          <div
            className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-xs prose prose-slate max-w-none prose-headings:text-[#0e1f4d] prose-headings:font-extrabold prose-h2:text-2xl prose-h2:border-l-4 prose-h2:border-[#3441d6] prose-h2:pl-4 prose-h2:mt-8 prose-h3:text-lg prose-h3:text-[#1e3a8a] prose-a:text-[#3441d6] prose-a:font-semibold prose-a:underline hover:prose-a:text-amber-600 prose-blockquote:border-l-4 prose-blockquote:border-amber-400 prose-blockquote:bg-amber-50/60 prose-blockquote:p-4 prose-blockquote:rounded-r-2xl prose-blockquote:text-slate-700 prose-table:w-full prose-table:border-collapse prose-th:bg-slate-50 prose-th:p-3.5 prose-th:text-xs prose-th:font-extrabold prose-th:text-[#0e1f4d] prose-th:border-b prose-th:border-slate-200 prose-td:p-3.5 prose-td:text-xs prose-td:border-b prose-td:border-slate-100"
            dangerouslySetInnerHTML={{ __html: htmlWithIds }}
          />

          {/* Frequently Asked Questions */}
          {post.faqs && post.faqs.length > 0 && (
            <section className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">Admissions FAQ</span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e1f4d]">
                    Frequently Asked Questions
                  </h2>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#3441d6]">
                  {post.faqs.length} Answers
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {post.faqs.map((f, i) => (
                  <div key={i} className="py-4 first:pt-0 last:pb-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#0e1f4d] flex items-start gap-2.5">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-black text-[#3441d6]">
                        Q{i + 1}
                      </span>
                      <span>{f.question}</span>
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed pl-8">
                      {f.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs rounded-2xl border border-slate-200 bg-white p-4">
              <span className="font-bold text-slate-500 mr-1">Topic Tags:</span>
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700 hover:border-[#3441d6] hover:bg-blue-50 hover:text-[#3441d6] transition cursor-pointer"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* End-of-Post Guidance CTA Banner */}
          <section className="rounded-3xl bg-linear-to-r from-[#0b1f4d] via-[#122b68] to-[#1d3984] p-8 text-white shadow-lg space-y-4">
            <span className="inline-block rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-black text-[#0e1f4d] uppercase tracking-wider">
              100% Free Neutral Guidance
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              Need Personalised Help Shortlisting Boarding Schools?
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 max-w-3xl leading-relaxed">
              Compare verified fees, hostel facilities, student-teacher ratios, and authentic parent reviews—or schedule a 1-on-1 session with our senior education counsellors with zero agent commissions.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/counselling"
                className="rounded-xl bg-amber-400 px-6 py-3 text-xs font-extrabold text-[#0e1f4d] hover:bg-amber-300 transition shadow-sm"
              >
                Book Free Parent Counselling →
              </Link>
              <Link
                href="/compare"
                className="rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-xs font-bold text-white hover:bg-white/20 transition backdrop-blur-xs"
              >
                Compare Schools Side-by-Side
              </Link>
              <Link
                href="/top-schools"
                className="rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-xs font-bold text-white hover:bg-white/20 transition backdrop-blur-xs"
              >
                Top Ranked Schools Directory
              </Link>
            </div>
          </section>

          {/* Related Guides Grid */}
          {post.relatedPosts && post.relatedPosts.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#0e1f4d]">Related Parent Guides &amp; Articles</h2>
                <Link href="/blogs" className="text-xs font-bold text-[#3441d6] hover:underline">
                  View All Articles →
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {post.relatedPosts.map((rp) => (
                  <Link
                    key={rp.id}
                    href={`/blogs/${encodeURIComponent(rp.slug)}`}
                    className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:border-[#3441d6]/50 hover:shadow-md transition flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className="text-[10px] font-bold text-[#3441d6] uppercase tracking-wider">
                        {rp.categoryName}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-[#0e1f4d] group-hover:text-[#3441d6] transition line-clamp-2">
                        {rp.title}
                      </h3>
                      {rp.excerpt && (
                        <p className="mt-1 text-xs text-slate-500 line-clamp-2 font-normal">
                          {rp.excerpt}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                      <span>{formatIstDateShort(rp.publishedAt || rp.goLiveAt || rp.createdAt)}</span>
                      <span className="text-[#3441d6] font-bold group-hover:translate-x-0.5 transition-transform">
                        Read →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Sticky Sidebar: Table of Contents + Related Schools + Curated Directories */}
        <aside className="space-y-6 lg:sticky lg:top-24 h-fit">
          {/* Table of Contents */}
          <BlogToc toc={toc} />

          {/* Related Schools Card List */}
          {post.relatedSchools && post.relatedSchools.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="font-extrabold uppercase tracking-wider text-slate-500 text-[11px] flex items-center gap-1.5">
                  <span>🏫</span> Related Schools
                </h2>
                <Link href="/top-schools" className="text-[11px] font-bold text-[#3441d6] hover:underline">
                  View All
                </Link>
              </div>

              <div className="space-y-3">
                {post.relatedSchools.map((s) => (
                  <Link
                    key={s.id}
                    href={`/schools/${encodeURIComponent(s.slug)}`}
                    className="group block rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:border-[#3441d6]/50 hover:bg-white hover:shadow-xs transition"
                  >
                    <div className="font-bold text-[#0e1f4d] group-hover:text-[#3441d6] transition line-clamp-1">
                      {s.name}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                      <span>{s.city}, {s.state}</span>
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                        {s.feeLabel || 'Verified'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Related School Directories */}
          {post.linkedLandingUrls && post.linkedLandingUrls.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
              <h2 className="font-extrabold uppercase tracking-wider text-slate-500 text-[11px] flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <span>📍</span> Curated Directories
              </h2>
              <div className="flex flex-col gap-1.5">
                {post.linkedLandingUrls.map((u) => (
                  <Link
                    key={u}
                    href={`/${u.replace(/^\/+/, '')}`}
                    className="rounded-lg bg-slate-50 hover:bg-blue-50 px-3 py-2 font-semibold text-[#0e1f4d] hover:text-[#3441d6] transition flex items-center justify-between"
                  >
                    <span className="capitalize">{u.replace(/[-/]/g, ' ')}</span>
                    <span className="text-slate-400">→</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Super Admin Quick Manage Card */}
          <div className="rounded-2xl border border-blue-200/80 bg-linear-to-br from-blue-50/80 to-white p-5 text-xs space-y-2 shadow-xs">
            <span className="font-bold text-[#3441d6] uppercase tracking-wider text-[10px]">
              Editor &amp; Admin Tools
            </span>
            <p className="text-slate-600 leading-relaxed font-medium">
              Need to modify this article&apos;s fee tables, FAQs, cover image, or SEO tags?
            </p>
            <Link
              href="/super-admin/news-desk"
              className="mt-2 block w-full rounded-xl bg-[#3441d6] px-4 py-2.5 text-center font-bold text-white shadow-xs hover:bg-[#2835b0] transition"
            >
              Open Super Admin News Desk ↗
            </Link>
          </div>
        </aside>
      </main>
    </div>
  )
}
