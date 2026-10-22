'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef } from 'react'
import { cityArticles } from './cities'
import { useCity } from './CityContext'
import { ARTICLES } from './data'
import { Arrow, Pin } from './Icons'
import Reveal from './Reveal'
import SectionHeading from './SectionHeading'
import type { Article } from './types'

const SCROLL_STEP = 440 // approx. one card width + gap

const TONE: Record<Article['tone'], string> = {
  blue: 'text-[#1d3fb0]',
  green: 'text-[#0f766e]',
}

function ArticleCard({ article }: Readonly<{ article: Article }>) {
  const background = article.image
    ? `url(${article.image}), linear-gradient(135deg, ${article.fallbackColor}, #3a4a63)`
    : `linear-gradient(135deg, ${article.fallbackColor}, #3a4a63)`
  return (
    <Link
      href={article.href}
      className="group block w-[min(86vw,364px)] shrink-0 snap-start overflow-hidden rounded-[22px] border border-slate-200/60 bg-white shadow-[0_6px_24px_rgba(14,34,80,.07)] transition duration-300 hover:-translate-y-2 hover:shadow-[0_24px_50px_rgba(29,78,216,.18)]"
    >
      <div className="relative h-[224px] overflow-hidden bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.02] md:h-[250px]" style={{ backgroundImage: background }}>
        <span className={`absolute left-4 top-4 rounded-full bg-white px-3.5 py-1 text-[0.72rem] font-bold ${TONE[article.tone]}`}>{article.tag}</span>
        {article.city && (
          <span className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full bg-[#0b1f4d]/85 px-3 py-1 text-[0.72rem] font-semibold text-white backdrop-blur-sm">
            <Pin className="h-3 w-3" />{article.city}
          </span>
        )}
      </div>
      <div className="bg-white px-5 pb-5 pt-5 md:px-6">
        <h3 className="min-h-[3.2rem] text-h4 font-semibold leading-snug tracking-tight text-[#0e1f4d]">{article.title}</h3>
        <p className="mt-2 min-h-[3rem] text-[0.8rem] leading-relaxed text-slate-500">{article.excerpt}</p>
        <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-4">
          <span className="text-[0.8rem] font-bold text-brand">Read article</span>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#e6ecff] text-brand transition duration-300 group-hover:translate-x-1 group-hover:bg-brand group-hover:text-white">
            <Arrow />
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function NewsBlogs() {
  const scroller = useRef<HTMLDivElement>(null)
  const { city, setCity, openPicker } = useCity()
  // Stories for the selected city come first, followed by the national ones.
  const articles = useMemo(() => (city ? [...cityArticles(city), ...ARTICLES] : ARTICLES), [city])

  useEffect(() => {
    scroller.current?.scrollTo({ left: 0, behavior: 'auto' })
  }, [city])
  const scrollBy = (dir: -1 | 1) => scroller.current?.scrollBy({ left: dir * SCROLL_STEP, behavior: 'smooth' })

  return (
    <section id="news" className="bg-[#f6f8fc] py-14 md:py-20">
      <div className="container-x">
        <SectionHeading eyebrow="News & Blogs" title="Latest from the education desk" />
        <div className="mt-5 flex items-center justify-between gap-6">
          <p className="text-lead text-slate-500">
            {city ? `Stories for parents in ${city}, plus national guides and updates.` : 'Guides and updates to help you decide with confidence.'}
          </p>
          <div className="flex gap-3">
            {([-1, 1] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                aria-label={dir === -1 ? 'Previous articles' : 'Next articles'}
                onClick={() => scrollBy(dir)}
                className="grid h-11 w-11 place-items-center rounded-full border-2 border-[#0e1f4d] text-h4 text-[#0e1f4d] transition duration-200 hover:bg-[#0e1f4d] hover:text-white active:scale-90"
              >
                {dir === -1 ? '←' : '→'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-[0.84rem]" aria-live="polite">
          {city ? (
            <>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#e6ecff] px-4 py-1.5 font-semibold text-[#1d3fb0]"><Pin className="h-3.5 w-3.5" />Showing news for {city}</span>
              <button type="button" onClick={openPicker} className="font-semibold text-brand underline-offset-4 hover:underline">Change city</button>
              <button type="button" onClick={() => setCity(null)} className="font-semibold text-slate-500 underline-offset-4 hover:text-[#0e1f4d] hover:underline">Show all</button>
            </>
          ) : (
            <button type="button" onClick={openPicker} className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-1.5 font-semibold text-[#0e1f4d] transition hover:border-brand hover:text-brand active:scale-95">
              <Pin className="h-3.5 w-3.5" />Select your city for local news
            </button>
          )}
        </div>

        <div
          ref={scroller}
          className="mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-8 pt-2 [scrollbar-width:none] lg:gap-7"
        >
          {articles.map((a, i) => <Reveal key={a.id} delay={i * 100} className="shrink-0 snap-start"><ArticleCard article={a} /></Reveal>)}
        </div>

        <Link
          href="/news"
          className="btn-shine mt-2 inline-block rounded-xl border-2 border-[#0e1f4d] bg-white px-6 py-3 text-[0.84rem] font-semibold text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e1f4d] hover:text-white"
        >
          View all articles
        </Link>
      </div>
    </section>
  )
}
