'use client'

import { useState, useEffect, type ReactNode } from 'react'
import Reveal from '@/components/home/Reveal'
import { useSchools } from '@/components/schools/SchoolsContext'
import type { ListedSchool } from '@/components/schools/types'
import { normalizeSchool, type ApiSchool } from '@/lib/api'
import SchoolCard from '@/components/home/SchoolCard'
import { toHomeSchool } from '@/components/home/live'

const RAW_API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? 'https://gurukul-backend-tgj8.onrender.com/api'
    : process.env.NODE_ENV === 'production'
      ? 'https://gurukul-backend-tgj8.onrender.com/api'
      : 'http://localhost:8000/api')
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const API_URL = RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`
import { parentsAlsoApplied, similarTo } from './data'
import { addressOf, resultsOf } from './extras'
import { IconDoc, IconDownload, IconMic, IconPin, IconSchool, IconTrend, IconUser } from './ProfileIcons'
import { useToast } from './Toast'
import { useAdmissionsModal } from './AdmissionsModalContext'
import { OUTLINE_BTN, PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'


function ResourceCard({ icon, title, text, onClick, href }: Readonly<{ icon: ReactNode; title: string; text: string; onClick?: () => void; href?: string }>) {
  const cls = 'group flex w-full items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#3441d6]/50 hover:shadow-md active:scale-[0.99]'
  const body = (
    <>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#eef0ff] text-[#3441d6]">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.87rem] font-bold leading-tight text-[#0e1f4d]">{title}</span>
        <span className="mt-0.5 block text-[0.83rem] text-slate-500">{text}</span>
      </span>
      <IconDownload className="h-[1.1rem] w-[1.1rem] shrink-0 text-[#3441d6] transition-transform duration-200 group-hover:translate-y-0.5" />
    </>
  )
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>
    : <button type="button" onClick={onClick} className={cls}>{body}</button>
}

function SchoolTiles({ list }: Readonly<{ list: readonly ListedSchool[] }>) {
  return (
    <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
      {list.slice(0, 6).map((s, i) => (
        <Reveal as="li" key={`${s.id}-${i}`} delay={(i % 3) * 90} variant="zoom">
          <SchoolCard school={toHomeSchool(s)} />
        </Reveal>
      ))}
    </ul>
  )
}

/** School results, resources, address, related schools and the counselling banner: the tail of the page. */
export default function Results({ school }: Readonly<{ school: ListedSchool }>) {
  const say = useToast()
  const { openCounselling } = useAdmissionsModal()
  const schools = useSchools()
  const [customAlso, setCustomAlso] = useState<ListedSchool[] | null>(null)
  const [customSimilar, setCustomSimilar] = useState<ListedSchool[] | null>(null)

  useEffect(() => {
    if (!school.id) return
    const ctrl = new AbortController()
    fetch(`${API_URL}/schools/${school.id}/related-picks`, { signal: ctrl.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (!body?.data) return
        if (Array.isArray(body.data.alsoApplied) && body.data.alsoApplied.length > 0) {
          setCustomAlso((body.data.alsoApplied as ApiSchool[]).map(normalizeSchool))
        }
        if (Array.isArray(body.data.similar) && body.data.similar.length > 0) {
          setCustomSimilar((body.data.similar as ApiSchool[]).map(normalizeSchool))
        }
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [school.id])

  const also = customAlso ?? parentsAlsoApplied(schools, school)
  const similar = customSimilar ?? similarTo(schools, school)
  const addr = addressOf(school)
  const mapsHref = addr.mapsHref

  const [approvedResources, setApprovedResources] = useState<Array<{ title: string; description?: string; url?: string }>>([])
  const [resultsConfig, setResultsConfig] = useState<{ showResults: boolean; results: any[] } | null>(null)

  useEffect(() => {
    try {
      const rawMedia = localStorage.getItem(`school_media_${school.id}`)
      if (rawMedia) {
        const parsed = JSON.parse(rawMedia)
        if (Array.isArray(parsed.documents)) {
          setApprovedResources(parsed.documents)
        }
      }
      const rawResults = localStorage.getItem(`school_results_config_${school.id}`)
      if (rawResults) {
        const parsed = JSON.parse(rawResults)
        setResultsConfig(parsed)
      }
    } catch {}
  }, [school.id])

  const isResultsEnabled = resultsConfig ? resultsConfig.showResults : Boolean((school as any).showResults)
  const results = isResultsEnabled ? (resultsConfig?.results?.length ? resultsConfig.results : resultsOf(school)) : []

  const rawResources = [...approvedResources, ...(school.resources ?? [])]
  const hasResources = rawResources.length > 0
  const [showAllResources, setShowAllResources] = useState(false)
  const displayResources = showAllResources ? rawResources : rawResources.slice(0, 3)

  return (
    <section id="results" className={`${SECTION} space-y-[1.4rem]`}>
      {results.length > 0 && hasResources ? (
        <div className="grid gap-[1.4rem] lg:grid-cols-2">
          <Reveal variant="left" className="h-full">
            <article className={`${PANEL} h-full`}>
              <PanelHeading icon={<IconTrend className="h-5 w-5" />} title="School Results" tint="#e8f0ff" color="#3441d6" />
              <p className={SUBTITLE_TOP}>How students have performed in board exams.</p>
              <div className="mt-5">
                <ul className="space-y-4">
                  {results.map((r) => (
                    <li key={`${r.level}-${r.year}`} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between text-[0.831rem] font-bold text-[#0e1f4d]"><span>{r.level} · {r.board} · {r.year}</span><span className="text-[#17775a]">{r.passPercent}% pass</span></div>
                      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-linear-to-r from-[#17775a] to-[#2f9a78]" style={{ width: `${r.passPercent}%` }} /></div>
                      <p className="mt-2 text-[0.804rem] text-slate-500">{r.distinction > 0 && <>Distinction: <b>{r.distinction}%</b> · </>}Top score: <b>{r.topScore}</b></p>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </Reveal>
          <Reveal variant="right" delay={100} className="h-full">
            <article className={`${PANEL} h-full`}>
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-3">
                  <span className="pop-in grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e8f0ff] text-[#3441d6]"><IconDoc className="h-5 w-5" /></span>
                  <h2 className="text-[clamp(1.068rem,0.87rem+0.8vw,1.385rem)] font-bold leading-tight tracking-tight text-[#0e1f4d]">Academic Resources</h2>
                </div>
                {rawResources.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllResources(!showAllResources)}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    {showAllResources ? 'Show less' : `+${rawResources.length - 3} View All`}
                  </button>
                )}
              </div>
              <p className={SUBTITLE_TOP}>Official documents and downloads from {school.name}.</p>
              <div className="mt-5 grid gap-3">
                {displayResources.map((r) => (
                  <ResourceCard
                    key={r.title + r.url}
                    icon={<IconDoc className="h-5 w-5" />}
                    title={r.title}
                    text={r.description || 'Official document from the school'}
                    {...(r.url ? { href: r.url } : { onClick: () => say(`Ask ${school.name} for ${r.title}`) })}
                  />
                ))}
              </div>
            </article>
          </Reveal>
        </div>
      ) : results.length > 0 ? (
        <Reveal>
          <article className={PANEL}>
            <PanelHeading icon={<IconTrend className="h-5 w-5" />} title="School Results" tint="#e8f0ff" color="#3441d6" />
            <p className={SUBTITLE_TOP}>How students have performed in board exams.</p>
            <div className="mt-5">
              <ul className="space-y-4">
                {results.map((r) => (
                  <li key={`${r.level}-${r.year}`} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between text-[0.831rem] font-bold text-[#0e1f4d]"><span>{r.level} · {r.board} · {r.year}</span><span className="text-[#17775a]">{r.passPercent}% pass</span></div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-linear-to-r from-[#17775a] to-[#2f9a78]" style={{ width: `${r.passPercent}%` }} /></div>
                    <p className="mt-2 text-[0.804rem] text-slate-500">{r.distinction > 0 && <>Distinction: <b>{r.distinction}%</b> · </>}Top score: <b>{r.topScore}</b></p>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </Reveal>
      ) : hasResources ? (
        <Reveal>
          <article className={PANEL}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <span className="pop-in grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e8f0ff] text-[#3441d6]"><IconDoc className="h-5 w-5" /></span>
                <h2 className="text-[clamp(1.068rem,0.87rem+0.8vw,1.385rem)] font-bold leading-tight tracking-tight text-[#0e1f4d]">Academic Resources</h2>
              </div>
              {rawResources.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllResources(!showAllResources)}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {showAllResources ? 'Show less' : `+${rawResources.length - 3} View All Resources`}
                </button>
              )}
            </div>
            <p className={SUBTITLE_TOP}>Official documents and downloads from {school.name}.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {displayResources.map((r) => (
                <ResourceCard
                  key={r.title + r.url}
                  icon={<IconDoc className="h-5 w-5" />}
                  title={r.title}
                  text={r.description || 'Official document from the school'}
                  {...(r.url ? { href: r.url } : { onClick: () => say(`Ask ${school.name} for ${r.title}`) })}
                />
              ))}
            </div>
          </article>
        </Reveal>
      ) : null}

      <Reveal>
        <article className={PANEL}>
          <PanelHeading icon={<IconPin className="h-5 w-5" />} title="Address & Contact" tint="#fde8ec" color="#e11d48" />
          <p className={SUBTITLE_TOP}>Address, phone and email, with directions to the school.</p>
          <div className="mt-5 grid items-stretch gap-6 lg:grid-cols-[1fr_1.35fr]">
            <div>
              <p className="flex items-center gap-3 border-b border-slate-200 pb-4 text-[0.934rem] text-[#0e1f4d]"><span className="text-[#3441d6]"><IconPin className="h-5 w-5" /></span>{addr.full}</p>
              <dl className="flex gap-10 border-b border-slate-200 py-4">
                <div><dt className="text-[0.804rem] text-slate-500">City</dt><dd className="mt-0.5 text-[0.91rem] font-bold text-[#0e1f4d]">{school.city}</dd></div>
                <div><dt className="text-[0.804rem] text-slate-500">State</dt><dd className="mt-0.5 text-[0.91rem] font-bold text-[#0e1f4d]">{school.state}</dd></div>
              </dl>
              <a href={mapsHref} target="_blank" rel="noopener noreferrer" className={`${OUTLINE_BTN} btn-shine btn-shine-dark mt-5 inline-flex items-center gap-2.5`}><IconPin className="h-[1.1rem] w-[1.1rem]" />Open in Maps</a>
            </div>
            <iframe
              title={`Map of ${school.name}`}
              src={addr.mapSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[18rem] w-full rounded-xl border-0"
            />
          </div>
        </article>
      </Reveal>

      {also.length > 0 && (
        <Reveal>
          <article className={PANEL}>
            <PanelHeading icon={<IconUser className="h-5 w-5" />} title="Parents also applied to" tint="#dcf5ee" color="#0f9d7a" />
            <p className={SUBTITLE_TOP}>Schools other parents looked at alongside this one.</p>
            <SchoolTiles list={also} />
          </article>
        </Reveal>
      )}

      {similar.length > 0 && (
        <Reveal>
          <article className={PANEL}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PanelHeading icon={<IconSchool className="h-5 w-5" />} title={`Similar schools in ${school.city}, ${school.state}`} tint="#e8f0ff" color="#3441d6" />
              <a
                href={`/explore-schools?state=${encodeURIComponent(school.state)}&city=${encodeURIComponent(school.city)}`}
                className="text-xs font-bold text-[#3441d6] hover:underline"
              >
                See more schools in {school.city}, {school.state} →
              </a>
            </div>
            <p className={SUBTITLE_TOP}>Other schools in {school.city}, {school.state} worth comparing with {school.name}.</p>
            <SchoolTiles list={similar} />
          </article>
        </Reveal>
      )}

      <Reveal variant="zoom">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-linear-to-r from-[#0f2a80] to-[#1f4fd0] px-5 py-3.5 text-white shadow-[0_14px_34px_rgba(15,42,128,.28)]">
          <div className="flex items-center gap-4">
            <span className="anim-ring grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15"><IconMic className="h-5 w-5" /></span>
            <div>
              <p className="text-[1.108rem] font-bold leading-tight">Talk to an Expert</p>
              <p className="text-[0.807rem] text-white/85">Free counselling on admissions, fees and school choice.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCounselling}
            className="btn-shine rounded-lg bg-[#f59e0b] px-5 py-2.5 text-[0.839rem] font-semibold text-[#14203f] shadow-md transition duration-200 hover:brightness-105 hover:shadow-lg active:scale-95 cursor-pointer"
          >
            Get Free Counselling
          </button>
        </div>
      </Reveal>
    </section>
  )
}
