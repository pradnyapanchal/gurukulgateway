/**
 * ONE helper for scoped listing pages. Used by: home sections (links), explore-schools page, sitemap.ts, lib/seo.ts.
 * Keep the text rules in sync with backend core/scope.py (scope_label / scope_seo).
 * Pure functions only: no imports, safe in server and client components.
 */
export const SCOPE_KEYS = ['state', 'city', 'board', 'type', 'gender'] as const
export type ScopeKey = (typeof SCOPE_KEYS)[number]
export type Scope = Partial<Record<ScopeKey, string>>

export const SCOPE_PAGE_SIZE = 12
export type ScopeSort = 'recommended' | 'fee-low' | 'rating'
export const SCOPE_SORTS: readonly { value: ScopeSort; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'fee-low', label: 'Fees low-high' },
  { value: 'rating', label: 'Rating' },
]
/** Sort value sent to /api/schools (see backend SCHOOL_SORTS). */
export const SORT_TO_API: Record<ScopeSort, string> = { recommended: 'recommended', 'fee-low': 'fee-low', rating: '-rating' }

/** Must match slugify() in backend core/scope_slugs.py. */
export const slugify = (v: string): string =>
  v.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const TYPE_SLUGS: Record<string, string> = { 'Day School': 'day', 'Boarding School': 'boarding', 'Play School': 'play' }
const GENDER_SLUGS: Record<string, string> = { Boys: 'boys', Girls: 'girls', 'Co-ed': 'coed' }
export const CLEAN_BASE = '/schools-in'

export const clean = (scope: Scope): Scope => {
  const out: Scope = {}
  for (const k of SCOPE_KEYS) {
    const v = scope[k]?.trim()
    if (v) out[k] = v
  }
  return out
}

/** Clean path for a scope, e.g. {state:'Maharashtra', board:'CBSE', type:'Boarding School'} -> /schools-in/maharashtra/cbse-boarding
 *  Returns null when a value has no usable slug (then the query-string URL is used instead). */
export function scopePath(scope: Scope): string | null {
  const c = clean(scope)
  if (Object.keys(c).length === 0) return null
  const place: string[] = []
  if (c.state) place.push(slugify(c.state))
  if (c.city) place.push(slugify(c.city))
  const mods = [c.board ? slugify(c.board) : '', c.type ? (TYPE_SLUGS[c.type] ?? slugify(c.type)) : '', c.gender ? (GENDER_SLUGS[c.gender] ?? slugify(c.gender)) : '']
    .filter(Boolean)
  const segs = [...(place.length ? place : ['india']), ...(mods.length ? [mods.join('-')] : [])]
  return segs.some((x) => x === '') ? null : `${CLEAN_BASE}/${segs.join('/')}`
}

/** THE shared helper. buildScopedUrl({state:'Maharashtra', board:'CBSE'}) -> /schools-in/maharashtra/cbse
 *  One scope = one URL (fixed segment order), so canonicals and the sitemap never disagree.
 *  page and sort go in the query string: ...?page=2&sort=rating */
export function buildScopedUrl(scope: Scope, opts: { page?: number; sort?: ScopeSort } = {}): string {
  const c = clean(scope)
  if (Object.keys(c).length === 0) return '/explore-schools'
  const extra = new URLSearchParams()
  if (opts.sort && opts.sort !== 'recommended') extra.set('sort', opts.sort)
  if (opts.page && opts.page > 1) extra.set('page', String(opts.page))
  const path = scopePath(c)
  if (path) {
    const q = extra.toString()
    return q ? `${path}?${q}` : path
  }
  // fallback (a value with no slug): query-string form, still a scoped page
  const qs = new URLSearchParams({ scope: '1' })
  for (const k of SCOPE_KEYS) if (c[k]) qs.set(k, c[k]!)
  for (const [k, v] of extra) qs.set(k, v)
  return `/explore-schools?${qs.toString()}`
}

/** Reads a scope out of Next searchParams. Returns null when the URL is not a scoped page. */
export function parseScope(sp: Record<string, string | string[] | undefined>): Scope | null {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined
  if (one('scope') !== '1') return null
  const c = clean(Object.fromEntries(SCOPE_KEYS.map((k) => [k, one(k)])) as Scope)
  return Object.keys(c).length ? c : null
}

/** "CBSE Boarding Schools in Maharashtra" */
export function scopeLabel(scope: Scope): string {
  const typ = (scope.type ?? 'School').replace(/ School$/, '')
  const noun = typ === 'School' ? 'Schools' : `${typ} Schools`
  const parts: string[] = []
  if (scope.board) parts.push(scope.board)
  if (scope.gender) parts.push(({ Boys: "Boys'", Girls: "Girls'", 'Co-ed': 'Co-ed' } as Record<string, string>)[scope.gender] ?? scope.gender)
  const label = [...parts, noun].join(' ')
  const where = [scope.city, scope.state].filter(Boolean).join(', ')
  return where ? `${label} in ${where}` : label
}

export function scopeSeo(scope: Scope, total: number, siteUrl: string) {
  const label = scopeLabel(scope)
  return {
    title: total ? `${label} (${total}) | GurukulGateway` : `${label} | GurukulGateway`,
    description: total
      ? `Browse ${total} ${label} on GurukulGateway. Compare fees, boards, ratings and admission details, then book free counselling.`
      : `${label}: no schools listed yet. Talk to our counsellors for help finding the right school.`,
    h1: total ? `${label} (${total})` : label,
    canonical: `${siteUrl.replace(/\/+$/, '')}${buildScopedUrl(scope)}`,
    noindex: total === 0,
  }
}

/** Breadcrumb trail built from the scope. */
export function scopeCrumbs(scope: Scope): { name: string; href?: string }[] {
  const crumbs: { name: string; href?: string }[] = [{ name: 'Home', href: '/home' }, { name: 'Schools', href: '/explore-schools' }]
  if (scope.state && (scope.city || scope.board || scope.type || scope.gender)) crumbs.push({ name: scope.state, href: buildScopedUrl({ state: scope.state }) })
  crumbs.push({ name: scopeLabel(scope) })
  return crumbs
}

const TYPE_WORDS: Record<string, string> = { Boarding: 'Boarding School', Day: 'Day School', Play: 'Play School' }
const GENDER_WORDS: Record<string, string> = { 'Co-ed': 'Co-ed', Girls: 'Girls', Boys: 'Boys' }

/** Turns footer search labels into scopes: "CBSE Schools in Pune", "IB Boarding Schools", "ICSE Girls Schools".
 *  Returns null for labels that are not a plain scope ("Low Fee CBSE Schools", "CBSE Schools with Hostel"). */
export function scopeFromSearchLabel(label: string): Scope | null {
  let m = /^([A-Za-z]+) Schools in (.+)$/.exec(label)
  if (m?.[1] && m[2]) return { board: m[1], city: m[2] }
  m = /^([A-Za-z]+) (Boarding|Day|Play) Schools$/.exec(label)
  if (m?.[1] && m[2]) return { board: m[1], type: TYPE_WORDS[m[2]] ?? m[2] }
  m = /^([A-Za-z]+) (Co-ed|Girls|Boys) Schools$/.exec(label)
  if (m?.[1] && m[2]) return { board: m[1], gender: GENDER_WORDS[m[2]] ?? m[2] }
  return null
}
