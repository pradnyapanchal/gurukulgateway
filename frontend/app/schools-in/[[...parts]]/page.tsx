import type { Metadata } from 'next'
import { permanentRedirect, redirect } from 'next/navigation'
import ScopedListing from '@/components/schools/ScopedListing'
import { buildScopedUrl, CLEAN_BASE, SCOPE_SORTS, scopePath, scopeSeo, type ScopeSort } from '@/lib/scope'
import { loadScopeByPath } from '@/lib/scope.server'
import { SERVER_API_URL, SITE_URL } from '@/lib/seo'

type Params = Promise<{ parts?: string[] }>
type Query = Promise<Record<string, string | string[] | undefined>>
const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v)

/** Clean scoped URLs:  /schools-in/maharashtra   /schools-in/pune/boarding   /schools-in/maharashtra/cbse-boarding?page=2&sort=rating */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params, searchParams }: Readonly<{ params: Params; searchParams: Query }>): Promise<Metadata> {
  const { parts = [] } = await params
  if (parts.length === 0) return { title: 'Explore Schools | GurukulGateway' }
  const sp = await searchParams
  const info = await loadScopeByPath(parts) // 404 on unknown values
  const seo = scopeSeo(info.scope, info.total, SITE_URL)
  let customTitle = seo.title
  let customDesc = seo.description
  try {
    const lpRes = await fetch(
      `${SERVER_API_URL}/landing-pages/by-url?url=${encodeURIComponent(scopePath(info.scope) || '')}`,
      { cache: 'no-store' },
    )
    if (lpRes.ok) {
      const lpRaw = await lpRes.json()
      const lp = lpRaw?.data && typeof lpRaw.data === 'object' ? lpRaw.data : lpRaw
      if (lp?.metaTitle) customTitle = lp.metaTitle
      if (lp?.metaDescription) customDesc = lp.metaDescription
    }
  } catch {}
  const page = Number(first(sp['page']) ?? 1)
  return {
    title: { absolute: customTitle },
    description: customDesc,
    alternates: { canonical: seo.canonical },
    robots: seo.noindex || page > 1 || first(sp['sort']) ? { index: false, follow: true } : { index: true, follow: true },
  }
}

export default async function ScopedPathPage({ params, searchParams }: Readonly<{ params: Params; searchParams: Query }>) {
  const { parts = [] } = await params
  if (parts.length === 0) redirect('/explore-schools')
  const sp = await searchParams

  const n = Number(first(sp['page']) ?? 1)
  const s = first(sp['sort'])
  const sort: ScopeSort = SCOPE_SORTS.some((o) => o.value === s) ? (s as ScopeSort) : 'recommended'
  const page = Number.isInteger(n) && n >= 1 ? n : 1

  const info = await loadScopeByPath(parts)

  // One scope = one URL: wrong case, wrong word order or an alias spelling is redirected to the canonical path.
  const canonical = scopePath(info.scope)
  if (canonical && `${CLEAN_BASE}/${parts.join('/')}` !== canonical) permanentRedirect(buildScopedUrl(info.scope, { page, sort }))

  return <ScopedListing scope={info.scope} page={page} sort={sort} info={info} searchParams={sp} />
}
