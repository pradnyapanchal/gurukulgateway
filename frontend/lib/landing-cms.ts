import { SERVER_API_URL } from './seo'

export interface CustomFaqItem {
  id?: string
  question: string
  answer: string
  linkLabel?: string
  linkHref?: string
  status?: 'active' | 'disabled'
  order?: number
}

export interface TableColumnDef {
  id: string
  label: string
  field?: string
}

export interface TableCellValue {
  text: string
  href?: string
}

export interface TableRowDef {
  id: string
  schoolId?: number
  cells: TableCellValue[]
}

export interface SectionFilterConfig {
  combinator?: 'AND' | 'OR'
  states?: string[]
  cities?: string[]
  localities?: string[]
  pincode?: string
  categories?: string[]
  boards?: string[]
  genders?: string[]
  feeMin?: number | string
  feeMax?: number | string
  classes?: string[]
  hasStr?: boolean
  foundedMin?: number | string
  foundedMax?: number | string
  facilities?: string[]
  admissionsOpen?: boolean
  ownership?: string
  verifiedOnly?: boolean
  featuredOnly?: boolean
  internationalOnly?: boolean
  search?: string
}

export interface CustomTableConfig {
  id: string
  heading: string
  description?: string
  note?: string
  visible?: boolean
  mode: 'manual' | 'dynamic'
  selectionMode?: 'all_matching' | 'manual' | 'group'
  groupId?: string
  selectedSchoolIds?: number[]
  filters?: SectionFilterConfig
  sortBy?: string
  limit?: number
  missingValueLabel?: string
  columns: TableColumnDef[]
  rows?: TableRowDef[]
  resolvedRows?: TableRowDef[]
  totalMatching?: number
  missingWarnings?: string[]
  refreshedAt?: string
}

export interface HighlightRowItem {
  id?: string
  category: string
  details: string
}

export interface QuickFactItem {
  id?: string
  label: string
  value: string
  note?: string
}

export interface AdmissionStepItem {
  id?: string
  stepNumber?: number
  title: string
  description: string
  timeline?: string
}

export interface ResolvedReviewItem {
  id: number | string
  author: string
  role: string
  rating: number
  text: string
  schoolName: string
  schoolSlug: string
  createdAt: string
}

export interface ResolvedBlogItem {
  id: string
  slug: string
  title: string
  excerpt: string
  coverImage?: string
  category?: string
  publishedAt?: string
}

export interface ComparisonSchoolRow {
  id: number
  slug: string
  name: string
  href: string
  city: string
  state: string
  location: string
  locality?: string
  boards: string
  boardsList?: string[]
  feeMin: number
  feeMax: number
  feeLabel: string
  studentTeacherRatio?: string
  founded?: number | string
  gender?: string
  type?: string
  boardingType?: string
  classes?: string
  rating?: number | string
  reviews?: number
  views?: number
  facilities?: string
  admissionsOpen?: string
  verified?: string
  international?: string
}

export interface LandingSection {
  id: string
  type:
    | 'top_schools_table'
    | 'key_highlights'
    | 'quick_facts'
    | 'top_popularity'
    | 'school_category_table'
    | 'why_popular'
    | 'admission_process'
    | 'how_to_choose'
    | 'ranking_methodology'
    | 'editorial_desk'
    | 'faqs'
    | 'verified_reviews'
    | 'interactive_comparison'
    | 'related_blogs'
    | 'rich_text'
    | 'custom_table'
    | string
  heading: string
  intro?: string
  note?: string
  bodyHtml?: string
  visible: boolean
  order: number
  source?: 'individual' | 'override' | string
  sharedSourceId?: string
  templateId?: string
  tables?: CustomTableConfig[]
  links?: { label: string; href: string }[]
  highlightsRows?: HighlightRowItem[]
  resolvedHighlights?: HighlightRowItem[]
  quickFacts?: QuickFactItem[]
  admissionSteps?: AdmissionStepItem[]
  documentsRequired?: string[]
  editorialAuthor?: {
    name: string
    role: string
    badge?: string
    updatedDate?: string
    bio: string
  }
  filters?: SectionFilterConfig
  comparisonConfig?: {
    selectionMode?: 'all_matching' | 'manual' | 'group'
    groupId?: string
    selectedSchoolIds?: number[]
    filters?: SectionFilterConfig
    sortBy?: string
    limit?: number
    enableSearch?: boolean
    enableBoardFilter?: boolean
    enableFeeFilter?: boolean
    enableSort?: boolean
  }
  comparisonSchools?: ComparisonSchoolRow[]
  comparisonTotal?: number
  maxReviews?: number
  resolvedReviews?: ResolvedReviewItem[]
  reviewsCount?: number
  reviewsAverage?: number
  selectedBlogIds?: string[]
  resolvedBlogs?: ResolvedBlogItem[]
  enableFaqSchema?: boolean
}

export interface SeoConfig {
  seoTitle: string
  metaDescription: string
  h1: string
  focusKeyword: string
  secondaryKeywords: string[]
  canonicalUrl: string
  noIndex: boolean
  noFollow: boolean
  ogTitle: string
  ogDescription: string
  ogImage: string
  schemaTypes: string[]
  includeInSitemap: boolean
}

export interface ContentTemplate {
  id: string
  name: string
  description: string
  sectionType: string
  heading: string
  intro?: string
  note?: string
  tableMode: 'manual' | 'dynamic'
  selectionMode: 'all_matching' | 'manual' | 'group'
  groupId?: string
  selectedSchoolIds?: number[]
  filters?: SectionFilterConfig
  sortBy?: string
  limit?: number
  missingValueLabel?: string
  columns: TableColumnDef[]
  updatedAt?: string
}

export interface SavedSchoolGroup {
  id: string
  name: string
  description: string
  selectionMode: 'all_matching' | 'manual'
  filters?: SectionFilterConfig
  selectedSchoolIds?: number[]
  matchingCount?: number
  updatedAt?: string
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
  sharedSections?: LandingSection[]
  updatedAt?: string
}

export type SharedBelowContentMap = Record<string, SharedBelowContentEntry>

export interface DynamicLandingPage {
  id: string
  pageName?: string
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
  liveSchoolCount?: number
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
  seoConfig?: SeoConfig
  seoStatus?: 'complete' | 'partial' | 'missing'
  sections?: LandingSection[]
  resolvedSections?: LandingSection[]
  draftSections?: LandingSection[] | null
  draftSeoConfig?: SeoConfig | null
  hasDraftChanges?: boolean
  updatedAt: string
}

/** Server-side lookup of a published custom dynamic landing page by slug or query dimensions. */
export async function resolveLandingPageBySlug(
  slug: string,
  schoolType?: string,
  extra?: { city?: string; state?: string; board?: string },
): Promise<DynamicLandingPage | null> {
  const clean = decodeURIComponent(slug || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
  if (!clean && !extra?.city && !extra?.state && !extra?.board && !schoolType) return null
  try {
    const qs = new URLSearchParams()
    if (clean) qs.set('slug', clean)
    if (schoolType) qs.set('type', schoolType)
    if (extra?.city) qs.set('city', extra.city)
    if (extra?.state) qs.set('state', extra.state)
    if (extra?.board) qs.set('board', extra.board)
    qs.set('includeShared', '1')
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
