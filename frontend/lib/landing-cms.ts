import { SERVER_API_URL } from './seo'

export interface CustomFaqItem {
  question: string
  answer: string
}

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
  updatedAt: string
}

/** Server-side lookup of a published custom dynamic landing page by slug (e.g. "boarding-schools-in-india-with-low-fees"). */
export async function resolveLandingPageBySlug(
  slug: string,
): Promise<DynamicLandingPage | null> {
  const clean = decodeURIComponent(slug || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
  if (!clean) return null

  try {
    const res = await fetch(
      `${SERVER_API_URL}/landing-pages/resolve?slug=${encodeURIComponent(clean)}`,
      {
        next: { revalidate: 15 },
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
