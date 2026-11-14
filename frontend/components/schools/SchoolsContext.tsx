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

    // Client-side fallback: If server-rendered static cache had 0 schools, fetch live schools from API!
    fetch('/api/schools?limit=300&sort=name')
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body && Array.isArray(body.data) && body.data.length > 0) {
          setSchools(body.data.map(normalizeSchool))
        }
      })
      .catch(() => null)
  }, [initialSchools])

  return <SchoolsContext.Provider value={schools}>{children}</SchoolsContext.Provider>
}

export const useSchools = (): readonly ListedSchool[] => useContext(SchoolsContext)
