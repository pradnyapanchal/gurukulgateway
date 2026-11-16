import type { School } from '@/components/home/types'

export interface RankingWeights {
  ratingWeight: number
  reviewCountWeight: number
  viewsWeight: number
  completenessWeight: number
}

export const DEFAULT_RANKING_WEIGHTS: RankingWeights = {
  ratingWeight: 25,
  reviewCountWeight: 2,
  viewsWeight: 0.05,
  completenessWeight: 5,
}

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

export function numericRating(s: School): number {
  const r = Number.parseFloat(s.rating)
  return Number.isFinite(r) ? r : 0
}

/** Calculates composite score based on verified reviews, ratings, view counts, and completeness. */
export function calculateSchoolScore(s: School, weights: RankingWeights = DEFAULT_RANKING_WEIGHTS): number {
  const rating = numericRating(s)
  const reviews = s.reviews ?? 0
  const views = Number(s.views?.replace(/[^0-9]/g, '') || 0)
  const completeness = completenessScore(s)

  return (
    rating * weights.ratingWeight +
    reviews * weights.reviewCountWeight +
    views * weights.viewsWeight +
    completeness * weights.completenessWeight
  )
}

/** Ranked automatically by composite score (good reviews, review counts, views, and profile completeness). */
export function rankSchools(schools: readonly School[], weights?: RankingWeights): School[] {
  let activeWeights = weights || DEFAULT_RANKING_WEIGHTS

  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem('gg_ranking_weights')
      if (stored) {
        activeWeights = { ...activeWeights, ...JSON.parse(stored) }
      }
    } catch {}
  }

  return [...schools].sort((a, b) => {
    const scoreDiff = calculateSchoolScore(b, activeWeights) - calculateSchoolScore(a, activeWeights)
    if (Math.abs(scoreDiff) > 0.001) return scoreDiff
    return numericRating(b) - numericRating(a) || (b.reviews ?? 0) - (a.reviews ?? 0)
  })
}
