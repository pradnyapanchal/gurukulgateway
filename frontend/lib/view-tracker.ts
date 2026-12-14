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

const VIEW_API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'https://gurukul-backend-tgj8.onrender.com/api'
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const VIEW_API_URL = VIEW_API_BASE.endsWith('/api') ? VIEW_API_BASE : `${VIEW_API_BASE}/api`

/** React hook for dynamic live views that increments in PostgreSQL and respects Super Admin overrides */
const inFlightTrackRequests = new Map<string, Promise<number | null>>()

export function useDynamicSchoolViews(schoolId: number | string, fallback: unknown = 0) {
  const initialFallback = parseViews(fallback)
  const [views, setViews] = useState<number>(initialFallback)

  useEffect(() => {
    const baseVal = parseViews(fallback)
    // Always trust the latest server fallback (even when switching from higher Manual count back to lower Dynamic count)
    setViews(baseVal)
    if (!schoolId) return

    let active = true
    const idStr = String(schoolId)
    const key = `${STORAGE_PREFIX}${idStr}`

    // Share one in-flight promise across React Strict Mode double-mounts so the live count always updates
    let reqPromise = inFlightTrackRequests.get(idStr)
    if (!reqPromise) {
      reqPromise = fetch('/api/track-view', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId: idStr }),
      })
        .then(async (res) => {
          if (!res.ok) return null
          const json = await res.json().catch(() => null)
          const raw = json?.data?.views ?? json?.views
          return raw !== undefined && raw !== null ? parseViews(raw) : null
        })
        .catch(() => null)
        .finally(() => {
          setTimeout(() => {
            inFlightTrackRequests.delete(idStr)
          }, 1500)
        })
      inFlightTrackRequests.set(idStr, reqPromise)
    }

    reqPromise.then((serverViews) => {
      if (!active || serverViews === null) return
      setViews(serverViews)
      try {
        window.localStorage.setItem(key, String(serverViews))
        window.dispatchEvent(new CustomEvent('gg-school-view-incremented', { detail: { schoolId, views: serverViews } }))
      } catch {}
    })

    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ schoolId: number | string; views: number }>
      if (String(custom.detail?.schoolId) === idStr) {
        setViews(custom.detail.views)
      }
    }

    window.addEventListener('gg-school-view-incremented', handler)
    return () => {
      active = false
      window.removeEventListener('gg-school-view-incremented', handler)
    }
  }, [schoolId, fallback])

  return {
    views,
    formatted: formatViews(views),
  }
}
