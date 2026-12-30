import type { Scope } from './scope'
import type { SortKey } from '@/components/schools/filters'

const INDIAN_STATES = new Map<string, string>([
  ['andhra-pradesh', 'Andhra Pradesh'],
  ['arunachal-pradesh', 'Arunachal Pradesh'],
  ['assam', 'Assam'],
  ['bihar', 'Bihar'],
  ['chhattisgarh', 'Chhattisgarh'],
  ['goa', 'Goa'],
  ['gujarat', 'Gujarat'],
  ['haryana', 'Haryana'],
  ['himachal-pradesh', 'Himachal Pradesh'],
  ['jharkhand', 'Jharkhand'],
  ['karnataka', 'Karnataka'],
  ['kerala', 'Kerala'],
  ['madhya-pradesh', 'Madhya Pradesh'],
  ['maharashtra', 'Maharashtra'],
  ['manipur', 'Manipur'],
  ['meghalaya', 'Meghalaya'],
  ['mizoram', 'Mizoram'],
  ['nagaland', 'Nagaland'],
  ['odisha', 'Odisha'],
  ['punjab', 'Punjab'],
  ['rajasthan', 'Rajasthan'],
  ['sikkim', 'Sikkim'],
  ['tamil-nadu', 'Tamil Nadu'],
  ['telangana', 'Telangana'],
  ['tripura', 'Tripura'],
  ['uttar-pradesh', 'Uttar Pradesh'],
  ['uttarakhand', 'Uttarakhand'],
  ['west-bengal', 'West Bengal'],
  ['chandigarh', 'Chandigarh'],
  ['delhi', 'Delhi'],
  ['new-delhi', 'Delhi'],
  ['delhi-ncr', 'Delhi'],
  ['jammu-and-kashmir', 'Jammu and Kashmir'],
  ['puducherry', 'Puducherry'],
])

const CITY_ALIASES = new Map<string, string>([
  ['bangalore', 'Bengaluru'],
  ['bengaluru', 'Bengaluru'],
  ['bombay', 'Mumbai'],
  ['mumbai', 'Mumbai'],
  ['calcutta', 'Kolkata'],
  ['kolkata', 'Kolkata'],
  ['madras', 'Chennai'],
  ['chennai', 'Chennai'],
  ['poona', 'Pune'],
  ['pune', 'Pune'],
  ['gurgaon', 'Gurugram'],
  ['gurugram', 'Gurugram'],
  ['cochin', 'Kochi'],
  ['kochi', 'Kochi'],
  ['dehradun', 'Dehradun'],
  ['mussoorie', 'Mussoorie'],
  ['nainital', 'Nainital'],
  ['shimla', 'Shimla'],
  ['panchgani', 'Panchgani'],
  ['lonavala', 'Lonavala'],
  ['ooty', 'Ooty'],
  ['jaipur', 'Jaipur'],
  ['ajmer', 'Ajmer'],
  ['hyderabad', 'Hyderabad'],
  ['noida', 'Noida'],
  ['faridabad', 'Faridabad'],
  ['ghaziabad', 'Ghaziabad'],
  ['lucknow', 'Lucknow'],
  ['ahmedabad', 'Ahmedabad'],
  ['indore', 'Indore'],
  ['bhopal', 'Bhopal'],
  ['gwalior', 'Gwalior'],
  ['coimbatore', 'Coimbatore'],
  ['mysore', 'Mysuru'],
  ['mysuru', 'Mysuru'],
  ['nashik', 'Nashik'],
  ['nagpur', 'Nagpur'],
  ['surat', 'Surat'],
  ['vadodara', 'Vadodara'],
  ['patna', 'Patna'],
  ['varanasi', 'Varanasi'],
  ['pilani', 'Pilani'],
  ['almora', 'Almora'],
  ['sonipat', 'Sonipat'],
  ['rohtak', 'Rohtak'],
  ['darjeeling', 'Darjeeling'],
  ['kodaikanal', 'Kodaikanal'],
])

