'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ListedSchool } from './types'
import { normalizeSchool } from '@/lib/api'

export interface HomeStatsPayload {
  stats: readonly (readonly [string, string])[]
  boardCountsByType?: Record<string, Record<string, number>> | undefined
}

/** Holds the schools loaded from the backend, so any client component can read them with useSchools(). */
const SchoolsContext = createContext<readonly ListedSchool[]>([])
const HomeStatsContext = createContext<HomeStatsPayload | null>(null)

export function SchoolsProvider({
  schools: initialSchools,
  homeStats = null,
  children,
}: Readonly<{ schools: readonly ListedSchool[]; homeStats?: HomeStatsPayload | null; children: ReactNode }>) {
  const [schools, setSchools] = useState<readonly ListedSchool[]>(initialSchools)

  useEffect(() => {
    if (initialSchools && initialSchools.length > 0) {
      setSchools(initialSchools)
      return
    }

    // Client-side fallback: If SSR returned 0 schools, load showcase via same-origin /api rewrite!
    let cancelled = false
    const fetchSchools = async () => {
      try {
        const res = await fetch('/api/schools?light=1&limit=180&sort=popularity&page=1')
        if (!res.ok) return
        const first = await res.json()
        if (!Array.isArray(first?.data) || first.data.length === 0) return
        const all = first.data.map(normalizeSchool)
        if (!cancelled && all.length > 0) {
          setSchools(all)
        }
      } catch {}
    }

    fetchSchools()
    return () => {
      cancelled = true
    }
  }, [initialSchools])

  return (
    <HomeStatsContext.Provider value={homeStats}>
      <SchoolsContext.Provider value={schools}>{children}</SchoolsContext.Provider>
    </HomeStatsContext.Provider>
  )
}

export const useSchools = (): readonly ListedSchool[] => useContext(SchoolsContext)
export const useHomeStats = (): HomeStatsPayload | null => useContext(HomeStatsContext)
