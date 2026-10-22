'use client'

import { useMemo } from 'react'
import { useSchools } from '@/components/schools/SchoolsContext'
import { recommendedSchools } from './live'
import SchoolShowcase from './SchoolShowcase'

/** Home page shows the 4 best matches taking admissions; the rest are on /browse/recommended. */
export default function RecommendedSchools() {
  const listed = useSchools()
  const schools = useMemo(() => recommendedSchools(listed, 500), [listed])
  return (
    <SchoolShowcase
      id="recommended"
      eyebrow="Recommended"
      title="Recommended for you"
      subtitle="Top-rated schools that are taking admissions right now."
      actionLabel="See all recommended schools"
      actionHref="/browse/recommended"
      schools={schools}
      surface="bg-[#f6f8fc]"
    />
  )
}
