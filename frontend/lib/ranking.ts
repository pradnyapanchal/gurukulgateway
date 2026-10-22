import type { School } from '@/components/home/types'

/** How many profile fields are filled in. */
export function completenessScore(s: School): number {
  return [
    s.image,
    s.reviews !== undefined,
    s.fee,
    s.gender,
    (s.categories?.length ?? 0) > 0,
    s.board !== 'Not disclosed',
    s.classes,
  ].filter(Boolean).length
}

function numericRating(s: School): number {
  const r = Number.parseFloat(s.rating)
  return Number.isFinite(r) ? r : 0
}

/** Ranked by profile completeness, then rating, then popularity (review count). */
export function rankSchools(schools: readonly School[]): School[] {
  return [...schools].sort(
    (a, b) =>
      completenessScore(b) - completenessScore(a) ||
      numericRating(b) - numericRating(a) ||
      (b.reviews ?? 0) - (a.reviews ?? 0),
  )
}
