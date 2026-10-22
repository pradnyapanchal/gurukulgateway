'use client'

import { useMemo } from 'react'
import { useSchools } from '@/components/schools/SchoolsContext'
import { featuredSchools } from './live'
import SchoolShowcase from './SchoolShowcase'

/** Home page shows 4 featured schools; the rest are on /browse/featured. */
export default function FeaturedSchools() {
  const listed = useSchools()
  const schools = useMemo(() => featuredSchools(listed), [listed])
  return (
    <SchoolShowcase
      id="featured"
      eyebrow="Featured"
      title="Featured schools"
      subtitle="Partner schools with complete, verified profiles: photos, fees, results and alumni."
      actionLabel="See all featured schools"
      actionHref="/browse/featured"
      schools={schools}
      surface="bg-white"
    />
  )
}
