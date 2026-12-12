import { SERVER_API_URL } from './seo'

export interface CustomFaqItem {
  question: string
  answer: string
}

export interface SharedBelowContentEntry {
  overviewText: string
  whyPopularText: string
  admissionProcessText: string
  howToChooseText: string
  methodologyText: string
  bottomText: string
  authorName: string
  authorRole: string
  authorBio: string
  updatedAt?: string
}

export type SharedBelowContentMap = Record<string, SharedBelowContentEntry>

export interface DynamicLandingPage {
  id: string
  urlPath: string
  liveHref: string
  status: 'published' | 'draft'
  city: string
  state: string
  type: string
  board: string
  gender: string
  feeTo: string
  international: boolean
  lowFees: boolean
  defaultSort: string
  selectedSchoolIds: number[]
  selectedBlogIds?: string[]
  schoolCount: number
  feeMin: number
  feeMax: number
  avgFee: number
  avgRating: number
  reviewCount: number
  rankingMode: 'weighted' | 'rating_desc' | 'fee_asc'
  ratingWeight: number
  feeWeight: number
  metaTitle: string
  metaDescription: string
  canonicalUrl: string
  noIndex: boolean
  breadcrumbLabel: string
  h1: string
  introText: string
  overviewText: string
  whyPopularText: string
  admissionProcessText: string
  howToChooseText: string
  methodologyText: string
  bottomText: string
  authorName: string
  authorRole: string
  authorBio: string
  faqIds: string[]
  customFaqs: CustomFaqItem[]
  resolvedFaqs?: CustomFaqItem[]
  belowSources?: Record<string, string>
  updatedAt: string
}

/** Server-side lookup of a published custom dynamic landing page by slug (merged with Shared Below Content). */
export async function resolveLandingPageBySlug(
  slug: string,
  schoolType?: string,
): Promise<DynamicLandingPage | null> {
  const clean = decodeURIComponent(slug || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
  if (!clean) return null
  try {
    const qs = new URLSearchParams({ slug: clean })
    if (schoolType) qs.set('type', schoolType)
    const res = await fetch(
      `${SERVER_API_URL}/landing-pages/resolve?${qs.toString()}`,
      {
        cache: 'no-store',
        signal: AbortSignal.timeout(8_000),
      },
    )
    if (!res.ok) return null
    const body = (await res.json()) as { data?: DynamicLandingPage | null }
    return body?.data ?? null
  } catch {
    return null
  }
}

/** Server-side lookup of Shared Below Content scopes. */
export async function fetchSharedBelowContent(): Promise<SharedBelowContentMap> {
  try {
    const res = await fetch(`${SERVER_API_URL}/landing-pages/shared-below`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    })
    if (!res.ok) return {}
    const body = (await res.json()) as { data?: SharedBelowContentMap }
    return body?.data && typeof body.data === 'object' ? body.data : {}
  } catch {
    return {}
  }
}
