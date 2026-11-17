import { SERVER_API_URL, SITE_URL } from '@/lib/seo'
import type { BlogPost } from '@/lib/blog-types'

export const revalidate = 60

function escapeXml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET() {
  const base = SITE_URL.replace(/\/+$/, '')
  let posts: BlogPost[] = []
  try {
    const res = await fetch(`${SERVER_API_URL}/blogs?limit=50`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(10_000),
    })
    if (res.ok) {
      const body = (await res.json()) as { data?: BlogPost[] }
      if (Array.isArray(body?.data)) posts = body.data
    }
  } catch {}

  const itemsXml = posts
    .map((p) => {
      const link = `${base}/blogs/${encodeURIComponent(p.slug)}`
      const pubDate = new Date(p.publishedAt || p.goLiveAt || p.createdAt).toUTCString()
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(p.excerpt || p.seo?.metaDescription || p.title)}</description>
      <category>${escapeXml(p.categoryName || 'Education')}</category>
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>GurukulGateway Blog</title>
    <link>${escapeXml(base)}/blogs</link>
    <description>Verified boarding &amp; day school guides, fee structures, and admissions advice in India.</description>
    <language>en-in</language>
${itemsXml}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  })
}
