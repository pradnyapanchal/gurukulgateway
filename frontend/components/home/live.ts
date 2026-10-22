import type { ListedSchool, ListedGender } from '@/components/schools/types'
import { rankSchools } from '@/lib/ranking'
import { boardLabel, feeHeadline, parentRating, profileViews } from '@/components/profile/extras'
import type { Board, Category, CountOption, FeeBand, Gender, School, SchoolType } from './types'

/**
 * Turns the schools loaded from the backend into what the home-page sections show:
 * cards, board/fee/gender/category counts, featured and recommended lists, headline numbers.
 * Nothing here is hard-coded data; change the rules below to change how sections group schools.
 */

/** Boards shown as tiles (only the names are fixed; the counts come from the database). */
export const BOARD_NAMES = ['CBSE', 'ICSE', 'IB', 'Cambridge', 'IGCSE', 'State Board'] as const

export const FEE_BAND_LABELS: readonly FeeBand[] = ['Below ₹1 Lakh', '₹1 – 3 Lakhs', '₹3 – 5 Lakhs', '₹5 – 8 Lakhs', 'Above ₹8 Lakhs']
export const GENDER_LABELS: readonly Gender[] = ['Only Boys', 'Only Girls', 'Co-ed']
export const CATEGORY_LABELS: readonly Category[] = ['International curriculum', 'Budget friendly', 'Premium']

const GENDER_LABEL: Readonly<Record<ListedGender, Gender>> = { 'Co-ed': 'Co-ed', Boys: 'Only Boys', Girls: 'Only Girls' }

const LAKH = 100_000

/** Yearly fee band, using the starting fee. Schools that do not disclose fees have no band. */
export function feeBandOf(s: ListedSchool): FeeBand | undefined {
  if (s.feeMax === 0) return undefined
  if (s.feeMin < LAKH) return 'Below ₹1 Lakh'
  if (s.feeMin <= 3 * LAKH) return '₹1 – 3 Lakhs'
  if (s.feeMin <= 5 * LAKH) return '₹3 – 5 Lakhs'
  if (s.feeMin <= 8 * LAKH) return '₹5 – 8 Lakhs'
  return 'Above ₹8 Lakhs'
}

/** International curriculum, Budget friendly (up to ₹3 lakh a year) and Premium (from ₹5 lakh a year). */
export function categoriesOf(s: ListedSchool): Category[] {
  const out: Category[] = []
  if (s.international) out.push('International curriculum')
  if (s.feeMax > 0 && s.feeMax <= 3 * LAKH) out.push('Budget friendly')
  if (s.feeMin >= 5 * LAKH) out.push('Premium')
  return out
}

function highlightLine(s: ListedSchool): string {
  if (s.highlights && s.highlights[0]) return s.highlights[0]
  if (s.type === 'Boarding School') return 'Residential campus with hostel'
  if (s.type === 'Play School') return 'Safe, play-based early learning'
  return s.international ? 'International curriculum' : 'Day school with modern facilities'
}

/** A listed school as a home-page card. */
export function toHomeSchool(s: ListedSchool, badge?: string): School {
  const band = feeBandOf(s)
  const categories = categoriesOf(s)
  const place = s.area !== '' && s.area.toLowerCase() !== s.city.toLowerCase() ? `${s.area}, ${s.city}` : `${s.city}, ${s.state}`
  return {
    id: s.id,
    name: s.name,
    place,
    badge: badge ?? (s.admissionsOpen ? 'Admissions open' : 'Admissions closed'),
    type: s.type,
    classes: s.classes ? s.classes.replace(/\s*-\s*/, ' – ') : 'N/A',
    board: boardLabel(s),
    rating: s.rating > 0 ? s.rating.toFixed(1) : 'New',
    logo: s.initials,
    gender: GENDER_LABEL[s.gender],
    views: profileViews(s),
    parentRating: parentRating(s),
    fee: band,
    feeLabel: feeHeadline(s).label,
    feeText: feeHeadline(s).value,
    highlight: highlightLine(s),
    ...((s.reviews ?? 0) > 0 ? { reviews: s.reviews as number } : {}),
    ...(s.image ? { image: s.image } : {}),
    ...(categories.length > 0 ? { categories } : {}),
  }
}

export const homeSchools = (schools: readonly ListedSchool[]): School[] => schools.map((s) => toHomeSchool(s))

/** Number of schools that follow each board. */
export function boardCounts(schools: readonly ListedSchool[]): Board[] {
  return BOARD_NAMES.map((name) => ({ name, count: schools.filter((s) => s.boards.includes(name)).length }))
}

export function feeBandCounts(schools: readonly ListedSchool[]): CountOption<FeeBand>[] {
  return FEE_BAND_LABELS.map((label) => ({ label, count: schools.filter((s) => feeBandOf(s) === label).length }))
}

export function genderCounts(schools: readonly ListedSchool[]): CountOption<Gender>[] {
  return GENDER_LABELS.map((label) => ({ label, count: schools.filter((s) => GENDER_LABEL[s.gender] === label).length }))
}

export function categoryCounts(schools: readonly ListedSchool[]): CountOption<Category>[] {
  return CATEGORY_LABELS.map((label) => ({ label, count: schools.filter((s) => categoriesOf(s).includes(label)).length }))
}

export const countByType = (schools: readonly ListedSchool[], type: SchoolType): number => schools.filter((s) => s.type === type).length

/** Partner schools, best profiles first. */
export function featuredSchools(schools: readonly ListedSchool[]): School[] {
  return rankSchools(schools.filter((s) => s.partner).map((s) => toHomeSchool(s, '★ Featured')))
}

/** Best-ranked schools that are taking admissions. The first one gets a "Best match" badge. */
export function recommendedSchools(schools: readonly ListedSchool[], limit = 12): School[] {
  const pinned = new Set(schools.filter((s) => s.pinRecommended).map((s) => String(s.id)))
  const ranked = rankSchools(schools.filter((s) => s.admissionsOpen).map((s) => toHomeSchool(s)))
  const open = [...ranked.filter((s) => pinned.has(String(s.id))), ...ranked.filter((s) => !pinned.has(String(s.id)))].slice(0, limit) // admin-pinned schools come first
  return open.map((s, i) => (i === 0 ? { ...s, badge: '★ Best match' } : s))
}

/** The six figures in "Clarity you can check". */
export function statsOf(schools: readonly ListedSchool[]): readonly (readonly [value: string, label: string])[] {
  const cities = new Set(schools.map((s) => s.city.toLowerCase()))
  const states = new Set(schools.map((s) => s.state.toLowerCase()))
  const boards = new Set(schools.flatMap((s) => s.boards))
  return [
    [String(schools.length), 'Schools listed'],
    [String(cities.size), 'Cities covered'],
    [String(states.size), 'States covered'],
    [String(countByType(schools, 'Boarding School')), 'Boarding schools'],
    [String(boards.size), 'Boards & curricula'],
    [String(schools.filter((s) => s.partner).length), 'Featured schools'],
  ]
}

/** Cities that have schools of each type, busiest first (drives the Location drop-down). */
export function locationsByType(schools: readonly ListedSchool[]): Record<SchoolType, string[]> {
  const result: Record<SchoolType, string[]> = { 'Boarding School': [], 'Day School': [], 'Play School': [] }
  for (const type of Object.keys(result) as SchoolType[]) {
    const counts = new Map<string, number>()
    for (const s of schools) if (s.type === type) counts.set(s.city, (counts.get(s.city) ?? 0) + 1)
    result[type] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([city]) => city)
  }
  return result
}
