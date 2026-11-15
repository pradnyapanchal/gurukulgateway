'use client'

import { useMemo } from 'react'
import { useSchools } from '@/components/schools/SchoolsContext'
import { recommendedSchools } from './live'
import { useCity } from './CityContext'
import SchoolShowcase from './SchoolShowcase'

/** Home page shows the best matches taking admissions; the rest are on /browse/recommended. Driven by City selection when chosen. */
export default function RecommendedSchools() {
  const listed = useSchools()
  const { city } = useCity()

  const { schools, title, subtitle, actionLabel, actionHref } = useMemo(() => {
    if (city) {
      const cityFiltered = listed.filter(
        (s) => s.city.toLowerCase() === city.toLowerCase()
      )
      const recInCity = recommendedSchools(cityFiltered, 500)
      if (recInCity.length >= 2) {
        return {
          schools: recInCity,
          title: `Recommended in ${city}`,
          subtitle: `Top-rated schools in ${city} that are taking admissions right now.`,
          actionLabel: `See all recommended in ${city}`,
          actionHref: `/browse/recommended?city=${encodeURIComponent(city)}`,
        }
      }
      return {
        schools: recommendedSchools(listed, 500),
        title: 'Recommended for you',
        subtitle: `Showing top-rated schools taking admissions across India.`,
        actionLabel: 'See all recommended schools',
        actionHref: '/browse/recommended',
      }
    }
    return {
      schools: recommendedSchools(listed, 500),
      title: 'Recommended for you',
      subtitle: 'Top-rated schools that are taking admissions right now.',
      actionLabel: 'See all recommended schools',
      actionHref: '/browse/recommended',
    }
  }, [listed, city])

  return (
    <SchoolShowcase
      id="recommended"
      eyebrow="Recommended"
      title={title}
      subtitle={subtitle}
      actionLabel={actionLabel}
      actionHref={actionHref}
      schools={schools}
      surface="bg-[#f6f8fc]"
    />
  )
}
