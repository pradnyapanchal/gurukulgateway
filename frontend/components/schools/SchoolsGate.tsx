import type { ReactNode } from 'react'
import { loadRelatedSchools, loadSchools } from '@/lib/schools.server'
import { SchoolsProvider } from './SchoolsContext'

/**
 * Loads the school list only for the pages that use it (home sections, profile "related schools").
 * On profile pages, pass scopedFilter so only up to 48 matching regional schools load instead of the entire catalog.
 */
export default async function SchoolsGate({
  scopedFilter,
  children,
}: Readonly<{ scopedFilter?: { state?: string; type?: string }; children: ReactNode }>) {
  const schools = scopedFilter
    ? await loadRelatedSchools(scopedFilter.state, scopedFilter.type)
    : await loadSchools()
  return <SchoolsProvider schools={schools}>{children}</SchoolsProvider>
}
