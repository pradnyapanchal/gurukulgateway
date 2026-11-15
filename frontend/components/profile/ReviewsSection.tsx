'use client'

import { useState, type CSSProperties } from 'react'
import Reveal from '@/components/home/Reveal'
import { addReview, type ApiReview, type ReviewSummary } from '@/lib/api'
import type { ListedSchool } from '@/components/schools/types'
import { categoryScores, parameterScores, RATING_PARAMS, ratingWord, reviewFromDb, sentimentOf, type Review, type Sentiment } from './data'
import { IconPlus, IconStar, IconStarOutline } from './ProfileIcons'
import { useToast } from './Toast'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'

type Filter = 'all' | Sentiment

const SENTIMENT: Record<Sentiment, { label: string; emoji: string; pill: string }> = {
  good: { label: 'Good', emoji: '👍', pill: 'bg-[#dcf5e6] text-[#17775a]' },
  average: { label: 'Average', emoji: '😐', pill: 'bg-[#fdf0cf] text-[#9a5b07]' },
  bad: { label: 'Bad', emoji: '👎', pill: 'bg-[#fde3e3] text-[#b42318]' },
}
const AVATAR_COLORS = ['#2f7f9a', '#5b3fc4', '#a8772a', '#9b2c55', '#2a8a5b'] as const

