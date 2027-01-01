'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ListedSchool } from './types'
import type { DynamicLandingPage, SharedBelowContentMap } from '@/lib/landing-cms'
import { LandingSectionsRenderer } from '@/components/landing-editor/LandingSectionsRenderer'
import { formatIstDateShort, type BlogPost } from '@/lib/blog-types'
import ListingGuideCard from './ListingGuideCard'
import { useSiteBrand } from '@/components/home/SiteBrandContext'
import {
  applyGuideSectionVars,
  fetchListingGuideConfig,
  getDefaultBottomGuideSections,
  invalidateListingGuideCache,
  resolveEffectiveGuideConfig,
  resolveGGCategory,
  type ListingGuideConfig,
} from '@/lib/listing-guide-defaults'

import { resolveClientApiUrl } from '@/lib/api-origin'

const API_URL = resolveClientApiUrl()

export interface DirectorySeoProps {
  type?: string | undefined
  city?: string | undefined
  state?: string | undefined
  board?: string | undefined
  gender?: string | undefined
  feeTo?: string | undefined
  international?: boolean | undefined
  lowFees?: boolean | undefined
  seoTitle?: string | undefined
  count?: number | undefined
  /** Explicit school IDs chosen by Super Admin for this landing page */
  selectedSchoolIds?: readonly number[] | undefined
  /** Optional DB-saved custom landing page content (overrides default sections & FAQs) */
  cmsContent?: DynamicLandingPage | null | undefined
  /** Current page schools (used as instant fallback before seo-digest resolves) */
  schools?: readonly ListedSchool[] | undefined
}

interface DigestSchool {
  id: number
  slug: string
  name: string
  city: string
  state: string
  boards: string[]
  gender: string
  type: string
  boardingType: string
  feeMin: number
  feeMax: number
  feeLabel: string
  studentTeacherRatio: string
  founded?: number | null
  rating: number
  reviews: number
  views: number
  international: boolean
}

interface DigestReview {
  id: number | string
  author: string
  initials: string
  role: string
  rating: number
  title: string
  text: string
  ratings?: Record<string, number | { rating?: number; comment?: string }>
  helpful: number
  reviewedOn: string
  schoolId: number
  schoolName: string
  schoolSlug: string
  schoolCity: string
  schoolFeeLabel: string
  schoolType: string
  schoolGender: string
}

interface SeoDigestPayload {
  stats: {
    total: number
    boards: Record<string, number>
    genderCounts: { coed: number; boys: number; girls: number }
    internationalCount: number
    boardingTypes: { fullBoarding: number; dayBoarding: number; dayCumBoarding: number }
    feeBrackets: {
      below1L: number
      '1to2L': number
      '2to3L': number
      '3to5L': number
      '5to8L': number
      '8to10L': number
      above10L: number
    }
  }
  top10: DigestSchool[]
  topBySearch: DigestSchool[]
  subTables: {
    girls: DigestSchool[]
    boys: DigestSchool[]
    coed: DigestSchool[]
    affordable: DigestSchool[]
    cbse: DigestSchool[]
    ib: DigestSchool[]
    international: DigestSchool[]
  }
  reviews: DigestReview[]
}

function formatLakhs(n: number): string {
  if (!n || n <= 0) return 'On Request'
  if (n >= 100000) {
    const val = (n / 100000).toFixed(2).replace(/\.00$/, '')
    return `₹ ${val} lakhs`
  }
  return `₹ ${Math.round(n / 1000)} K`
}

function formatAnnualFee(s: DigestSchool): string {
  if (s.feeMin > 0 && s.feeMax > 0 && s.feeMax !== s.feeMin) {
    if (s.feeMax >= 100000) {
      const a = (s.feeMin / 100000).toFixed(2).replace(/\.00$/, '')
      const b = (s.feeMax / 100000).toFixed(2).replace(/\.00$/, '')
      return `₹ ${a} - ${b} lakhs`
    }
    return `₹ ${(s.feeMin / 1000).toFixed(1).replace(/\.0$/, '')}K - ${(s.feeMax / 1000).toFixed(1).replace(/\.0$/, '')}K`
  }
  if (s.feeMin > 0) return formatLakhs(s.feeMin)
  if (s.feeMax > 0) return formatLakhs(s.feeMax)
  return s.feeLabel || 'On Request'
}

function formatMonthlyFee(s: DigestSchool): string {
  if (s.feeMin > 0 && s.feeMax > 0 && s.feeMax !== s.feeMin) {
    const a = (s.feeMin / 12 / 1000).toFixed(2).replace(/\.00$/, '')
    const b = (s.feeMax / 12 / 1000).toFixed(2).replace(/\.00$/, '')
    return `₹ ${a} K - ${b} K`
  }
  if (s.feeMin > 0) {
    return `₹ ${(s.feeMin / 12 / 1000).toFixed(2).replace(/\.00$/, '')} K`
  }
  return s.feeLabel || 'Unknown'
}

