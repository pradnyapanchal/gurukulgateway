'use client'

import { useMemo } from 'react'
import { useSchools } from '@/components/schools/SchoolsContext'
import { homeSchools } from './live'
import type { School } from './types'

/** All schools from the backend, shaped as home-page cards. */
export function useHomeSchools(): readonly School[] {
  const schools = useSchools()
  return useMemo(() => homeSchools(schools), [schools])
}
