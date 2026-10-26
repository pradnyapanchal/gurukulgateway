/**
 * Framework-free helpers for the school profile navigation (tabs, "View photos" links, deep links).
 * Section URLs look like /schools/<slug>/photos (no #hash). Kept free of React/Next imports so it can be tested on its own.
 */

/** Section ids in the order they appear on the page. */
export const PROFILE_SECTION_IDS: readonly string[] = ['overview', 'admissions', 'fee-structure', 'facilities', 'alumni', 'photos', 'reviews', 'results', 'faqs']

/** "/schools/welham-boys/photos" -> "/schools/welham-boys" (always the first two path segments). */
export function profileBase(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean)
  return '/' + parts.slice(0, 2).join('/')
}

/** "/schools/welham-boys/photos" -> "photos"; the plain profile URL -> null. Unknown words -> null. */
export function sectionFromPath(pathname: string): string | null {
  const parts = pathname.split('/').filter(Boolean)
  const last = parts[2]
  return last && PROFILE_SECTION_IDS.includes(last) ? last : null
}

export const sectionPath = (base: string, id: string): string => `${base}/${id}`

/** Real height of everything that sticks to the top: site header (--header-h) + the tab bar + a little air. */
export function stickyOffset(bar: HTMLElement | null): number {
  const header = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0
  return header + (bar?.offsetHeight ?? 0) + 8
}

export function targetTop(id: string, bar: HTMLElement | null): number | null {
  const el = document.getElementById(id)
  return el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - stickyOffset(bar)) : null
}

/**
 * Scrolls to a section, then re-measures once the scroll has settled (images and animated blocks above the target keep
 * changing the layout) and corrects the position. Returns a cancel function. onDone runs after the correction.
 */
export function scrollToSection(id: string, bar: HTMLElement | null, smooth: boolean, onDone?: () => void): () => void {
  const top = targetTop(id, bar)
  if (top === null) return () => undefined
  window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
  const timer = window.setTimeout(() => {
    const fixed = targetTop(id, bar)
    if (fixed !== null && Math.abs(fixed - window.scrollY) > 4) window.scrollTo({ top: fixed, behavior: 'auto' })
    onDone?.()
  }, smooth ? 750 : 150)
  return () => window.clearTimeout(timer)
}
