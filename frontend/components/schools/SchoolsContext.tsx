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
    const fetchSchools = async () => {
      try {
        const res = await fetch('/api/schools?limit=300&sort=name')
        if (res.ok) {
          const body = await res.json()
          if (Array.isArray(body?.data) && body.data.length > 0) {
            setSchools(body.data.map(normalizeSchool))
            return
          }
        }
      } catch {}

      try {
        const directRes = await fetch('https://gurukul-backend-tgj8.onrender.com/api/schools?limit=300&sort=name')
        if (directRes.ok) {
          const directBody = await directRes.json()
          if (Array.isArray(directBody?.data) && directBody.data.length > 0) {
            setSchools(directBody.data.map(normalizeSchool))
          }
        }
      } catch {}
    }

    fetchSchools()
  }, [initialSchools])

  return <SchoolsContext.Provider value={schools}>{children}</SchoolsContext.Provider>
}

export const useSchools = (): readonly ListedSchool[] => useContext(SchoolsContext)
