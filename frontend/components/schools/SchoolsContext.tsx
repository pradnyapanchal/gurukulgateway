'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ListedSchool } from './types'
import { normalizeSchool } from '@/lib/api'

/** Holds the schools loaded from the backend, so any client component can read them with useSchools(). */
const SchoolsContext = createContext<readonly ListedSchool[]>([])

export function SchoolsProvider({ schools: initialSchools, children }: Readonly<{ schools: readonly ListedSchool[]; children: ReactNode }>) {
  const [schools, setSchools] = useState<readonly ListedSchool[]>(initialSchools)

  useEffect(() => {
    if (initialSchools && initialSchools.length > 0) {
      setSchools(initialSchools)
      return
    }

    // Client-side fallback: If SSR returned 0 schools, load all light pages via same-origin /api rewrite!
    let cancelled = false
    const fetchSchools = async () => {
      try {
        const res = await fetch('/api/schools?light=1&limit=300&sort=name&page=1')
        if (!res.ok) return
        const first = await res.json()
        if (!Array.isArray(first?.data) || first.data.length === 0) return
        const all = first.data.map(normalizeSchool)
        const pages = Math.min(Number(first?.meta?.pages ?? 1), 40)
        if (pages > 1) {
          const rest = await Promise.allSettled(
            Array.from({ length: pages - 1 }, (_, i) =>
              fetch(`/api/schools?light=1&limit=300&sort=name&page=${i + 2}`).then((r) => (r.ok ? r.json() : null)),
            ),
          )
          for (const r of rest) {
            if (r.status === 'fulfilled' && Array.isArray(r.value?.data)) {
              all.push(...r.value.data.map(normalizeSchool))
            }
          }
        }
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

  return <SchoolsContext.Provider value={schools}>{children}</SchoolsContext.Provider>
}

export const useSchools = (): readonly ListedSchool[] => useContext(SchoolsContext)
