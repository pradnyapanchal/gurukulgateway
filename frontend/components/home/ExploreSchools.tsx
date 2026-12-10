'use client'

import CategoryCards from './CategoryCards'
import Reveal from './Reveal'
import { useHomeSection } from './SectionHeading'

export default function ExploreSchools() {
  const sec = useHomeSection('categories')
  const eyebrow = sec?.eyebrow?.trim() || 'Categories'
  const title = sec?.title?.trim() || 'Explore school type'
  const subtitle =
    sec?.subtitle?.trim() ||
    'Pick a type, choose your state\u2009(and city for day and play schools), and see every filter on the results page.'

  return (
    <section id="categories" className="container-x pb-16 pt-6 md:pb-20">
      <Reveal>
        <p className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
        <h2 className="mt-3 text-h2 font-bold tracking-tight">{title}</h2>
        <p className="mt-2 text-lead text-slate-500">{subtitle}</p>
      </Reveal>
      <CategoryCards />
    </section>
  )
}
