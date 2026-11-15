'use client'

import { useMemo } from 'react'
import { useSchools } from '@/components/schools/SchoolsContext'
import { featuredSchools } from './live'
import { useCity } from './CityContext'
import SchoolShowcase from './SchoolShowcase'

/** Home page shows 4 featured schools; the rest are on /browse/featured. Driven by City selection when chosen. */
export default function FeaturedSchools() {
  const listed = useSchools()
  const { city } = useCity()

  const { schools, title, subtitle, actionLabel, actionHref } = useMemo(() => {
    if (city) {
      const cityFiltered = listed.filter(
        (s) => s.city.toLowerCase() === city.toLowerCase()
      )
      const featuredInCity = featuredSchools(cityFiltered)
      if (featuredInCity.length >= 2) {
        return {
          schools: featuredInCity,
          title: `Featured schools in ${city}`,
          subtitle: `Partner schools in ${city} with complete, verified profiles: photos, fees, results and alumni.`,
          actionLabel: `See all featured in ${city}`,
          actionHref: `/browse/featured?city=${encodeURIComponent(city)}`,
        }
      }
      return {
        schools: featuredSchools(listed),
        title: 'Featured schools',
        subtitle: `No featured partner schools in ${city} yet — showing popular featured schools across India.`,
        actionLabel: 'See all featured schools',
        actionHref: '/browse/featured',
      }
    }
    return {
      schools: featuredSchools(listed),
      title: 'Featured schools',
      subtitle: 'Partner schools with complete, verified profiles: photos, fees, results and alumni.',
      actionLabel: 'See all featured schools',
      actionHref: '/browse/featured',
    }
  }, [listed, city])

  return (
    <SchoolShowcase
      id="featured"
      eyebrow="Featured"
      title={title}
      subtitle={subtitle}
      actionLabel={actionLabel}
      actionHref={actionHref}
      schools={schools}
      surface="bg-white"
    />
  )
}
