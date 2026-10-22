'use client'

import { createContext, useContext, type ReactNode } from 'react'
import type { ListedSchool } from './types'

/** Holds the schools loaded from the backend, so any client component can read them with useSchools(). */
const SchoolsContext = createContext<readonly ListedSchool[]>([])

export function SchoolsProvider({ schools, children }: Readonly<{ schools: readonly ListedSchool[]; children: ReactNode }>) {
  return <SchoolsContext value={schools}>{children}</SchoolsContext>
}

export const useSchools = (): readonly ListedSchool[] => useContext(SchoolsContext)