function toTitleCase(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export interface ParsedSeoListing {
  slug: string
  lockedScope: Scope
  feeTo: string
  international: boolean
  lowFees: boolean
  feeCapLabel: string
  topN: number | null
  defaultSort: SortKey | ''
  placeLabel: string
  breadcrumbLabel: string
  h1: string
  metaTitle: string
  metaDescription: string
  introParagraph: string
  session: string
}

/**
 * Parses root-level SEO listing URLs like:
 *   /boarding-schools-in-india-with-low-fees
 *   /boarding-schools-for-girls-in-india
 *   /best-boarding-schools-for-boys-in-india
 *   /best-coed-boarding-schools-in-india
 *   /top-10-schools-in-mumbai
 *   /best-cbse-boarding-schools-in-dehradun
 *   /affordable-boarding-schools-in-maharashtra
 *   /international-boarding-schools-in-bangalore
 * Returns null if the slug is not a school-listing SEO URL (so unknown URLs still 404).
 */
export function parseSeoListingSlug(rawSlug: string): ParsedSeoListing | null {
  const slug = decodeURIComponent(rawSlug || '')
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, '')

  // Must look like a school or college listing slug
  if (!slug || !/(^|-)(schools?|colleges?)(-|$)/.test(slug)) {
    return null
  }
  // Avoid matching single generic words already used by static pages
  if (slug === 'school' || slug === 'schools' || slug === 'top-schools' || slug === 'explore-schools') {
    return null
  }

  const session = '2027-28'
  const lockedScope: Scope = {}
  let work = slug

  // 1. Detect Top N prefix (e.g., top-10-, top-20-, top-5-)
  let topN: number | null = null
  const topMatch = work.match(/^top-(\d+)-/)
  if (topMatch) {
    topN = Number(topMatch[1])
    work = work.replace(/^top-\d+-/, '')
  }

  // 2. Detect low-fee / affordable / budget modifiers
  let lowFees = false
  let feeTo = ''
  let feeCapLabel = ''

  const underLakhMatch = work.match(/under-(\d+(?:-\d+)?)-lakhs?/)
  if (underLakhMatch) {
    const rawNum = underLakhMatch[1]!.replace('-', '.')
    const lakhs = Number(rawNum)
    if (Number.isFinite(lakhs) && lakhs > 0) {
      feeTo = String(Math.round(lakhs * 100000))
      feeCapLabel = `Under ₹${rawNum} Lakh`
      lowFees = true
    }
    work = work.replace(/-?under-\d+(?:-\d+)?-lakhs?/, '')
  }

  if (
    /(with-low-fees|low-fees|low-budget|affordable|budget-friendly|cheap|economical)/.test(work)
  ) {
    lowFees = true
    if (!feeTo) {
      feeTo = '300000'
      feeCapLabel = 'with Low Fees'
    }
    work = work.replace(
      /-?(with-low-fees|low-fees|low-budget|affordable|budget-friendly|cheap|economical)/g,
      '',
    )
  }

  // 3. Detect international modifier
  let international = false
  if (/(^|-)international(-|$)/.test(work)) {
    international = true
    work = work.replace(/(^|-)international(?=-|$)/g, '')
  }

  // 4. Detect Board
  if (/(^|-)cbse(-|$)/.test(work)) {
    lockedScope.board = 'CBSE'
    work = work.replace(/(^|-)cbse(?=-|$)/g, '')
  } else if (/(^|-)(icse|cisce)(-|$)/.test(work)) {
    lockedScope.board = 'ICSE'
    work = work.replace(/(^|-)(icse|cisce)(?=-|$)/g, '')
  } else if (/(^|-)ib(-board)?(-|$)/.test(work)) {
    lockedScope.board = 'IB'
    work = work.replace(/(^|-)ib(-board)?(?=-|$)/g, '')
  } else if (/(^|-)(igcse|cambridge)(-|$)/.test(work)) {
    lockedScope.board = 'IGCSE'
    work = work.replace(/(^|-)(igcse|cambridge)(?=-|$)/g, '')
  } else if (/(^|-)state-board(-|$)/.test(work)) {
    lockedScope.board = 'State Board'
    work = work.replace(/(^|-)state-board(?=-|$)/g, '')
  }

  // 5. Detect Gender
  if (/(for-girls|girls-only|all-girls|(^|-)girls(-|$))/.test(work)) {
    lockedScope.gender = 'Girls'
    work = work.replace(/-?(for-girls|girls-only|all-girls|girls)/g, '')
  } else if (/(for-boys|boys-only|all-boys|(^|-)boys(-|$))/.test(work)) {
    lockedScope.gender = 'Boys'
    work = work.replace(/-?(for-boys|boys-only|all-boys|boys)/g, '')
  } else if (/(co-ed|coed)/.test(work)) {
    lockedScope.gender = 'Co-ed'
    work = work.replace(/-?(co-ed|coed)/g, '')
  }

  // 6. Detect School / College Type
  if (/(^|-)engineering-colleges?(-|$)/.test(work)) {
    lockedScope.type = 'Engineering College'
  } else if (/(^|-)management-colleges?(-|$)/.test(work)) {
    lockedScope.type = 'Management College'
  } else if (/(^|-)colleges?(-|$)/.test(work)) {
    lockedScope.type = 'College'
  } else if (/(boarding|residential)/.test(work)) {
    lockedScope.type = 'Boarding School'
  } else if (/(^|-)day-schools?(-|$)/.test(work)) {
    lockedScope.type = 'Day School'
  } else if (/(^|-)(play-schools?|preschools?|pre-schools?)(-|$)/.test(work)) {
    lockedScope.type = 'Play School'
  }

  // 7. Extract Place after "-in-"
  let placeSlug = ''
  const inMatch = work.match(/-in-([a-z0-9-]+)$/)
  if (inMatch) {
    placeSlug = inMatch[1]!.replace(/-+$/, '')
  }

  let placeLabel = 'India'
  if (placeSlug && placeSlug !== 'india') {
    if (INDIAN_STATES.has(placeSlug)) {
      const stateName = INDIAN_STATES.get(placeSlug)!
      lockedScope.state = stateName
      placeLabel = stateName
    } else if (CITY_ALIASES.has(placeSlug)) {
      const cityName = CITY_ALIASES.get(placeSlug)!
      lockedScope.city = cityName
      placeLabel = cityName
    } else {
      const formatted = toTitleCase(placeSlug)
      lockedScope.city = formatted
      placeLabel = formatted
    }
  }

  // Build crisp, natural phrases for H1, Breadcrumb, Meta Title, Meta Description & Intro
  const typeNoun =
    lockedScope.type === 'Boarding School'
      ? 'Boarding Schools'
      : lockedScope.type === 'Day School'
        ? 'Day Schools'
        : lockedScope.type === 'Play School'
          ? 'Play Schools'
          : 'Schools'

  const prefixParts: string[] = []
  if (international) prefixParts.push('International')
  if (lockedScope.board) prefixParts.push(lockedScope.board)
  if (lockedScope.gender === 'Co-ed') prefixParts.push('Coed')

  const genderForPhrase =
    lockedScope.gender === 'Girls'
      ? 'for Girls'
      : lockedScope.gender === 'Boys'
        ? 'for Boys'
        : ''

  const coreBase = [...prefixParts, typeNoun, genderForPhrase]
    .filter(Boolean)
    .join(' ')

  const feeSuffix = lowFees ? (feeCapLabel || 'with Low Fees') : ''
  const locationPhrase = `in ${placeLabel}`

  const breadcrumbLabel = [coreBase, locationPhrase, feeSuffix]
    .filter(Boolean)
    .join(' ')

  const headingPrefix = topN ? `Top ${topN}` : 'Best'
  const h1 = `${headingPrefix} ${breadcrumbLabel} ${session}`

  const metaTitle = `${h1} | Fees, Rankings, Reviews & Admissions | GurukulGateway`

  const lowerPhrase = breadcrumbLabel.toLowerCase()
  const feeDetailSentence = lowFees
    ? `Compare verified affordable annual & monthly fee structures (${feeCapLabel === 'with Low Fees' ? 'under ₹3 Lakh' : feeCapLabel}), `
    : 'Compare verified 2027-28 fee structures, '

  const metaDescription = `Explore the ${headingPrefix.toLowerCase()} ${lowerPhrase} for ${session}. ${feeDetailSentence}boards, student-teacher ratios, parent ratings, authentic reviews, and direct admission details on GurukulGateway.`

  const decisionSubject =
    lockedScope.type === 'Boarding School'
      ? 'boarding school'
      : lockedScope.type === 'Day School'
        ? 'day school'
        : lockedScope.type === 'Play School'
          ? 'play school'
          : 'school'

  const introParagraph = `Choosing the best ${decisionSubject} is a big decision for any parent, especially as the definition of "best" can vary according to different needs. To help parents out, we have curated this list of the ${headingPrefix.toLowerCase()} ${lowerPhrase}, based on criteria like academic excellence, quality of infrastructure, extracurricular activities, safety, security, parent ratings, reviews, and more. Scroll down to compare schools, schedule visits, apply for admission & connect directly with schools via GurukulGateway and make an informed decision!`

  const defaultSort: SortKey | '' = lowFees ? 'fee-low' : ''

  return {
    slug,
    lockedScope,
    feeTo,
    international,
    lowFees,
    feeCapLabel,
    topN,
    defaultSort,
    placeLabel,
    breadcrumbLabel,
    h1,
    metaTitle,
    metaDescription,
    introParagraph,
    session,
  }
}
