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

// Built fresh on every request, so new or edited schools show up without a rebuild.
// (The backend keeps its school list cached for 5 minutes.)
export const dynamic = 'force-dynamic'

type SitemapSchool = { slug: string; updatedAt?: string }

/** /sitemap.xml: public pages + every published, indexable school. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/home`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/explore-schools`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/admissions`, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ]

  try {
    const res = await fetch(`${SERVER_API_URL}/seo/sitemap`, { cache: 'no-store' })
    if (res.ok) {
      const body = (await res.json()) as { data?: { schools?: SitemapSchool[] } }
      for (const school of body.data?.schools ?? []) {
        if (!school.slug) continue
        entries.push({
          url: `${SITE_URL}/schools/${encodeURIComponent(school.slug)}`,
          ...(school.updatedAt ? { lastModified: new Date(school.updatedAt) } : {}),
          changeFrequency: 'weekly',
          priority: 0.7,
        })
      }
    }
  } catch (error) {
    console.error('Sitemap: backend not reachable, serving the static pages only.', error)
  }

  return entries
}