import CategoryCards from './CategoryCards'
import Reveal from './Reveal'

export default function ExploreSchools() {
  return (
    <section id="categories" className="container-x pb-16 pt-6 md:pb-20">
      <Reveal>
        <p className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-brand">Categories</p>
        <h2 className="mt-3 text-h2 font-bold tracking-tight">Explore school type</h2>
        <p className="mt-2 text-lead text-slate-500">Pick a type, choose your state{'\u2009'}(and city for day and play schools), and see every filter on the results page.</p>
      </Reveal>
      <CategoryCards />
    </section>
  )
}
