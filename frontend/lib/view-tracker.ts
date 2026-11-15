'use client'

import { useEffect, useState } from 'react'

/** Parse view string like '23.5K' or '1,440' or number to integer */
export function parseViews(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (!raw || typeof raw !== 'string') return 1240
  const clean = raw.trim().toUpperCase()
  if (clean.endsWith('K')) {
    const num = Number.parseFloat(clean.replace('K', ''))
    return Number.isFinite(num) ? Math.round(num * 1000) : 1240
  }
  if (clean.endsWith('M')) {
    const num = Number.parseFloat(clean.replace('M', ''))
    return Number.isFinite(num) ? Math.round(num * 1000000) : 1240
  }
  const parsed = Number.parseInt(clean.replace(/[^0-9]/g, ''), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1240
}

/** Format views with comma separators or K */
export function formatViews(views: number): string {
  if (views >= 10000) {
    return `${(views / 1000).toFixed(1)}K views`
  }
  return `${views.toLocaleString('en-IN')} views`
}

const STORAGE_PREFIX = 'gg_school_views_'

/** Get current dynamic view count */
export function getStoredViews(schoolId: number | string, fallback: unknown = 1240): number {
  if (typeof window === 'undefined') return parseViews(fallback)
  try {
    const key = `${STORAGE_PREFIX}${schoolId}`
    const stored = window.localStorage.getItem(key)
    if (stored) {
      const val = Number.parseInt(stored, 10)
      if (Number.isFinite(val) && val > 0) return val
    }
    const base = parseViews(fallback)
    window.localStorage.setItem(key, String(base))
    return base
  } catch {
    return parseViews(fallback)
  }
}

/** Record a view (+1) and notify listeners */
export function incrementSchoolView(schoolId: number | string, fallback: unknown = 1240): number {
  if (typeof window === 'undefined') return parseViews(fallback)
  try {
    const key = `${STORAGE_PREFIX}${schoolId}`
    const current = getStoredViews(schoolId, fallback)
    const next = current + 1
    window.localStorage.setItem(key, String(next))
    window.dispatchEvent(new CustomEvent('gg-school-view-incremented', { detail: { schoolId, views: next } }))
    return next
  } catch {
    return parseViews(fallback) + 1
  }
}

/** React hook for dynamic live views that automatically counts +1 when viewed */
export function useDynamicSchoolViews(schoolId: number | string, fallback: unknown = 1240) {
  const [views, setViews] = useState<number>(() => getStoredViews(schoolId, fallback))

  useEffect(() => {
    // Increment view count dynamically on visit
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
  }, [schoolId, fallback])

  return {
    raw: views,
    formatted: formatViews(views),
    compact: views >= 1000 ? `${(views / 1000).toFixed(1)}K` : String(views),
  }
}
