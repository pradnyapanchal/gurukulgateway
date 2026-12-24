/**
 * Sections of the home page. Each one gets its own clean URL, e.g. /why-us.
 * The slug is also the element id of the section on the page.
 * To add a section: give it an id in its component and add the slug here.
 */
export const SECTION_SLUGS = [
  'search', 'categories', 'boards', 'featured', 'recommended', 'why-us',
  'budget', 'rankings', 'counselling', 'news', 'blogs', 'faq', 'list-your-school',
] as const

export type SectionSlug = (typeof SECTION_SLUGS)[number]

/** "/why-us" -> "why-us", "/home" or "/" -> "home", anything else -> null. */
export function sectionFromPath(pathname: string): SectionSlug | 'home' | null {
  const slug = pathname.replace(/^\/+|\/+$/g, '')
  if (slug === '' || slug === 'home') return 'home'
  return (SECTION_SLUGS as readonly string[]).includes(slug) ? (slug as SectionSlug) : null
}

/** Standalone routes that have their own dedicated page (not HomePage) so JumpBar must NOT hijack them. */
const STANDALONE_ROUTES = new Set(['news', 'blogs', 'counselling', 'faq', 'list-your-school'])

/** True ONLY for URLs that actually render the HomePage: /, /home, and in-page section routes. */
export function isHomePath(pathname: string): boolean {
  const slug = pathname.replace(/^\/+|\/+$/g, '')
  if (STANDALONE_ROUTES.has(slug)) return false
  return sectionFromPath(pathname) !== null
}
