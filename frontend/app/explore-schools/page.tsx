// import type { Metadata } from 'next'
// import { notFound, permanentRedirect } from 'next/navigation'
// import SchoolListing from '@/components/schools/SchoolListing'
// import ScopedListing from '@/components/schools/ScopedListing'
// import { buildScopedUrl, SCOPE_SORTS, parseScope, scopePath, scopeSeo, type ScopeSort } from '@/lib/scope'
// import { loadScope } from '@/lib/scope.server'
// import { listingMetadata, SITE_URL } from '@/lib/seo'

// type Query = Promise<Record<string, string | string[] | undefined>>
// const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v)

// export async function generateMetadata({ searchParams }: Readonly<{ searchParams: Query }>): Promise<Metadata> {
//   const sp = await searchParams
//   const scope = parseScope(sp)
//   if (!scope) return listingMetadata(sp)
//   const info = await loadScope(scope) // 404 on unknown values
//   const seo = scopeSeo(info.scope, info.total, SITE_URL)
//   const page = Number(first(sp['page']) ?? 1)
//   return {
//     title: { absolute: seo.title },
//     description: seo.description,
//     alternates: { canonical: seo.canonical },
//     robots: seo.noindex || page > 1 || first(sp['sort']) ? { index: false, follow: true } : { index: true, follow: true },
//   }
// }

// /** /explore-schools                                  -> normal page with filters
//  *  /explore-schools?scope=1&state=Maharashtra&...    -> old-style scoped link: redirected to the clean /schools-in/... URL */
// export default async function ExploreSchoolsPage({ searchParams }: Readonly<{ searchParams: Query }>) {
//   const sp = await searchParams
//   const scope = parseScope(sp)
//   if (scope) {
//     const n = Number(first(sp['page']) ?? 1)
//     if (!Number.isInteger(n) || n < 1) notFound()
//     const s = first(sp['sort'])
//     const sort: ScopeSort = SCOPE_SORTS.some((o) => o.value === s) ? (s as ScopeSort) : 'recommended'
//     const info = await loadScope(scope)
//     if (scopePath(info.scope)) permanentRedirect(buildScopedUrl(info.scope, { page: n, sort }))
//     return <ScopedListing scope={info.scope} page={n} sort={sort} info={info} />
//   }

//   const type = first(sp['type'])
//   const state = first(sp['state'])
//   const location = first(sp['city']) ?? first(sp['location'])
//   const q = first(sp['q'])
//   return (
//     <SchoolListing
//       {...(type ? { initialType: type } : {})}
//       {...(state ? { initialStateName: state } : {})}
//       {...(location ? { initialLocation: location } : {})}
//       {...(q ? { initialQuery: q } : {})}
//     />
//   )
// }

import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/ui/Loading";
import SchoolListing from "@/components/schools/SchoolListing";
import {
  apiQuery,
  paramsFromRecord,
  stateFromParams,
} from "@/components/schools/filters";
import { listingMetadata } from "@/lib/seo";
import { browseSchools, type BrowseResult } from "@/lib/search";

type Query = Promise<Record<string, string | string[] | undefined>>;

/** Unfiltered listing = indexable. Any search / filter combination = noindex,follow (see lib/seo.ts listingMetadata). */
export async function generateMetadata({
  searchParams,
}: Readonly<{ searchParams: Query }>): Promise<Metadata> {
  return listingMetadata(await searchParams);
}

const PAGE_SIZE = 12;

/**
 * /explore-schools?q=banglore&type=Day%20School&board=CBSE&page=2
 * Only ONE page (12 schools) is loaded here, by the backend (/api/schools/browse). Filters, search and paging all happen there.
 */
export default async function ExploreSchoolsPage({
  searchParams,
}: Readonly<{ searchParams: Query }>) {
  const params = paramsFromRecord(await searchParams);
  const f = stateFromParams(params);
  const page = Math.max(1, Number(params.get("page")) || 1);
  // This string must be built exactly like the one in SchoolListing, so the browser can reuse this first page.
  const initialKey = apiQuery(f, { page, limit: PAGE_SIZE });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(f, { page, limit: PAGE_SIZE, facets: true }),
    );
  } catch (error) {
    console.error("Could not load the first page of schools:", error);
  }
  return (
    <Suspense fallback={<PageLoader label="Searching schools" />}>
      <SchoolListing initial={initial} initialKey={initialKey} />
    </Suspense>
  );
}
