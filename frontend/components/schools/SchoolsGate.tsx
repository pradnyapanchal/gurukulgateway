import type { ReactNode } from 'react'
import { loadHomeShowcase, loadRelatedSchools, loadSchools } from '@/lib/schools.server'
import { SchoolsProvider } from './SchoolsContext'

/**
 * Loads the school list only for the pages that use it (home sections, profile "related schools").
 * On /home, pass showcase so only ~180 curated cards + exact DB stats load instead of 4,991 schools.
 * On profile pages, pass scopedFilter so only up to 48 matching regional schools load.
 */
export default async function SchoolsGate({
  scopedFilter,
  showcase = false,
  children,
}: Readonly<{ scopedFilter?: { state?: string; type?: string }; showcase?: boolean; children: ReactNode }>) {
  if (showcase) {
    const { schools, homeStats } = await loadHomeShowcase()
    return (
      <SchoolsProvider schools={schools} homeStats={homeStats}>
        {children}
      </SchoolsProvider>
    )
  }
  const schools = scopedFilter
    ? await loadRelatedSchools(scopedFilter.state, scopedFilter.type)
    : await loadSchools()
  return <SchoolsProvider schools={schools}>{children}</SchoolsProvider>
}
