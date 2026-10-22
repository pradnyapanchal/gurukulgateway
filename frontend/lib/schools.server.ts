import { cache } from 'react'
import type { ListedSchool } from '@/components/schools/types'
import { fetchAllSchools, getSchoolExtras, type SchoolExtrasData } from './api'

/**
 * Loads all schools from the backend for server components (layout, profile page).
 * cache() makes the layout and the page share one request per render.
 * If the backend is down this returns an empty list instead of crashing the whole site.
 */
export const loadSchools = cache(async (): Promise<ListedSchool[]> => {
  try {
    return await fetchAllSchools()
  } catch (error) {
    console.error('Could not load schools from the backend:', error)
    return []
  }
})

/** Reviews, facilities and photos of one school. Returns null if the backend is down, so the page falls back to its defaults. */
export const loadSchoolExtras = cache(async (id: number | string): Promise<SchoolExtrasData | null> => {
  try {
    return await getSchoolExtras(id)
  } catch (error) {
    console.error(`Could not load reviews/facilities/photos for school ${id}:`, error)
    return null
  }
})
