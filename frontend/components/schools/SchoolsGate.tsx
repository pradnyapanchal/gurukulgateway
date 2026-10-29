import type { ReactNode } from 'react'
import { loadSchools } from '@/lib/schools.server'
import { SchoolsProvider } from './SchoolsContext'

/**
 * Loads the school list only for the pages that really use it (home sections, collections, profile "related schools").
 * The root layout no longer does, so the results page, login, admin... never wait for every school to download.
 */
export default async function SchoolsGate({ children }: Readonly<{ children: ReactNode }>) {
  const schools = await loadSchools()
  return <SchoolsProvider schools={schools}>{children}</SchoolsProvider>
}