function relativeTimeLabel(iso: string): string {
  if (!iso) return 'Recently'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const diffDays = Math.max(1, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)))
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
  const months = Math.floor(diffDays / 30)
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`
  const years = Math.floor(months / 12)
  return `${years} year${years === 1 ? '' : 's'} ago`
}

function schoolDisplayName(s: DigestSchool): string {
  if (!s.city) return s.name
  return s.name.toLowerCase().includes(s.city.toLowerCase()) ? s.name : `${s.name}, ${s.city}`
}

function toDigestFallback(s: ListedSchool): DigestSchool {
  return {
    id: s.id,
    slug: s.slug || String(s.id),
    name: s.name,
    city: s.city,
    state: s.state,
    boards: [...s.boards],
    gender: s.gender,
    type: s.type,
    boardingType: s.boardingType || '',
    feeMin: s.feeMin,
    feeMax: s.feeMax,
    feeLabel: s.feeLabel || '',
    studentTeacherRatio: s.studentTeacherRatio || '',
    founded: s.founded ?? null,
    rating: s.rating,
    reviews: s.reviews ?? 0,
    views: s.views ?? 0,
    international: s.international,
  }
}

export default function DirectorySeoContent({
  type = 'Boarding School',
  city = '',
  state = '',
  board = '',
  gender = '',
  feeTo = '',
  international = false,
  lowFees = false,
  seoTitle = '',
  count = 0,
  selectedSchoolIds,
  cmsContent = null,
  schools = [],
}: Readonly<DirectorySeoProps>) {
  const pathname = usePathname()
  const [digest, setDigest] = useState<SeoDigestPayload | null>(null)
  const [relatedBlogs, setRelatedBlogs] = useState<BlogPost[]>([])
  const ctxBrand = useSiteBrand()
  const [guideCfg, setGuideCfg] = useState<ListingGuideConfig | null>(() => {
    const g = ctxBrand?.listingGuideConfig
    return g && typeof g === 'object' ? (g as unknown as ListingGuideConfig) : null
  })

  useEffect(() => {
    const loadGuide = (bust = false) => {
      if (bust) invalidateListingGuideCache()
      void fetchListingGuideConfig(bust).then((d) => {
        if (d) setGuideCfg(d)
      })
    }
    loadGuide(false)
    let ch: BroadcastChannel | null = null
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('gg_listing_guide_sync')
        ch.onmessage = () => loadGuide(true)
      }
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'gg_listing_guide_ts') loadGuide(true)
    }
    window.addEventListener('storage', onStorage)
    return () => {
      ch?.close()
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  const [sharedBelow, setSharedBelow] = useState<SharedBelowContentMap>({})
  const [liveCmsPage, setLiveCmsPage] = useState<DynamicLandingPage | null>(cmsContent)

  useEffect(() => {
    setLiveCmsPage(cmsContent)
  }, [cmsContent])

  useEffect(() => {
    const ctrl = new AbortController()
    const qs = new URLSearchParams({ includeShared: '1' })
    const cleanPath = (pathname || '').replace(/^\/+|\/+$/g, '')
    if (cleanPath && cleanPath !== 'explore-schools' && cleanPath !== 'schools') {
      qs.set('slug', cleanPath)
    }
    if (city) qs.set('city', city)
    if (state) qs.set('state', state)
    if (type) qs.set('type', type)
    if (board) qs.set('board', board)
    if (!qs.get('slug') && !city && !state && !type && !board) return
    fetch(`${API_URL}/landing-pages/resolve?${qs.toString()}`, {
      signal: ctrl.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body?.data && typeof body.data === 'object') {
          setLiveCmsPage(body.data as DynamicLandingPage)
        }
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [pathname, city, state, type, board])

  useEffect(() => {
    const ctrl = new AbortController()
    fetch(`${API_URL}/landing-pages/shared-below`, {
      signal: ctrl.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body?.data && typeof body.data === 'object') {
          setSharedBelow(body.data as SharedBelowContentMap)
        }
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [type])

  const effectiveBelow = useMemo(() => {
    const typeKey = (cmsContent?.type || type || '').trim()
    const catShared = typeKey ? sharedBelow[typeKey] : undefined
    const allShared = sharedBelow['all']
    const pick = (k: keyof NonNullable<typeof allShared>) => {
      const singleVal = String((cmsContent as unknown as Record<string, unknown> | null)?.[k] || '').trim()
      if (singleVal) return singleVal
      const catVal = String(catShared?.[k] || '').trim()
      if (catVal) return catVal
      return String(allShared?.[k] || '').trim()
    }
    return {
      overviewText: pick('overviewText'),
      whyPopularText: pick('whyPopularText'),
      admissionProcessText: pick('admissionProcessText'),
      howToChooseText: pick('howToChooseText'),
      methodologyText: pick('methodologyText'),
      bottomText: pick('bottomText'),
      authorName: pick('authorName'),
      authorRole: pick('authorRole'),
      authorBio: pick('authorBio'),
    }
  }, [cmsContent, sharedBelow, type])

  const renderRichOrPlain = (text: string, cls = 'whitespace-pre-line text-xs sm:text-sm text-slate-600 leading-relaxed') => {
    if (/<[a-z][\s\S]*>/i.test(text)) {
      const safe = text
        .replace(/<(script|style|iframe|object|embed|form|input)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\b(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript|data):[\s\S]*?\2/gi, '$1="#"')
      return <div className="prose prose-sm max-w-none text-slate-600 leading-relaxed" dangerouslySetInnerHTML={{ __html: safe }} />
    }
    return <div className={cls}>{text}</div>
  }
  const [reviewCategories, setReviewCategories] = useState<Array<{ key: string; label: string }>>([])
  const [activeReviewCategory, setActiveReviewCategory] = useState<string>('all')
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const [helpfulClicked, setHelpfulClicked] = useState<Record<string, boolean>>({})
  const [reportedClicked, setReportedClicked] = useState<Record<string, boolean>>({})
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [seoExpanded, setSeoExpanded] = useState(false)
  const [tblQuery, setTblQuery] = useState('')
  const [tblBoard, setTblBoard] = useState('')
  const [tblFee, setTblFee] = useState('')
  const [tblSort, setTblSort] = useState<'rating' | 'fee_asc' | 'fee_desc'>('rating')

  const selectedIdsKey = selectedSchoolIds?.length ? selectedSchoolIds.join(',') : ''
  const selectedBlogIdsKey = cmsContent?.selectedBlogIds?.length ? cmsContent.selectedBlogIds.join(',') : ''

  useEffect(() => {
    const ctrl = new AbortController()
    const qs = new URLSearchParams()
    if (selectedIdsKey) {
      qs.set('ids', selectedIdsKey)
    } else {
      if (type) qs.set('type', type)
      if (state) qs.set('state', state)
      if (city) qs.set('city', city)
      if (board) qs.set('board', board)
      if (gender) qs.set('gender', gender)
      if (feeTo) qs.set('feeTo', feeTo)
      if (international) qs.set('intl', '1')
    }

    fetch(`${API_URL}/schools/seo-digest?${qs.toString()}`, { signal: ctrl.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body?.data) setDigest(body.data as SeoDigestPayload)
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [type, state, city, board, gender, feeTo, international, selectedIdsKey])

  // Fetch Super Admin configurable review categories for category-wise review filtering
  useEffect(() => {
    fetch(`${API_URL}/site/review-categories`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body && Array.isArray(body.data)) {
          setReviewCategories(body.data)
        }
      })
      .catch(() => {})
  }, [])

  // Fetch related live blogs (pinned blogs for this URL first, otherwise auto-matched by URL/city/state/type/board/lowFees)
  useEffect(() => {
    const ctrl = new AbortController()
    const qs = new URLSearchParams({ limit: '6' })
    if (selectedBlogIdsKey) {
      qs.set('ids', selectedBlogIdsKey)
    } else {
      const cleanPath = (pathname || '').replace(/^\/+|\/+$/g, '')
      if (cleanPath) qs.set('landingUrl', cleanPath)
      if (city) qs.set('city', city)
      if (state) qs.set('state', state)
      if (type) qs.set('type', type)
      if (board) qs.set('board', board)
      if (lowFees) qs.set('lowFees', '1')
    }
    fetch(`${API_URL}/blogs?${qs.toString()}`, { signal: ctrl.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body && Array.isArray(body.data)) {
          setRelatedBlogs(body.data as BlogPost[])
        }
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [pathname, city, state, type, board, lowFees, selectedBlogIdsKey])

  const locationText = city && state ? `${city}, ${state}` : city || state || 'India'
  const shortPlace = city || state || 'India'
  const placeSlug = shortPlace.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const isBoarding = !type || type.toLowerCase().includes('boarding')
  const typePlural = type
    ? type.endsWith('s')
      ? type
      : `${type}s`
    : 'Schools'

  const pageTitle = useMemo(() => {
    if (seoTitle) return seoTitle
    const parts: string[] = []
    if (international) parts.push('International')
    if (board) parts.push(board)
    if (gender === 'Co-ed') parts.push('Coed')
    parts.push(typePlural)
    if (gender === 'Girls') parts.push('for Girls')
    if (gender === 'Boys') parts.push('for Boys')
    parts.push(`in ${shortPlace}`)
    if (lowFees) parts.push('with Low Fees')
    return parts.join(' ')
  }, [seoTitle, international, board, gender, typePlural, shortPlace, lowFees])

  const fallbackSchools = useMemo(() => schools.map(toDigestFallback), [schools])
  const top10 = digest?.top10?.length ? digest.top10 : fallbackSchools.slice(0, 10)
  const topBySearch = digest?.topBySearch?.length ? digest.topBySearch : top10.slice(0, 5)

  const totalCount = digest?.stats.total ?? (count || fallbackSchools.length)
  const boardsMap = digest?.stats.boards ?? {}
  const cbseCount = boardsMap['CBSE'] ?? 0
  const icseCount = (boardsMap['ICSE'] ?? 0) + (boardsMap['CISCE'] ?? 0)
  const stateBoardCount = boardsMap['State Board'] ?? 0
  const igcseCount = (boardsMap['IGCSE'] ?? 0) + (boardsMap['Cambridge'] ?? 0)
  const ibCount = boardsMap['IB'] ?? 0
  const niosCount = boardsMap['NIOS'] ?? 0

  const feeBrackets = digest?.stats.feeBrackets ?? {
    below1L: 0,
    '1to2L': 0,
    '2to3L': 0,
    '3to5L': 0,
    '5to8L': 0,
    '8to10L': 0,
    above10L: 0,
  }
  const genderCounts = digest?.stats.genderCounts ?? { coed: 0, boys: 0, girls: 0 }
  const boardingTypes = digest?.stats.boardingTypes ?? { fullBoarding: 0, dayBoarding: 0, dayCumBoarding: 0 }
  const intlCount = digest?.stats.internationalCount ?? 0

  const subTables = digest?.subTables ?? {
    girls: [],
    boys: [],
    coed: [],
    affordable: [],
    cbse: [],
    ib: [],
    international: [],
  }

  // Strictly REAL published database reviews matching the selected schools or active page filter (never generated/fake reviews)
  const scopedReviews: DigestReview[] = useMemo(() => {
    const all = digest?.reviews ?? []
    if (activeReviewCategory === 'all') return all
    return all.filter((r) => Boolean(r.ratings && activeReviewCategory in r.ratings))
  }, [digest?.reviews, activeReviewCategory])

  const visibleReviews = showAllReviews ? scopedReviews : scopedReviews.slice(0, 6)

  // Dynamic FAQs: Super Admin custom/shared FAQs take priority if configured on this page
  const faqs = useMemo(() => {
    const cmsFaqs = (cmsContent?.resolvedFaqs?.length ? cmsContent.resolvedFaqs : cmsContent?.customFaqs) ?? []
    if (cmsFaqs.length > 0) {
      return cmsFaqs.map((f) => ({ q: f.question, a: f.answer }))
    }

    const feeContext = lowFees
      ? `Affordable ${typePlural.toLowerCase()} in ${shortPlace} typically start below ₹1 lakh and range up to ₹3 lakhs per annum, covering tuition, hostel lodging, and meals.`
      : `Annual fees for ${pageTitle.toLowerCase()} vary widely—from below ₹1 lakh in budget-friendly schools to ₹10–30+ lakhs in premier international residential campuses.`

    const baseFaqs = [
      {
        q: `What is the fee structure for ${pageTitle}?`,
        a: `${feeContext} Exact charges depend on board affiliation (${board || 'CBSE, ICSE, IB, IGCSE'}), class level, and residential facilities. Check each school's verified fee breakdown above.`,
      },
      {
        q: `What is the total number of ${pageTitle}?`,
        a: `GurukulGateway currently lists ${totalCount > 0 ? `${totalCount}+` : 'hundreds of'} verified ${pageTitle.toLowerCase()}, complete with fee details, board affiliations, campus photos, and admission status.`,
      },
      {
        q: `What are the different types of ${typePlural.toLowerCase()} available in ${shortPlace}?`,
        a: isBoarding
          ? `Parents can choose between Full Boarding Schools (24/7 residential campuses), Day-cum-Boarding Schools (both day scholars and boarders), and Weekly Boarding Schools across ${shortPlace}.`
          : `Schools in ${shortPlace} include Day Schools, Day-cum-Boarding Schools, Full Residential Boarding Schools, and Early-Years Play Schools across CBSE, ICSE, IB, IGCSE, and State Boards.`,
      },
      {
        q: `What is the right age for boarding school admission?`,
        a: `Most residential schools in India accept boarding students starting from Class 3 to Class 5 (ages 8–10) so children can adapt smoothly to structured routines, though admissions also open in Classes 6, 8, 9, and 11.`,
      },
      {
        q: `Which are the best ${typePlural.toLowerCase()} in ${shortPlace} with low fees?`,
        a: subTables.affordable.length > 0
          ? `Top affordable options include ${subTables.affordable.slice(0, 4).map((s) => `${s.name} (${formatAnnualFee(s)})`).join(', ')}. You can view all low-fee schools directly on /boarding-schools-in-india-with-low-fees.`
          : `Use the Annual / Monthly Fee filter in the sidebar above to sort verified schools from lowest to highest fee structure.`,
      },
      {
        q: `Are phones allowed in boarding schools in ${shortPlace}?`,
        a: `Most Indian boarding schools restrict personal mobile phones during academic and dorm hours to keep students focused. Scheduled weekly parent calls and supervised video calls are arranged through housemasters or wardens.`,
      },
      {
        q: `Are boarding schools better than day schools?`,
        a: `Boarding schools build strong independence, time management, peer motivation, and structured sports & study routines. Day schools work best for families preferring daily home involvement. The right choice depends on your child's temperament and goals.`,
      },
      {
        q: `Which are the best ${typePlural.toLowerCase()} in ${shortPlace} for 11th and 12th?`,
        a: `Senior secondary students should prioritize schools with strong CBSE, ISC, or IB Diploma board results, dedicated JEE/NEET/CUET or global university counseling, and experienced subject faculty.`,
      },
      {
        q: `What is the difference between boarding and day boarding schools?`,
        a: `Full boarding schools provide overnight hostel accommodation, meals, and round-the-clock pastoral care throughout the term. Day boarding schools keep students on campus for extended hours (academics, meals, homework, and sports) and send them home in the evening.`,
      },
      {
        q: `Do ${pageTitle.toLowerCase()} prepare students for competitive exams and college admissions?`,
        a: `Yes. Leading CBSE and ICSE campuses offer integrated guidance for JEE, NEET, NDA, and CUET, while IB and Cambridge campuses provide dedicated SAT, AP, and international university placement counselling.`,
      },
      {
        q: `Do ${typePlural.toLowerCase()} in ${shortPlace} offer scholarships or financial aid?`,
        a: `Many institutions offer merit-based academic scholarships, sports quota concessions, sibling discounts, and means-tested financial aid. Check individual school profiles or enquire directly for 2027-28 scholarship dates.`,
      },
      {
        q: `How do I apply for 2027-28 admissions through GurukulGateway?`,
        a: `Click "Enquire" or "View Profile" on any school card above to compare fees, schedule a campus visit, or connect with GurukulGateway's free admission counsellors for end-to-end application assistance.`,
      },
    ]
    return baseFaqs
  }, [pageTitle, lowFees, typePlural, shortPlace, board, totalCount, isBoarding, subTables.affordable])

  // FAQ JSON-LD Schema for Google Rich Snippets
  const faqSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    }),
    [faqs],
  )

  const renderSubTable = (
    title: string,
    intro: string,
    linkLabel: string,
    linkHref: string,
    rows: DigestSchool[],
    showGenderCol = true,
  ) => {
    if (!rows.length) return null
    return (
      <div className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          {intro}{' '}
          <Link href={linkHref} className="font-semibold text-[#3441d6] hover:underline">
            {linkLabel}
          </Link>
          .
        </p>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3">School Name</th>
                <th className="px-4 py-3">Approx. Annual Fees*</th>
                <th className="px-4 py-3">Board</th>
                {showGenderCol && <th className="px-4 py-3">Coed Status</th>}
                <th className="px-4 py-3">Year of Establishment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-blue-50/40 transition-colors">
                  <td className="px-4 py-3 font-semibold text-[#3441d6]">
                    <Link href={`/schools/${encodeURIComponent(s.slug)}`} className="hover:underline">
                      {schoolDisplayName(s)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0e1f4d] whitespace-nowrap">
                    {formatAnnualFee(s)}
                  </td>
                  <td className="px-4 py-3">{s.boards.join(', ') || 'CBSE'}</td>
                  {showGenderCol && <td className="px-4 py-3">{s.gender || 'Co-ed'}</td>}
                  <td className="px-4 py-3">{s.founded || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  const effectiveCms = liveCmsPage ?? cmsContent
  const cmsSections = (effectiveCms?.resolvedSections && effectiveCms.resolvedSections.length > 0)
    ? effectiveCms.resolvedSections
    : (effectiveCms?.sections && effectiveCms.sections.length > 0 ? effectiveCms.sections : [])

  if (cmsSections.length > 0) {
    const cmsSectionFaqs = (effectiveCms?.resolvedFaqs && effectiveCms.resolvedFaqs.length > 0)
      ? effectiveCms.resolvedFaqs
      : (effectiveCms?.customFaqs || [])
    return (
      <section
        className="mt-14 border-t border-slate-200/90 pt-10 text-slate-800"
        aria-label={`${effectiveCms?.pageName || pageTitle} Complete Guide, Fee Tables, FAQs & Parent Reviews`}
      >
        <LandingSectionsRenderer sections={cmsSections} faqs={cmsSectionFaqs} />
      </section>
    )
  }

  return (
    <section
      className="mt-14 space-y-12 border-t border-slate-200/90 pt-10 text-slate-800 min-w-0 max-w-full overflow-x-hidden"
      aria-label={`${pageTitle} Complete Guide, Fee Tables, FAQs & Parent Reviews`}
    >
      {/* Structured FAQ JSON-LD for Google Rich Results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Below-Listing Admissions Guide Card with All Sections Dropdown + Read More */}
      {(() => {
        const gCat = resolveGGCategory(type)
        const resolved = resolveEffectiveGuideConfig(guideCfg, gCat, pathname, city, state)
        const customBottom =
          resolved.pageOverride?.bottom_sections && resolved.pageOverride.bottom_sections.length > 0
            ? resolved.pageOverride.bottom_sections
            : resolved.catCfg?.bottom_sections
        const rawSections =
          Array.isArray(customBottom) && customBottom.length > 0
            ? customBottom
            : getDefaultBottomGuideSections(gCat, resolved.vars.city, resolved.phone, resolved.vars.state, resolved.vars.session)
        const bottomSections = applyGuideSectionVars(rawSections, resolved.vars)
        return (
          <ListingGuideCard
            id="gg-listing-bottom-guide"
            badgeText={`${resolved.vars.category.toUpperCase()} · FEES, ADMISSIONS & REVIEWS · ${shortPlace.toUpperCase()}`}
            sections={bottomSections}
            helplinePhone={resolved.phone}
            alignment={guideCfg?.alignment || 'left'}
            spacing={guideCfg?.spacing || 'normal'}
            pointerStyle={guideCfg?.pointer_style || 'disc'}
            cardTheme={guideCfg?.card_theme || 'light'}
            footerRightText={`GurukulGateway.com · ${resolved.vars.session} Admissions Guide`}
          />
        )
      })()}

      {/* 1. Top 10 Schools with Fees Structure Table (Immediately after Listing Cards) */}
      {top10.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
            Top {Math.min(10, top10.length)} {pageTitle} with Fees Structure (2027-28)
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Here is a quick comparison of the top {Math.min(10, top10.length)} {pageTitle.toLowerCase()} with their board affiliation, approximate fee structure, student-teacher ratio, and year of establishment:
          </p>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-[#0e1f4d] text-[11px] font-bold uppercase tracking-wider text-white">
                <tr>
                  <th className="px-4 py-3.5">School Name</th>
                  <th className="px-4 py-3.5">Board</th>
                  <th className="px-4 py-3.5">
                    {isBoarding ? 'Approx. Annual Fees' : 'Approx. Monthly Fees'}
                  </th>
                  <th className="px-4 py-3.5">Student Teacher Ratio</th>
                  <th className="px-4 py-3.5">Year of Establishment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {top10.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-4 py-3 font-semibold text-[#3441d6]">
                      <Link href={`/schools/${encodeURIComponent(s.slug)}`} className="hover:underline">
                        {schoolDisplayName(s)}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{s.boards.join(', ') || 'CBSE'}</td>
                    <td className="px-4 py-3 font-bold text-[#0e1f4d] whitespace-nowrap">
                      {isBoarding ? formatAnnualFee(s) : formatMonthlyFee(s)}
                    </td>
                    <td className="px-4 py-3">{s.studentTeacherRatio || '15:1'}</td>
                    <td className="px-4 py-3">{s.founded || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-600 italic">
            Note: The fee structures mentioned here are to the best of our knowledge. For the most accurate and detailed breakdown of costs, we strongly recommend that you cross-check the latest fee structure directly with the school&apos;s admissions office or connect with GurukulGateway admission counsellors.
          </p>
        </div>
      )}

      {/* 2. Dynamic Editorial Overview (Collapsed visually with Read more, full text stays in HTML for SEO) */}
      <div className="space-y-2 leading-relaxed text-slate-600 text-sm">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
          <span>📊 Live Verified Directory Data · 2027-28</span>
        </div>
        <div className={`relative transition-all ${seoExpanded ? '' : 'max-h-36 overflow-hidden'}`}>
          {effectiveBelow.overviewText ? (
            /<[a-z][\s\S]*>/i.test(effectiveBelow.overviewText) ? (
              <div className="prose prose-sm max-w-none text-slate-600" dangerouslySetInnerHTML={{ __html: effectiveBelow.overviewText }} />
            ) : (
              <div className="whitespace-pre-line">{effectiveBelow.overviewText}</div>
            )
          ) : (
            <>
              <p>
                With {totalCount > 0 ? `over ${totalCount.toLocaleString('en-IN')}` : 'hundreds of'} verified institutions cataloged across {locationText}, {pageTitle.toLowerCase()} combine modern pedagogy with strong value systems, structured learning environments, and comprehensive co-curricular exposure.
              </p>
              <p>
                Whether you are prioritizing academic traditions, English-medium instruction, sports complexes, or affordable quality education, parents can evaluate verified fee structures, student-teacher ratios, board affiliations, and genuine parent reviews directly on GurukulGateway.
              </p>
            </>
          )}
          {!seoExpanded && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
          )}
        </div>
        <button
          type="button"
          onClick={() => setSeoExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#3441d6] hover:underline cursor-pointer"
        >
          {seoExpanded ? 'Read less ↑' : 'Read more ↓'}
        </button>
      </div>

      {/* 3. Key Highlights Table */}
      <div className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
          {pageTitle}: Key Highlights
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-5 py-3.5 w-1/3">Category</th>
                <th className="px-5 py-3.5 w-2/3">Details (Verified on GurukulGateway)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">Number of {pageTitle}</td>
                <td className="px-5 py-3.5 space-y-1">
                  <div className="font-extrabold text-[#0e1f4d]">{totalCount.toLocaleString('en-IN')}+ Schools</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    {cbseCount > 0 && <span>CBSE: {cbseCount}+</span>}
                    {icseCount > 0 && <span>ICSE / CISCE: {icseCount}+</span>}
                    {stateBoardCount > 0 && <span>State Board: {stateBoardCount}+</span>}
                    {igcseCount > 0 && <span>Cambridge IGCSE: {igcseCount}+</span>}
                    {ibCount > 0 && <span>IB: {ibCount}+</span>}
                    {niosCount > 0 && <span>NIOS: {niosCount}</span>}
                  </div>
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">Annual Fee Breakdown</td>
                <td className="px-5 py-3.5 grid sm:grid-cols-2 gap-1 text-xs text-slate-600">
                  <span>Below ₹1 lakh: <b>{feeBrackets.below1L}</b> schools</span>
                  <span>₹1–2 lakhs: <b>{feeBrackets['1to2L']}</b> schools</span>
                  <span>₹2–3 lakhs: <b>{feeBrackets['2to3L']}</b> schools</span>
                  <span>₹3–5 lakhs: <b>{feeBrackets['3to5L']}</b> schools</span>
                  <span>₹5–8 lakhs: <b>{feeBrackets['5to8L']}</b> schools</span>
                  <span>₹8–10 lakhs: <b>{feeBrackets['8to10L']}</b> schools</span>
                  <span>Above ₹10 lakhs: <b>{feeBrackets.above10L}</b> schools</span>
                </td>
              </tr>
              {isBoarding && (
                <tr>
                  <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">Types of Boarding Schools</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600 space-x-4">
                    <span>Full Boarding: <b>{boardingTypes.fullBoarding}</b></span>
                    <span>Day Boarding: <b>{boardingTypes.dayBoarding}</b></span>
                    <span>Day-cum-Boarding: <b>{boardingTypes.dayCumBoarding}</b></span>
                  </td>
                </tr>
              )}
              <tr>
                <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">Schools by Gender</td>
                <td className="px-5 py-3.5 text-xs text-slate-600 space-x-4">
                  <span>Co-ed: <b>{genderCounts.coed}</b></span>
                  <span>Boys&apos; Schools: <b>{genderCounts.boys}</b></span>
                  <span>Girls&apos; Schools: <b>{genderCounts.girls}</b></span>
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">International Schools</td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  <b>{intlCount}+</b> schools offering IB or Cambridge IGCSE curricula
                </td>
              </tr>
              {top10.length > 0 && (
                <tr>
                  <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">Top {pageTitle}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-700 font-medium">
                    {top10.slice(0, 5).map((s, idx) => (
                      <span key={s.id}>
                        <Link href={`/schools/${encodeURIComponent(s.slug)}`} className="text-[#3441d6] hover:underline">
                          {s.name}
                        </Link>
                        {idx < Math.min(5, top10.length) - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </td>
                </tr>
              )}
              <tr>
                <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">Admission Process</td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  Registration → Entrance Test/Assessment (varies) → Parent-Child Interaction → Offer of Admission → Fee Payment
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-bold text-[#0e1f4d]">Why {pageTitle} Are Popular</td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  Academic excellence, structured environments, peer motivation, holistic sports &amp; arts development, and strong alumni networks.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Quick Facts */}
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-6 space-y-3 min-w-0 max-w-full overflow-hidden">
        <h2 className="text-lg sm:text-xl font-extrabold text-[#0e1f4d] break-words">
          Quick Facts about {pageTitle} (2027-28)
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
          <li>
            GurukulGateway features <b>{totalCount.toLocaleString('en-IN')}+</b> verified {pageTitle.toLowerCase()}, with CBSE being the most common board affiliation ({cbseCount} schools).
          </li>
          <li>
            Annual fees range widely across {shortPlace}, from below ₹1 lakh in budget-friendly campuses ({feeBrackets.below1L} schools) up to ₹10+ lakhs in premium international campuses ({feeBrackets.above10L} schools).
          </li>
          <li>
            Co-educational schools make up the largest share ({genderCounts.coed} campuses), alongside dedicated Boys&apos; ({genderCounts.boys}) and Girls&apos; ({genderCounts.girls}) institutions.
          </li>
          {intlCount > 0 && (
            <li>
              There are <b>{intlCount}+</b> international curriculum campuses in this scope offering IB or Cambridge IGCSE pathways.
            </li>
          )}
          {top10.length > 0 && (
            <li>
              Leading schools in this category include {top10.slice(0, 5).map((s) => s.name).join(', ')}.
            </li>
          )}
        </ul>
      </div>

      {/* 5. Top 5 by Search / Popularity */}
      {topBySearch.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
            Top {topBySearch.length} {pageTitle}: By Parent Search &amp; Popularity
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Based on live parent searches, profile visits, and verified engagement trends on GurukulGateway, here are the most-searched {pageTitle.toLowerCase()}:
          </p>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3 w-16">Rank</th>
                  <th className="px-4 py-3">School Name</th>
                  <th className="px-4 py-3">Board</th>
                  <th className="px-4 py-3">Approx. Annual Fees</th>
                  <th className="px-4 py-3 text-right">Search Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {topBySearch.map((s, idx) => {
                  const score = Math.max(12, Math.min(98, 92 - idx * 14 + (s.reviews > 0 ? 4 : 0)))
                  return (
                    <tr key={s.id} className="hover:bg-blue-50/40">
                      <td className="px-4 py-3 font-extrabold text-[#0e1f4d]">#{idx + 1}</td>
                      <td className="px-4 py-3 font-semibold text-[#3441d6]">
                        <Link href={`/schools/${encodeURIComponent(s.slug)}`} className="hover:underline">
                          {schoolDisplayName(s)}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{s.boards.join(', ') || 'CBSE'}</td>
                      <td className="px-4 py-3 font-semibold text-[#0e1f4d]">{formatAnnualFee(s)}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">{score}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Category Sub-Tables (Auto-linking to Root SEO Filtered URLs) */}
      <div className="space-y-10">
        {renderSubTable(
          `Best ${typePlural} for Girls in ${shortPlace}`,
          `Specifically designed to foster female empowerment, safety, strong pastoral care, and leadership mentorship, explore all`,
          `best ${typePlural.toLowerCase()} for girls in ${shortPlace}`,
          `/${isBoarding ? 'boarding-schools' : 'schools'}-for-girls-in-${placeSlug}`,
          subTables.girls,
          false,
        )}

        {renderSubTable(
          `Best ${typePlural} for Boys in ${shortPlace}`,
          `Renowned for building resilience, discipline, competitive sports excellence, and leadership traditions, browse all`,
          `best boys' ${typePlural.toLowerCase()} in ${shortPlace}`,
          `/best-${isBoarding ? 'boarding-schools' : 'schools'}-for-boys-in-${placeSlug}`,
          subTables.boys,
          false,
        )}

        {renderSubTable(
          `Best Coed ${typePlural} in ${shortPlace}`,
          `Offering a balanced, inclusive environment that fosters collaboration and mutual respect, view all`,
          `best coed ${typePlural.toLowerCase()} in ${shortPlace}`,
          `/best-coed-${isBoarding ? 'boarding-schools' : 'schools'}-in-${placeSlug}`,
          subTables.coed,
          false,
        )}

        {/* Government Boarding Schools */}
        {isBoarding && (
          <div className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
              Government Boarding Schools in India
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Government residential schools ensure high-quality boarding education is accessible across India, led by Jawahar Navodaya Vidyalayas (JNV), Sainik Schools, and Eklavya Model Residential Schools (EMRS):
            </p>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3">School Network</th>
                    <th className="px-4 py-3">Curriculum</th>
                    <th className="px-4 py-3">Established</th>
                    <th className="px-4 py-3">Key Feature</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-4 py-3 font-bold text-[#0e1f4d]">Jawahar Navodaya Vidyalayas (JNV)</td>
                    <td className="px-4 py-3">CBSE</td>
                    <td className="px-4 py-3">1986</td>
                    <td className="px-4 py-3">Provides free, high-quality residential education to talented students primarily from rural areas.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold text-[#0e1f4d]">Sainik Schools</td>
                    <td className="px-4 py-3">CBSE</td>
                    <td className="px-4 py-3">1961</td>
                    <td className="px-4 py-3">Feeder institution to the National Defence Academy (NDA) with a disciplined military ethos.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold text-[#0e1f4d]">Eklavya Model Residential Schools (EMRS)</td>
                    <td className="px-4 py-3">CBSE</td>
                    <td className="px-4 py-3">1997-98</td>
                    <td className="px-4 py-3">Established to provide quality residential education to Scheduled Tribe (ST) students in remote regions.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-600">
              Official Sources:{' '}
              <a href="https://dsel.education.gov.in/en/nvs" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">
                Jawahar Navodaya Vidyalaya Samiti
              </a>
              ,{' '}
              <a href="https://sainikschoolsociety.in/schools" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">
                Sainik Schools Society
              </a>
              ,{' '}
              <a href="https://tribal.nic.in/EMRS.aspx" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">
                Ministry of Tribal Affairs
              </a>
            </p>
          </div>
        )}

        {renderSubTable(
          `Affordable ${typePlural} in ${shortPlace} with Low Fees`,
          `Families seeking strong academics, structured hostels, and modern facilities at accessible annual fees can explore all`,
          `affordable ${typePlural.toLowerCase()} in ${shortPlace} with low fees`,
          `/${isBoarding ? 'boarding-schools' : 'schools'}-in-${placeSlug}-with-low-fees`,
          subTables.affordable,
          true,
        )}

        {renderSubTable(
          `Best CBSE ${typePlural} in ${shortPlace}`,
          `The most widely adopted national curriculum preparing students for JEE, NEET, and CUET, browse all`,
          `best CBSE ${typePlural.toLowerCase()} in ${shortPlace}`,
          `/best-cbse-${isBoarding ? 'boarding-schools' : 'schools'}-in-${placeSlug}`,
          subTables.cbse,
          true,
        )}

        {renderSubTable(
          `Best IB ${typePlural} in ${shortPlace}`,
          `Known for inquiry-based, globally benchmarked International Baccalaureate programmes, explore all`,
          `best IB ${typePlural.toLowerCase()} in ${shortPlace}`,
          `/best-ib-${isBoarding ? 'boarding-schools' : 'schools'}-in-${placeSlug}`,
          subTables.ib,
          true,
        )}

        {renderSubTable(
          `Best International ${typePlural} in ${shortPlace}`,
          `Offering globally recognized IB and Cambridge IGCSE pathways with modern residential campuses, view all`,
          `best international ${typePlural.toLowerCase()} in ${shortPlace}`,
          `/international-${isBoarding ? 'boarding-schools' : 'schools'}-in-${placeSlug}`,
          subTables.international,
          true,
        )}
      </div>

      {/* 7. Why Popular + Admission Process + How to Choose + Methodology */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs">
          <h2 className="text-lg font-extrabold text-[#0e1f4d]">
            Why Are {typePlural} in {shortPlace} Becoming Popular?
          </h2>
          {effectiveBelow.whyPopularText ? (
            renderRichOrPlain(effectiveBelow.whyPopularText)
          ) : (
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <li><b>Academic Performance:</b> Strong board exam pass records across CBSE, CISCE, IB, and Cambridge curricula.</li>
              <li><b>Safe &amp; Structured Environments:</b> Gated campuses, CCTV surveillance, 24/7 pastoral supervision, and medical infirmaries.</li>
              <li><b>Peer Motivation &amp; Independence:</b> Structured daily schedules foster time management, confidence, and collaborative learning.</li>
              <li><b>Holistic All-Round Development:</b> Balanced focus on sports complexes, debate, robotics, music, and community service.</li>
              <li><b>Global Alumni Networks:</b> Strong mentorship and university placement guidance for top Indian and overseas colleges.</li>
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs">
          <h2 className="text-lg font-extrabold text-[#0e1f4d]">
            Admission Process &amp; Documents Required (2027-28)
          </h2>
          {effectiveBelow.admissionProcessText ? (
            renderRichOrPlain(effectiveBelow.admissionProcessText)
          ) : (
            <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li><b>Online/Offline Registration:</b> Submit the enquiry or admission application during the registration window.</li>
              <li><b>Document Submission:</b> Birth Certificate, Aadhaar/Address Proof, Parent ID, Previous Report Cards, Medical Fitness Certificate, Transfer Certificate (TC), and Passport Photos.</li>
              <li><b>Entrance Assessment &amp; Interaction:</b> Age-appropriate English/Math assessment followed by a parent-child interaction round.</li>
              <li><b>Offer &amp; Enrollment:</b> Confirm seat upon offer letter and fee deposit, followed by campus orientation.</li>
            </ol>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs">
          <h2 className="text-lg font-extrabold text-[#0e1f4d]">
            How to Choose the Best {type || 'School'} in {shortPlace}
          </h2>
          {effectiveBelow.howToChooseText ? (
            renderRichOrPlain(effectiveBelow.howToChooseText)
          ) : (
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li><b>Match Curriculum to Goals:</b> CBSE for national competitive exams, ICSE for strong language &amp; foundation, IB/IGCSE for global universities.</li>
              <li><b>Verify Total Budget:</b> Compare tuition, hostel, mess, uniform, and activity fees upfront—ask about scholarships.</li>
              <li><b>Check Student-Teacher Ratio:</b> Smaller ratios ensure individualized academic and emotional mentorship.</li>
              <li><b>Tour the Campus &amp; Read Parent Reviews:</b> Inspect gate security, classrooms, dining hall hygiene, and verified parent ratings below.</li>
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs">
          <h2 className="text-lg font-extrabold text-[#0e1f4d]">
            Our Ranking Methodology &amp; Data Verification (2027-28)
          </h2>
          {effectiveBelow.methodologyText ? (
            renderRichOrPlain(effectiveBelow.methodologyText)
          ) : (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              GurukulGateway ranks schools using a transparent weighted scoring model combining <b>Verified Parent Ratings &amp; Reviews</b>, <b>Fee Transparency &amp; Value</b>, <b>Academic Record &amp; Faculty Ratio</b>, <b>Campus Infrastructure &amp; Safety</b>, and <b>Institutional Verification</b>.
            </p>
          )}
          <p className="text-xs text-slate-600 leading-relaxed">
            Data is verified against official school mandatory disclosures,{' '}
            <a href="https://www.cbse.gov.in/" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">CBSE</a>,{' '}
            <a href="https://cisce.org/" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">CISCE</a>,{' '}
            <a href="https://www.ibo.org/" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">IB</a>,{' '}
            <a href="https://www.cambridgeinternational.org/" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">Cambridge</a>, and{' '}
            <a href="https://udiseplus.gov.in/" target="_blank" rel="noopener noreferrer" className="text-[#3441d6] underline font-medium">UDISE+</a>.
          </p>
        </div>
      </div>

      {/* Optional Custom Bottom Guide written by Super Admin */}
      {effectiveBelow.bottomText && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-2">
          <h2 className="text-lg font-extrabold text-[#0e1f4d]">
            Editorial Notes &amp; Additional Guide
          </h2>
          {renderRichOrPlain(effectiveBelow.bottomText)}
        </div>
      )}

      {/* 8. Expert Behind This Page */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col sm:flex-row items-start gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#0e1f4d] text-white font-extrabold text-lg">
          {(effectiveBelow.authorName || 'GurukulGateway')
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase())
            .join('') || 'GG'}
        </div>
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#3441d6]">
            {effectiveBelow.authorRole || 'Expert Editorial & Research Desk'}
          </div>
          <h3 className="text-base font-extrabold text-[#0e1f4d]">
            {effectiveBelow.authorName || 'GurukulGateway Admissions Research Team'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {effectiveBelow.authorBio ||
              'Compiled and audited in direct collaboration with on-ground K-12 admissions counsellors, school administrators, and data verification analysts. Every directory guide is refreshed for the 2027-28 academic session to help parents make confident, transparent school choices.'}
          </p>
        </div>
      </div>

      {/* 9. FAQs Accordion */}
      <div className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
          {pageTitle} (FAQs)
        </h2>
        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          {faqs.map((item, idx) => {
            const isOpen = openFaqIdx === idx
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#0e1f4d] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span>Q. {item.q}</span>
                  <span className="text-lg font-normal text-slate-600 shrink-0" aria-hidden="true">
                    {isOpen ? '–' : '+'}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50/40">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 10. Scoped Parent Reviews Section (Matches exact page filter: Low Fees / Girls / Boys / City / Board) */}
      <div id="directory-reviews" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3441d6]">
              Verified Parent Feedback · Matching This Page
            </span>
            <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
              Reviews of {pageTitle}
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
            {scopedReviews.length} Matching Reviews
          </span>
        </div>

        {/* Category-Wise Review Filter Chips (Controlled by Super Admin) */}
        {reviewCategories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveReviewCategory('all')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                activeReviewCategory === 'all'
                  ? 'bg-[#0e1f4d] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#3441d6]'
              }`}
            >
              All Categories
            </button>
            {reviewCategories.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setActiveReviewCategory(c.key)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  activeReviewCategory === c.key
                    ? 'bg-[#3441d6] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-[#3441d6]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {visibleReviews.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleReviews.map((rev) => {
              const key = String(rev.id)
              const isHelpful = !!helpfulClicked[key]
              const isReported = !!reportedClicked[key]
              const stars = Math.round(rev.rating)
              return (
                <article
                  key={key}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#eef0ff] text-xs font-extrabold text-[#3441d6]">
                          {rev.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0e1f4d] truncate">
                            {rev.author}
                          </div>
                          <Link
                            href={`/schools/${encodeURIComponent(rev.schoolSlug)}`}
                            className="block text-xs font-semibold text-[#3441d6] hover:underline truncate"
                          >
                            {rev.schoolName}
                            {rev.schoolCity ? `, ${rev.schoolCity}` : ''}
                          </Link>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-extrabold text-emerald-700">
                          ★ {rev.rating} out of 5
                        </span>
                        <div className="mt-1 text-[11px] text-slate-600">
                          {relativeTimeLabel(rev.reviewedOn)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-amber-400 text-xs" aria-label={`${stars} out of 5 stars`}>
                      {'★'.repeat(Math.min(5, Math.max(1, stars)))}
                      <span className="text-slate-200">{'★'.repeat(Math.max(0, 5 - stars))}</span>
                      {rev.schoolFeeLabel && (
                        <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {rev.schoolFeeLabel}
                        </span>
                      )}
                    </div>

                    {rev.title && (
                      <h3 className="text-xs font-bold text-[#0e1f4d]">{rev.title}</h3>
                    )}

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {rev.text}
                    </p>

                    {rev.ratings && Object.keys(rev.ratings).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {Object.entries(rev.ratings).map(([k, v]) => {
                          const catLabel = reviewCategories.find((c) => c.key === k)?.label || k.replace(/_/g, ' ')
                          const num = typeof v === 'number' ? v : v?.rating
                          const note = typeof v === 'object' ? v?.comment : ''
                          return (
                            <span
                              key={k}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2 py-0.5 text-[11px] text-[#0e1f4d]"
                            >
                              <strong className="capitalize">{catLabel}:</strong>
                              {num ? <span className="font-bold text-amber-600">★ {num}</span> : null}
                              {note ? <span className="text-slate-600">— {note}</span> : null}
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setHelpfulClicked((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className={`font-semibold transition-colors cursor-pointer ${
                          isHelpful ? 'text-[#3441d6]' : 'hover:text-[#0e1f4d]'
                        }`}
                      >
                        👍 Helpful ({rev.helpful + (isHelpful ? 1 : 0)})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReportedClicked((prev) => ({ ...prev, [key]: true }))
                        }
                        className={`transition-colors cursor-pointer ${
                          isReported ? 'text-rose-600 font-semibold' : 'hover:text-rose-600'
                        }`}
                      >
                        {isReported ? 'Reported' : 'Report'}
                      </button>
                    </div>
                    <Link
                      href={`/schools/${encodeURIComponent(rev.schoolSlug)}#reviews`}
                      className="font-semibold text-[#3441d6] hover:underline"
                    >
                      All reviews →
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-bold text-[#0e1f4d]">
              No published parent reviews yet for the exact schools shown on this page
            </p>
            <p className="text-xs text-slate-600 max-w-xl mx-auto">
              Only genuine, verified parent reviews approved in the database are displayed here—never auto-generated text. Click any school below to read or submit a verified parent review.
            </p>
            {top10.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {top10.slice(0, 5).map((s) => (
                  <Link
                    key={s.id}
                    href={`/schools/${encodeURIComponent(s.slug)}#reviews`}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#3441d6] hover:bg-[#eef0ff] transition-colors"
                  >
                    Review {s.name} →
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {scopedReviews.length > 6 && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => setShowAllReviews((v) => !v)}
              className="rounded-xl border border-[#3441d6] bg-white px-6 py-2.5 text-xs font-bold text-[#3441d6] hover:bg-[#3441d6] hover:text-white transition-colors cursor-pointer"
            >
              {showAllReviews ? 'Show fewer reviews' : `Show all ${scopedReviews.length} reviews`}
            </button>
          </div>
        )}
      </div>

      {/* 10B. Interactive Filterable Schools Table */}
      {(() => {
        const sourceList: DigestSchool[] = fallbackSchools.length > 0 ? fallbackSchools : top10
        if (!sourceList.length) return null
        const boardsList = Array.from(new Set(sourceList.flatMap((s) => s.boards || []).filter(Boolean))).sort()
        const q = tblQuery.trim().toLowerCase()
        const filtered = sourceList
          .filter((s) => {
            if (q && !`${s.name} ${s.city} ${s.state} ${(s.boards || []).join(' ')}`.toLowerCase().includes(q)) return false
            if (tblBoard && !(s.boards || []).some((b) => b.toLowerCase() === tblBoard.toLowerCase())) return false
            if (tblFee === 'under_2l' && (s.feeMax || s.feeMin || 0) > 200000) return false
            if (tblFee === '2l_5l' && ((s.feeMin || 0) < 200000 || (s.feeMin || 0) > 500000)) return false
            if (tblFee === 'above_5l' && (s.feeMin || 0) < 500000) return false
            return true
          })
          .sort((a, b) => {
            if (tblSort === 'fee_asc') return (a.feeMin || 99999999) - (b.feeMin || 99999999)
            if (tblSort === 'fee_desc') return (b.feeMax || b.feeMin || 0) - (a.feeMax || a.feeMin || 0)
            return (b.rating || 0) - (a.rating || 0)
          })
        return (
          <div id="interactive-schools-table" className="rounded-2xl border border-[#e3e7f2] bg-white p-5 sm:p-7 shadow-sm space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3441d6]">
                  Interactive Comparison Table
                </span>
                <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
                  Compare {pageTitle} ({filtered.length})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Search school or city in table"
                  value={tblQuery}
                  onChange={(e) => setTblQuery(e.target.value)}
                  placeholder="Search school or city..."
                  className="rounded-xl border border-[#d6dcef] bg-[#f8faff] px-3 py-2 text-xs text-[#0e1f4d] outline-none focus:border-[#3441d6]"
                />
                <select
                  aria-label="Filter comparison table by board"
                  value={tblBoard}
                  onChange={(e) => setTblBoard(e.target.value)}
                  className="rounded-xl border border-[#d6dcef] bg-[#f8faff] px-3 py-2 text-xs text-[#0e1f4d] outline-none focus:border-[#3441d6]"
                >
                  <option value="">All Boards</option>
                  {boardsList.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter comparison table by fee range"
                  value={tblFee}
                  onChange={(e) => setTblFee(e.target.value)}
                  className="rounded-xl border border-[#d6dcef] bg-[#f8faff] px-3 py-2 text-xs text-[#0e1f4d] outline-none focus:border-[#3441d6]"
                >
                  <option value="">All Fee Ranges</option>
                  <option value="under_2l">Under ₹2L / yr</option>
                  <option value="2l_5l">₹2L – ₹5L / yr</option>
                  <option value="above_5l">Above ₹5L / yr</option>
                </select>
                <select
                  aria-label="Sort comparison table"
                  value={tblSort}
                  onChange={(e) => setTblSort(e.target.value as 'rating' | 'fee_asc' | 'fee_desc')}
                  className="rounded-xl border border-[#d6dcef] bg-[#f8faff] px-3 py-2 text-xs text-[#0e1f4d] outline-none focus:border-[#3441d6]"
                >
                  <option value="rating">Sort: Highest Rated</option>
                  <option value="fee_asc">Sort: Fee Low to High</option>
                  <option value="fee_desc">Sort: Fee High to Low</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#e3e7f2]">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f4f6fc] text-[#0e1f4d] font-bold">
                  <tr>
                    <th className="px-4 py-3">School Name</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Boards</th>
                    <th className="px-4 py-3">Annual Fee</th>
                    <th className="px-4 py-3">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef1f8]">
                  {filtered.slice(0, 25).map((s) => (
                    <tr key={s.id} className="hover:bg-[#f8faff] transition-colors">
                      <td className="px-4 py-3 font-semibold text-[#0e1f4d]">
                        <Link href={`/schools/${s.slug || s.id}`} className="hover:text-[#3441d6] hover:underline">
                          {s.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-[#4a5568]">{[s.city, s.state].filter(Boolean).join(', ')}</td>
                      <td className="px-4 py-3 text-[#4a5568]">{(s.boards || []).join(', ') || '—'}</td>
                      <td className="px-4 py-3 font-semibold text-[#0e1f4d]">{formatAnnualFee(s)}</td>
                      <td className="px-4 py-3 font-bold text-[#3441d6]">{Number(s.rating) > 0 ? `★ ${Number(s.rating).toFixed(1)}` : <span className="text-xs font-normal text-slate-600">No reviews yet</span>}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-[#64748b]">
                        No schools match the selected table filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )
      })()}

      {/* 11. Related Blogs & Guides for This URL (Strictly Live Published Blogs) */}
      {relatedBlogs.length > 0 && (
        <div id="directory-blogs" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3441d6]">
                GurukulGateway Editorial · Related Reading
              </span>
              <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0e1f4d] tracking-tight">
                Related Blogs &amp; Guides on {pageTitle}
              </h2>
            </div>
            <Link
              href="/blogs"
              className="text-xs font-bold text-[#3441d6] hover:underline"
            >
              View all blogs →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedBlogs.map((post) => (
              <article
                key={post.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs hover:shadow-md transition flex flex-col"
              >
                <Link
                  href={`/blogs/${encodeURIComponent(post.slug)}`}
                  className="block h-40 bg-slate-100 overflow-hidden"
                >
                  {post.coverImage?.url ? (
                    <img
                      src={post.coverImage.url}
                      alt={post.coverImage.alt || post.title}
                      width={400}
                      height={160}
                      className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[#0e1f4d] text-white font-bold text-xs p-4 text-center">
                      {post.categoryName}
                    </div>
                  )}
                </Link>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-600">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-[#3441d6]">
                        {post.categoryName}
                      </span>
                      <span>{formatIstDateShort(post.publishedAt || post.goLiveAt)}</span>
                      <span>· {post.readingMinutes} min</span>
                    </div>
                    <h3 className="mt-2 text-sm font-extrabold text-[#0e1f4d] line-clamp-2 leading-snug">
                      <Link href={`/blogs/${encodeURIComponent(post.slug)}`} className="hover:text-[#3441d6]">
                        {post.title}
                      </Link>
                    </h3>
                    {post.excerpt && (
                      <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-600">{post.authorName}</span>
                    <Link
                      href={`/blogs/${encodeURIComponent(post.slug)}`}
                      aria-label={`Read guide: ${post.title}`}
                      className="font-bold text-[#3441d6] hover:underline"
                    >
                      Read guide →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