/** Small five-star row, filled to the nearest whole star. */
function MiniStars({ rating }: Readonly<{ rating: number }>) {
  return (
    <span className="inline-flex gap-px text-[#f59e0b]" role="img" aria-label={`${rating} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < Math.round(rating) ? '' : 'text-slate-300'}><IconStar className="h-3 w-3" /></span>
      ))}
    </span>
  )
}

type Ratings = Readonly<Record<string, number>>

function WriteReview({ onSubmit }: Readonly<{ onSubmit: (rating: number, text: string, name: string, ratings: Ratings) => void }>) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [ratings, setRatings] = useState<Ratings>({})
  const [showFac, setShowFac] = useState(false)
  const rated = Object.values(ratings)
  const facAvg = rated.length > 0 ? Math.round(rated.reduce((a, b) => a + b, 0) / rated.length) : 0

  const submit = () => {
    // Overall stars are optional when facilities are rated: the average is used.
    const overall = rating || facAvg
    if (overall === 0) {
      setError('Please choose a star rating or rate at least one facility.')
      return
    }
    if (rated.length === 0 && text.trim().length < 10) {
      setError('Please write at least a short sentence (10 characters).')
      return
    }
    onSubmit(overall, text.trim(), name.trim(), ratings)
    setRating(0); setText(''); setName(''); setError(''); setRatings({}); setShowFac(false); setOpen(false)
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-[#fbfcff] transition-shadow duration-300 hover:shadow-[0_6px_18px_rgba(14,34,80,.06)]">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
        <span className="flex items-center gap-3 text-[0.989rem] font-bold text-slate-600"><span className="text-[#d98a0b]"><IconStarOutline className="h-5 w-5" /></span>Write a review</span>
        <span className="flex items-center gap-3 text-[0.791rem] text-slate-400">Share your experience<IconPlus className={`h-4 w-4 text-[#3441d6] transition-transform duration-300 ${open ? 'rotate-45' : ''}`} /></span>
      </button>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-4 border-t border-slate-200 px-5 py-5">
            <div role="radiogroup" aria-label="Your rating" className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} tabIndex={open ? 0 : -1} onClick={() => setRating(n)} className={`transition duration-150 hover:scale-125 active:scale-90 ${n <= rating ? 'text-[#f59e0b]' : 'text-slate-300'}`}>
                  <IconStar className="h-7 w-7" />
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-slate-200 bg-white">
              <button type="button" aria-expanded={showFac} tabIndex={open ? 0 : -1} onClick={() => setShowFac((o) => !o)} className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[0.8rem] font-semibold text-[#0e1f4d]">
                <span>Rate facilities <span className="font-normal text-slate-500">(campus, food, library…)</span></span>
                <span className="text-[0.74rem] font-medium text-[#3441d6]">{rated.length > 0 ? `${rated.length} rated` : showFac ? 'Hide' : 'Optional'}</span>
              </button>
              {showFac && (
                <ul className="grid gap-x-6 gap-y-1 border-t border-slate-200 px-3.5 py-2 sm:grid-cols-2">
                  {RATING_PARAMS.map(([key, label]) => (
                    <li key={key} className="flex items-center justify-between gap-3 py-1 text-[0.78rem] text-slate-700">
                      <span className="min-w-0 truncate">{label}</span>
                      <span role="radiogroup" aria-label={`${label} rating`} className="flex shrink-0 items-center">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" role="radio" aria-checked={ratings[key] === n} aria-label={`${label}: ${n} star${n > 1 ? 's' : ''}`} onClick={() => setRatings((r) => (r[key] === n ? Object.fromEntries(Object.entries(r).filter(([k]) => k !== key)) : { ...r, [key]: n }))} className={`p-0.5 transition hover:scale-110 ${n <= (ratings[key] ?? 0) ? 'text-[#f59e0b]' : 'text-slate-300'}`}>
                            <IconStar className="h-4 w-4" />
                          </button>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <input value={name} onChange={(e) => setName(e.target.value)} tabIndex={open ? 0 : -1} placeholder="Your name (optional)" className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[0.839rem] transition focus:border-[#3441d6] focus:outline-none focus:ring-4 focus:ring-[#3441d6]/15" />
            <textarea value={text} onChange={(e) => setText(e.target.value)} tabIndex={open ? 0 : -1} rows={3} placeholder="What was your experience like?" className="w-full resize-y rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[0.839rem] transition focus:border-[#3441d6] focus:outline-none focus:ring-4 focus:ring-[#3441d6]/15" />
            {error && <p role="alert" className="animate-dropdown text-[0.83rem] text-red-600">{error}</p>}
            <button type="button" tabIndex={open ? 0 : -1} onClick={submit} className="btn-shine rounded-lg bg-[#3441d6] px-6 py-2.5 text-[0.839rem] font-semibold text-white transition duration-200 hover:bg-[#2a35b8] hover:shadow-lg hover:shadow-indigo-600/25 active:scale-95">Submit review</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Reviews({ school, reviews: saved, summary }: Readonly<{ school: ListedSchool; reviews?: readonly ApiReview[] | undefined; summary?: ReviewSummary | undefined }>) {
  const say = useToast()
  // Reviews saved in the database win. When no genuine reviews exist, mark as 'New' with zero fake reviews.
  const real = (saved ?? []).map(reviewFromDb)
  const [reviews, setReviews] = useState<readonly Review[]>(real)
  const [filter, setFilter] = useState<Filter>('all')
  const hasReal = reviews.length > 0
  // Headline score: average of the saved reviews, or 'New' if 0 reviews
  const headline = hasReal && summary && summary.count > 0 ? summary.average : hasReal ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) : 0
  const fromParams = parameterScores({ ...(school.ratingParameters ?? {}), ...(summary?.parameters ?? {}) })
  const scores = fromParams.length > 0 ? fromParams : hasReal ? categoryScores(headline) : []
  const count = (f: Filter) => (f === 'all' ? reviews.length : reviews.filter((r) => sentimentOf(r.rating) === f).length)
  const shown = filter === 'all' ? reviews : reviews.filter((r) => sentimentOf(r.rating) === filter)

  const add = (rating: number, text: string, name: string, ratings: Ratings) => {
    // Shown straight away; also saved to the database so it is there on the next visit.
    setReviews((prev) => [{ id: `u${prev.length}`, who: name || 'You', rating, when: 'Just now', text, sample: false, color: AVATAR_COLORS[prev.length % AVATAR_COLORS.length] ?? '#2f7f9a' }, ...prev])
    setFilter('all')
    addReview(school.slug ?? school.id, { author: name || 'Anonymous parent', rating, text, role: 'Parent', ...(Object.keys(ratings).length > 0 ? { ratings } : {}) })
      .then(() => say('Thanks! Your review has been saved.'))
      .catch(() => say('Your review is shown on this page, but could not be saved right now.'))
  }

  const filters: readonly [Filter, string][] = [['all', 'All'], ['good', '👍 Good'], ['average', '😐 Average'], ['bad', '👎 Bad']]

  return (
    <section id="reviews" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconStarOutline className="h-5 w-5" />} title="Parent Ratings & Reviews" tint="#fdf1d2" color="#d98a0b" />
          <p className={SUBTITLE_TOP}>Verified parent experiences and ratings.</p>

          <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(17rem,23.5rem)_1fr]">
            <Reveal variant="left">
              <div className="rounded-xl border border-slate-200 bg-[#fffdf6] px-6 py-5">
                <div className="flex items-center gap-5">
                  {hasReal ? (
                    <>
                      <p className="text-[2.848rem] font-bold leading-none text-[#0e1f4d]">{headline.toFixed(1)}</p>
                      <div>
                        <span className="flex gap-0.5 text-[#f59e0b]" aria-hidden="true">
                          {Array.from({ length: 5 }, (_, i) => (
                            <span key={i} className={i < Math.round(headline) ? '' : 'text-slate-300'}>
                              <IconStar className="h-[1.05rem] w-[1.05rem]" />
                            </span>
                          ))}
                        </span>
                        <p className="mt-1.5 text-[0.807rem] text-slate-500">
                          {reviews.length} parent review{reviews.length > 1 ? 's' : ''}
                        </p>
                        <span className="mt-2 inline-block rounded-full border border-[#a5dfc6] bg-[#e1f6ec] px-3 py-0.5 text-[0.83rem] font-semibold text-[#17775a]">
                          {ratingWord(headline)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div>
                      <span className="inline-block rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-sm font-extrabold text-emerald-700 uppercase tracking-wider">
                        New Listing
                      </span>
                      <p className="mt-2 text-sm font-semibold text-[#0e1f4d]">
                        No parent reviews yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        Be the first verified parent to submit a review for {school.name}.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {scores.length > 0 && (
                <ul className="mt-5 space-y-3">
                  {scores.map(([label, score]) => (
                    <li key={label} className="flex items-center gap-4 text-[0.87rem]">
                      <span className="w-[8.2rem] shrink-0 font-medium text-[#0e1f4d]">{label}</span>
                      <span className="h-[0.4rem] flex-1 overflow-hidden rounded-full bg-slate-200">
                        <span className="grow-x block h-full rounded-full bg-linear-to-r from-[#2563eb] to-[#14b8a6]" style={{ width: `${(score / 5) * 100}%` }} />
                      </span>
                      <span className="w-8 shrink-0 text-right font-bold text-[#0e1f4d]">{score.toFixed(1)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Reveal>

            <Reveal variant="right" delay={100}>
              {hasReal ? (
                <>
                  <div role="tablist" aria-label="Filter reviews" className="flex flex-wrap gap-2.5">
                    {filters.map(([f, label]) => (
                      <button
                        key={f}
                        type="button"
                        role="tab"
                        aria-selected={filter === f}
                        onClick={() => setFilter(f)}
                        className={`rounded-full border px-4 py-1.5 text-[0.839rem] font-semibold transition duration-200 active:scale-95 ${
                          filter === f
                            ? 'border-[#2747e0] bg-[#2747e0] text-white shadow-md shadow-blue-600/25'
                            : 'border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-[#2747e0] hover:text-[#2747e0]'
                        }`}
                      >
                        {label} ({count(f)})
                      </button>
                    ))}
                  </div>

                  <ul key={filter} className="mt-3 max-h-[23.5rem] overflow-y-auto pr-2 [scrollbar-width:thin]">
                    {shown.map((r, i) => {
                      const sent = SENTIMENT[sentimentOf(r.rating)]
                      return (
                        <li key={r.id} className="anim-row border-t border-slate-200 py-4 first:border-t-0" style={{ '--row-delay': `${i * 70}ms` } as CSSProperties}>
                          <div className="flex items-start gap-4">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[0.91rem] font-bold text-white" style={{ background: r.color }}>{r.who.charAt(0)}</span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="flex flex-wrap items-center gap-2.5 text-[0.934rem] font-bold text-[#0e1f4d]">
                                  {r.who}
                                  {r.topic && <span className="rounded-full bg-[#e8f0ff] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#2f45d6]">{r.topic}</span>}
                                </p>
                                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[0.804rem] font-semibold ${sent.pill}`}>{sent.emoji} {sent.label}</span>
                              </div>
                              <p className="mt-0.5 flex items-center gap-2 text-[0.83rem] text-slate-500"><MiniStars rating={r.rating} />{r.rating.toFixed(1)} · {r.when}</p>
                              {r.text && <p className="mt-2 text-[0.886rem] leading-relaxed text-slate-700">{r.text}</p>}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                    {shown.length === 0 && <li className="py-6 text-[0.839rem] text-slate-500">No reviews in this group yet.</li>}
                  </ul>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
                  <span className="text-3xl">📝</span>
                  <h4 className="mt-2 text-sm font-bold text-[#0e1f4d]">Are you a parent with a child at this school?</h4>
                  <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                    Help other parents by sharing honest insights about academics, facilities, teachers, and student care.
                  </p>
                </div>
              )}

              <div className="mt-4"><WriteReview onSubmit={add} /></div>
            </Reveal>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
