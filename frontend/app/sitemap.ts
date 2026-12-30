// import type { MetadataRoute } from 'next'
// import { SERVER_API_URL, SITE_URL } from '@/lib/seo'

// // Rebuilt at most once an hour (and straight after an admin saves SEO changes).
// export const revalidate = 3600

// /** /sitemap.xml: home, the listing, and every published, indexable school (drafts and noindex pages are left out by the backend). */
// export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
//   const entries: MetadataRoute.Sitemap = [
//     { url: `${SITE_URL}/home`, changeFrequency: 'daily', priority: 1 },
//     { url: `${SITE_URL}/explore-schools`, changeFrequency: 'daily', priority: 0.8 },
//   ]
//   try {
//     const res = await fetch(`${SERVER_API_URL}/seo/sitemap`, { next: { revalidate: 3600 } })
//     if (res.ok) {
//       const body = (await res.json()) as { data?: { schools?: { slug: string; updatedAt?: string }[] } }
//       for (const s of body.data?.schools ?? []) {
//         entries.push({ url: `${SITE_URL}/schools/${encodeURIComponent(s.slug)}`, ...(s.updatedAt ? { lastModified: new Date(s.updatedAt) } : {}), changeFrequency: 'weekly', priority: 0.7 })
//       }
//     }
//   } catch (error) {
//     console.error('Sitemap: backend not reachable, serving the static pages only.', error)
//   }
//   return entries
// }















import type { MetadataRoute } from 'next'
import { SERVER_API_URL, SITE_URL } from '@/lib/seo'
import { TOP_LISTS } from '@/lib/top-schools-data'
import { getAllLegacyListingSlugs } from '@/lib/gurukul-seo-helpers'

// Built fresh on every request, so new or edited schools show up without a rebuild.
// (The backend keeps its school list cached for 5 minutes.)
export const dynamic = 'force-dynamic'

type SitemapSchool = { slug: string; updatedAt?: string }

/** /sitemap.xml: public pages + top-schools rankings + every published, indexable school. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/home`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/boarding-schools`, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/day-schools`, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/play-schools`, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/explore-schools`, changeFrequency: 'daily', priority: 0.9 },
    ...getAllLegacyListingSlugs()
      .filter((s) => !['boarding-schools', 'day-schools', 'play-schools'].includes(s))
      .map((s) => ({
        url: `${SITE_URL}/${s}`,
        changeFrequency: 'weekly' as const,
        priority: 0.85,
      })),
    { url: `${SITE_URL}/top-schools`, changeFrequency: 'daily', priority: 0.9 },
    ...TOP_LISTS.map((tl) => ({
      url: `${SITE_URL}/top-schools/${tl.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    })),
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/about/verification`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/about/rankings`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/about/team`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/counselling`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/compare`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/news`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${SITE_URL}/blogs`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/videos`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/stories`, changeFrequency: 'weekly', priority: 0.65 },
    { url: `${SITE_URL}/faq`, changeFrequency: 'monthly', priority: 0.65 },
    { url: `${SITE_URL}/careers`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/press`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/enquire`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${SITE_URL}/refund`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ]

  const seen = new Set(entries.map((e) => e.url))
  const push = (url: string, freq: MetadataRoute.Sitemap[number]['changeFrequency'], prio: number, lm?: string) => {
    if (!url || seen.has(url)) return
    seen.add(url)
    entries.push({ url, ...(lm ? { lastModified: new Date(lm) } : {}), changeFrequency: freq, priority: prio })
  }

  try {
    const res = await fetch(`${SERVER_API_URL}/seo/sitemap`, { cache: 'no-store' })
    if (res.ok) {
      const body = (await res.json()) as {
        data?: {
          schools?: SitemapSchool[]
          blogs?: Array<{ slug: string; updatedAt?: string }>
          landingPages?: Array<{ slug: string; updatedAt?: string }>
          topLists?: Array<{ slug: string; updatedAt?: string }>
        }
      }
      for (const school of body.data?.schools ?? []) {
        if (!school.slug) continue
        push(`${SITE_URL}/schools/${encodeURIComponent(school.slug)}`, 'weekly', 0.7, school.updatedAt)
      }
      for (const post of body.data?.blogs ?? []) {
        if (!post.slug) continue
        push(`${SITE_URL}/blogs/${encodeURIComponent(post.slug)}`, 'weekly', 0.75, post.updatedAt)
      }
      for (const lp of body.data?.landingPages ?? []) {
        if (!lp.slug) continue
        push(`${SITE_URL}/${lp.slug.replace(/^\/+/, '')}`, 'weekly', 0.85, lp.updatedAt)
      }
      for (const tl of body.data?.topLists ?? []) {
        if (!tl.slug) continue
        push(`${SITE_URL}/top-schools/${encodeURIComponent(tl.slug)}`, 'weekly', 0.8, tl.updatedAt)
      }
    }
  } catch (error) {
    console.error('Sitemap: backend not reachable, serving the static pages only.', error)
  }

  return entries
}