import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import SmartBackButton from '@/components/ui/SmartBackButton'
import { SERVER_API_URL, SITE_URL } from '@/lib/seo'
import { formatIstDateShort, type BlogPost } from '@/lib/blog-types'

type Params = Promise<{ slug: string }>
type Query = Promise<Record<string, string | string[] | undefined>>

async function fetchBlog(slug: string, previewToken?: string): Promise<{ post?: BlogPost; redirectTo?: string } | null> {
  const qs = previewToken ? `?preview=${encodeURIComponent(previewToken)}` : ''
  try {
    const res = await fetch(`${SERVER_API_URL}/blogs/${encodeURIComponent(slug)}${qs}`, {
      next: previewToken ? { revalidate: 0 } : { revalidate: 30 },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return null
    const body = (await res.json()) as { data?: BlogPost & { redirectTo?: string } }
    if (!body?.data) return null
    if (body.data.redirectTo) return { redirectTo: body.data.redirectTo }
    return { post: body.data }
  } catch {
    return null
  }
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
    author: { '@type': 'Person', name: post.authorName || 'GurukulGateway Team' },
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
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}

      {post.isPreview && (
        <div className="bg-amber-500 text-white text-center py-2 px-4 text-xs font-extrabold">
          PRIVATE PREVIEW MODE — This draft/scheduled post is NOT visible to public visitors yet.
        </div>
      )}

      {/* Article Header */}
      <header className="bg-linear-to-b from-[#0e1f4d] to-[#122456] text-white py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-4">
          <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <SmartBackButton variant="dark" fallbackHref="/blogs" />
            <span className="text-white/30">|</span>
            <Link href="/home" className="hover:text-white">Home</Link>
            <span>›</span>
            <Link href="/blogs" className="hover:text-white">Blog</Link>
            <span>›</span>
            <span className="text-amber-300 font-semibold">{post.categoryName}</span>
          </nav>

          <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">{post.excerpt}</p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 pt-2 border-t border-white/10">
            <span className="font-bold text-white">By {post.authorName}</span>
            <span>•</span>
            <span>Published {formatIstDateShort(shownDate)}</span>
            {showUpdated && (
              <>
                <span>•</span>
                <span className="text-amber-200">Last updated {formatIstDateShort(post.updatedAt)}</span>
              </>
            )}
            <span>•</span>
            <span>{post.readingMinutes} min read</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 mt-8 grid gap-8 lg:grid-cols-[1fr_280px]">
        {/* Main Article Column */}
        <article className="space-y-8 min-w-0">
          {post.coverImage?.url && (
            <figure className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
              <img
                src={post.coverImage.url}
                alt={post.coverImage.alt || post.title}
                className="w-full max-h-[440px] object-cover"
              />
            </figure>
          )}

          {/* Share Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs">
            <span className="font-bold text-[#0e1f4d]">Share this guide:</span>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — ${canonical}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1 font-bold text-emerald-800 hover:bg-emerald-100"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1 font-bold text-blue-800 hover:bg-blue-100"
              >
                LinkedIn
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(canonical)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-1 font-bold text-slate-800 hover:bg-slate-200"
              >
                X / Twitter
              </a>
            </div>
          </div>

          {/* Rich Article Body */}
          <div
            className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs prose prose-slate max-w-none prose-headings:text-[#0e1f4d] prose-a:text-[#3441d6] prose-table:border-collapse prose-th:bg-slate-50 prose-th:p-3 prose-td:p-3 prose-td:border-t prose-td:border-slate-200"
            dangerouslySetInnerHTML={{ __html: htmlWithIds }}
          />

          {/* FAQs */}
          {post.faqs && post.faqs.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0e1f4d]">Frequently Asked Questions</h2>
              <div className="divide-y divide-slate-200">
                {post.faqs.map((f, i) => (
                  <div key={i} className="py-3.5">
                    <h3 className="text-sm font-bold text-[#0e1f4d]">Q. {f.question}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{f.answer}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-500">Tags:</span>
              {post.tags.map((t) => (
                <span key={t} className="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-700">
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* End-of-Post CTA */}
          <section className="rounded-3xl bg-linear-to-r from-[#0e1f4d] to-[#1d3984] p-7 text-white shadow-md space-y-3">
            <h2 className="text-xl font-extrabold">Need Personalised Help Shortlisting Schools?</h2>
            <p className="text-sm text-slate-200 max-w-2xl">
              Compare verified fees, hostel facilities, and real parent reviews—or talk to a GurukulGateway admission counsellor for free.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/counselling"
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-[#0e1f4d] hover:bg-amber-300"
              >
                Free Counselling →
              </Link>
              <Link
                href="/compare"
                className="rounded-xl border border-white/40 bg-white/10 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/20"
              >
                Compare Schools
              </Link>
              <Link
                href="/boarding-schools-in-india-with-low-fees"
                className="rounded-xl border border-white/40 bg-white/10 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/20"
              >
                Low-Fee Boarding Schools
              </Link>
            </div>
          </section>

          {/* Related Posts */}
          {post.relatedPosts && post.relatedPosts.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#0e1f4d]">Related Guides</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {post.relatedPosts.map((rp) => (
                  <Link
                    key={rp.id}
                    href={`/blogs/${encodeURIComponent(rp.slug)}`}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="text-[10px] font-bold text-[#3441d6] uppercase">{rp.categoryName}</span>
                      <h3 className="mt-1 text-sm font-bold text-[#0e1f4d] line-clamp-2">{rp.title}</h3>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatIstDateShort(rp.publishedAt || rp.goLiveAt)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Sticky Sidebar: Table of Contents + Related Schools + Linked Landing Pages */}
        <aside className="space-y-5 lg:sticky lg:top-24 h-fit">
          {toc.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5 text-xs">
              <h2 className="font-extrabold uppercase tracking-wider text-slate-500 text-[11px]">
                Table of Contents
              </h2>
              <ul className="space-y-2">
                {toc.map((item) => (
                  <li key={item.id} className={item.level === 3 ? 'pl-3' : ''}>
                    <a href={`#${item.id}`} className="font-semibold text-[#0e1f4d] hover:text-[#3441d6] hover:underline">
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {post.relatedSchools && post.relatedSchools.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
              <h2 className="font-extrabold uppercase tracking-wider text-slate-500 text-[11px]">
                Related Schools
              </h2>
              <div className="space-y-3">
                {post.relatedSchools.map((s) => (
                  <Link
                    key={s.id}
                    href={`/schools/${encodeURIComponent(s.slug)}`}
                    className="block rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:border-[#3441d6]/40 transition"
                  >
                    <div className="font-bold text-[#0e1f4d]">{s.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {s.city}, {s.state} · {s.feeLabel || 'Fee on request'}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {post.linkedLandingUrls && post.linkedLandingUrls.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2 text-xs">
              <h2 className="font-extrabold uppercase tracking-wider text-slate-500 text-[11px]">
                Related School Directories
              </h2>
              <div className="flex flex-col gap-1.5">
                {post.linkedLandingUrls.map((u) => (
                  <Link
                    key={u}
                    href={`/${u.replace(/^\/+/, '')}`}
                    className="font-semibold text-[#3441d6] hover:underline"
                  >
                    → {u.replace(/-/g, ' ')}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>
    </div>
  )
}
