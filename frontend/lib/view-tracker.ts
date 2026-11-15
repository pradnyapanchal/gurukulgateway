'use client'

import { useEffect, useState } from 'react'

/** Parse view string like '23.5K' or '1,440' or number to integer based on real data */
export function parseViews(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, Math.floor(raw))
  if (!raw || typeof raw !== 'string') return 0
  const clean = raw.trim().toUpperCase()
  if (clean.endsWith('K')) {
    const num = Number.parseFloat(clean.replace('K', ''))
    return Number.isFinite(num) ? Math.round(num * 1000) : 0
  }
  if (clean.endsWith('M')) {
    const num = Number.parseFloat(clean.replace('M', ''))
    return Number.isFinite(num) ? Math.round(num * 1000000) : 0
  }
  const parsed = Number.parseInt(clean.replace(/[^0-9]/g, ''), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

/** Format views with comma separators or K. All counts start from 0 views. */
export function formatViews(views: number): string {
  if (views === 1) return '1 view'
  if (views >= 10000) {
    return `${(views / 1000).toFixed(1)}K views`
  }
  return `${views.toLocaleString('en-IN')} views`
}

const STORAGE_PREFIX = 'gg_school_views_v2_'

/** Get current dynamic view count from real existing school views - starts at 0 */
export function getStoredViews(schoolId: number | string, fallback: unknown = 0): number {
  if (typeof window === 'undefined') return 0
  try {
    const key = `${STORAGE_PREFIX}${schoolId}`
    const stored = window.localStorage.getItem(key)
    if (stored !== null) {
      const val = Number.parseInt(stored, 10)
      if (Number.isFinite(val) && val >= 0) return val
    }

    // Clean up any legacy inflated keys (>1000) from earlier mock or seeded numbers
    try {
      window.localStorage.removeItem(`gg_school_views_${schoolId}`)
      window.localStorage.removeItem(`gg_live_views_${schoolId}`)
    } catch {}

    const base = parseViews(fallback)
    const initial = base > 0 ? base : 0
    window.localStorage.setItem(key, String(initial))
    return initial
  } catch {
    return 0
  }
}

/** Record a view (+1) and notify listeners */
export function incrementSchoolView(schoolId: number | string, fallback: unknown = 0): number {
  if (typeof window === 'undefined') return 1
  try {
    const key = `${STORAGE_PREFIX}${schoolId}`
    const current = getStoredViews(schoolId, fallback)
    const next = current + 1
    window.localStorage.setItem(key, String(next))
    window.dispatchEvent(new CustomEvent('gg-school-view-incremented', { detail: { schoolId, views: next } }))
    return next
  } catch {
    return 1
  }
}

/** Manually set view count from Super Admin or School Owner portal */
export function setManualSchoolViews(schoolId: number | string, count: number): number {
  const clean = Math.max(0, Math.floor(count))
  if (typeof window === 'undefined') return clean
  try {
    const key = `${STORAGE_PREFIX}${schoolId}`
    window.localStorage.setItem(key, String(clean))
    window.dispatchEvent(new CustomEvent('gg-school-view-incremented', { detail: { schoolId, views: clean } }))
    return clean
  } catch {
    return clean
  }
}

/** React hook for dynamic live views that automatically counts +1 when viewed */
export function useDynamicSchoolViews(schoolId: number | string, fallback: unknown = 0) {
  // Always start from 0 for all schools
  const [views, setViews] = useState<number>(0)

  useEffect(() => {
    // When viewed on client, increment by 1
    const nextViews = incrementSchoolView(schoolId, fallback)
    setViews(nextViews)

    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ schoolId: number | string; views: number }>
      if (String(custom.detail?.schoolId) === String(schoolId)) {
        setViews(custom.detail.views)
      }
    }

    window.addEventListener('gg-school-view-incremented', handler)
    return () => window.removeEventListener('gg-school-view-incremented', handler)
  }, [schoolId])

  return {
    views,
    formatted: formatViews(views),
  }
}
