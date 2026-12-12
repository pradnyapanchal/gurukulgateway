'use client'

import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import Reveal from '@/components/home/Reveal'
import type { ApiReview, ReviewSummary } from '@/lib/api'
import { api } from '@/lib/admin-api'
import type { ListedSchool } from '@/components/schools/types'
import { parameterScores, ratingWord, reviewFromDb, sentimentOf, type Review, type Sentiment } from './data'
import { IconPlus, IconStar, IconStarOutline } from './ProfileIcons'
import { useToast } from './Toast'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'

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

interface ReviewCategoryDef {
  key: string
  label: string
  description?: string
}

const DEFAULT_CATEGORIES: ReviewCategoryDef[] = [
  { key: 'infrastructure', label: 'Infrastructure', description: 'Classrooms, labs, campus & grounds' },
  { key: 'academics', label: 'Academics', description: 'Curriculum & board results' },
  { key: 'hostel_food', label: 'Hostel & Food', description: 'Dormitories, hygiene & meals' },
  { key: 'safety', label: 'Safety & Security', description: 'Gate security, CCTV & wardens' },
  { key: 'faculty', label: 'Faculty & Teaching', description: 'Teachers & mentorship' },
  { key: 'value', label: 'Value for Money', description: 'Fee transparency & ROI' },
  { key: 'sports', label: 'Sports & Activities', description: 'Athletics, arts & clubs' },
]

type Filter = 'all' | Sentiment
type CategoryEntry = { rating?: number; comment?: string }
type CategoryPayload = Record<string, CategoryEntry | number>

const SENTIMENT: Record<Sentiment, { label: string; emoji: string; pill: string }> = {
  good: { label: 'Good', emoji: '👍', pill: 'bg-[#dcf5e6] text-[#17775a]' },
  average: { label: 'Average', emoji: '😐', pill: 'bg-[#fdf0cf] text-[#9a5b07]' },
  bad: { label: 'Bad', emoji: '👎', pill: 'bg-[#fde3e3] text-[#b42318]' },
}
const AVATAR_COLORS = ['#2f7f9a', '#5b3fc4', '#a8772a', '#9b2c55', '#2a8a5b'] as const

function MiniStars({ rating }: Readonly<{ rating: number }>) {
  return (
    <span className="inline-flex gap-px text-[#f59e0b]" role="img" aria-label={`${rating} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < Math.round(rating) ? '' : 'text-slate-300'}>
          <IconStar className="h-3 w-3" />
        </span>
      ))}
    </span>
  )
}

interface AuthUserLite {
  id: string
  email: string
  firstName?: string
  lastName?: string
  role?: string
}

function WriteReview({
  categories,
  currentUser,
  onRequireLogin,
  onSubmit,
  submitting,
}: Readonly<{
  categories: readonly ReviewCategoryDef[]
  currentUser: AuthUserLite | null
  onRequireLogin: () => void
  onSubmit: (rating: number, text: string, name: string, ratings: CategoryPayload) => Promise<boolean>
  submitting: boolean
}>) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [catEntries, setCatEntries] = useState<Record<string, CategoryEntry>>({})
  const [showCats, setShowCats] = useState(true)

  const filledCatKeys = Object.keys(catEntries).filter(
    (k) => (catEntries[k]?.rating ?? 0) > 0 || Boolean(catEntries[k]?.comment?.trim()),
  )
  const catStarNums = filledCatKeys
    .map((k) => catEntries[k]?.rating ?? 0)
    .filter((n) => n > 0)
  const catAvg =
    catStarNums.length > 0
      ? Number((catStarNums.reduce((a, b) => a + b, 0) / catStarNums.length).toFixed(1))
      : 0

  const setCatStar = (key: string, star: number) => {
    setCatEntries((prev) => {
      const cur = prev[key] ?? {}
      const nextRating = cur.rating === star ? 0 : star
      return { ...prev, [key]: { ...cur, rating: nextRating } }
    })
  }

  const setCatComment = (key: string, comment: string) => {
    setCatEntries((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? {}), comment },
    }))
  }

  const submit = () => {
    const cleanText = text.trim()
    const cleanRatings: CategoryPayload = {}
    for (const key of filledCatKeys) {
      const entry = catEntries[key]
      if (!entry) continue
      const r = entry.rating ?? 0
      const c = (entry.comment ?? '').trim()
      if (r > 0 && c) cleanRatings[key] = { rating: r, comment: c }
      else if (r > 0) cleanRatings[key] = r
      else if (c) cleanRatings[key] = { comment: c }
    }

    // Flexible rule: allow Rating-only, Written-review-only, OR Category-only (e.g. ONLY Infrastructure)!
    if (rating === 0 && filledCatKeys.length === 0 && cleanText.length === 0) {
      setError('Give an overall star rating, write a review, OR rate/comment on any category below.')
      return
    }

    if (!currentUser) {
      onRequireLogin()
      return
    }
    const finalRating = rating || catAvg || 4
    const defaultName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || currentUser.email
    void onSubmit(finalRating, cleanText, name.trim() || defaultName, cleanRatings).then((ok) => {
      if (ok) {
        setRating(0)
        setText('')
        setName('')
        setError('')
        setCatEntries({})
        setOpen(false)
      }
    })
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-[#fbfcff] transition-shadow duration-300 hover:shadow-[0_6px_18px_rgba(14,34,80,.06)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          if (!currentUser) {
            onRequireLogin()
            return
          }
          setOpen((o) => !o)
        }}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
      >
        <span className="flex items-center gap-3 text-sm sm:text-[0.989rem] font-bold text-[#0e1f4d]">
          <span className="text-[#d98a0b]">
            <IconStarOutline className="h-5 w-5" />
          </span>
          Write a review or rate any category
        </span>
        <span className="flex items-center gap-2 text-xs text-slate-500">
          Share your experience
          <IconPlus className={`h-4 w-4 text-[#3441d6] transition-transform duration-300 ${open ? 'rotate-45' : ''}`} />
        </span>
      </button>

      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-4 border-t border-slate-200 px-4 sm:px-5 py-5">
            <p className="text-xs text-slate-500">
              Submit <b>only a star rating</b>, <b>only a written review</b>, or <b>rate/review specific categories</b> (e.g. only Infrastructure)—every field is flexible!
            </p>

            {/* Overall Star Rating (Optional) */}
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0e1f4d]">Overall Rating (Optional)</div>
              <div role="radiogroup" aria-label="Your overall rating" className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    tabIndex={open ? 0 : -1}
                    onClick={() => setRating(rating === n ? 0 : n)}
                    className={`transition duration-150 hover:scale-125 active:scale-90 cursor-pointer ${
                      n <= rating ? 'text-[#f59e0b]' : 'text-slate-300'
                    }`}
                  >
                    <IconStar className="h-7 w-7" />
                  </button>
                ))}
                {rating > 0 && <span className="ml-2 text-xs font-bold text-[#0e1f4d]">{rating} / 5</span>}
              </div>
            </div>

            {/* Category-Wise Optional Rating + Input Field */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                aria-expanded={showCats}
                tabIndex={open ? 0 : -1}
                onClick={() => setShowCats((o) => !o)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-bold text-[#0e1f4d] bg-slate-50/70 cursor-pointer"
              >
                <span>
                  Rate or Review Specific Categories{' '}
                  <span className="font-normal text-slate-500">(Pick 1, several, or skip completely)</span>
                </span>
                <span className="text-[11px] font-bold text-[#3441d6]">
                  {filledCatKeys.length > 0 ? `${filledCatKeys.length} filled` : showCats ? 'Hide' : 'Show'}
                </span>
              </button>

              {showCats && (
                <div className="grid gap-3 border-t border-slate-200 p-3.5 sm:grid-cols-2">
                  {categories.map((cat) => {
                    const entry = catEntries[cat.key] ?? {}
                    const stars = entry.rating ?? 0
                    return (
                      <div key={cat.key} className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0e1f4d] truncate">{cat.label}</span>
                          <span role="radiogroup" aria-label={`${cat.label} rating`} className="flex shrink-0 items-center">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                role="radio"
                                aria-checked={stars === n}
                                aria-label={`${cat.label}: ${n} star${n > 1 ? 's' : ''}`}
                                onClick={() => setCatStar(cat.key, n)}
                                className={`p-0.5 transition hover:scale-110 cursor-pointer ${
                                  n <= stars ? 'text-[#f59e0b]' : 'text-slate-300'
                                }`}
                              >
                                <IconStar className="h-4 w-4" />
                              </button>
                            ))}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={entry.comment ?? ''}
                          onChange={(e) => setCatComment(cat.key, e.target.value)}
                          placeholder={`Optional note on ${cat.label.toLowerCase()}…`}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#3441d6] focus:outline-none"
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              tabIndex={open ? 0 : -1}
              placeholder="Your name (optional)"
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-[0.839rem] transition focus:border-[#3441d6] focus:outline-none focus:ring-4 focus:ring-[#3441d6]/15"
            />
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              tabIndex={open ? 0 : -1}
              rows={3}
              placeholder="Overall written review (optional — you can submit just stars or just a category review)…"
              className="w-full resize-y rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-[0.839rem] transition focus:border-[#3441d6] focus:outline-none focus:ring-4 focus:ring-[#3441d6]/15"
            />
            {error && (
              <p role="alert" className="text-xs font-semibold text-red-600">
                {error}
              </p>
            )}
            <button
              type="button"
              disabled={submitting}
              tabIndex={open ? 0 : -1}
              onClick={submit}
              className="btn-shine rounded-lg bg-[#3441d6] px-6 py-2.5 text-xs sm:text-[0.839rem] font-semibold text-white transition duration-200 hover:bg-[#2a35b8] active:scale-95 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Submitting review...' : 'Submit review'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

interface ExtendedReview extends Review {
  categoryRatings?: CategoryPayload | undefined
}

export default function Reviews({
  school,
  reviews: saved,
  summary,
}: Readonly<{
  school: ListedSchool
  reviews?: readonly ApiReview[] | undefined
  summary?: ReviewSummary | undefined
}>) {
  const say = useToast()
  const [categories, setCategories] = useState<ReviewCategoryDef[]>(DEFAULT_CATEGORIES)

  useEffect(() => {
    fetch(`${API_URL}/site/review-categories`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body && Array.isArray(body.data) && body.data.length > 0) {
          setCategories(body.data as ReviewCategoryDef[])
        }
      })
      .catch(() => {})
  }, [])

  const real: ExtendedReview[] = (saved ?? []).map((r, idx) => ({
    ...reviewFromDb(r, idx),
    categoryRatings: (r as unknown as { ratings?: CategoryPayload }).ratings,
  }))
  const [reviews, setReviews] = useState<readonly ExtendedReview[]>(real)
  const [filter, setFilter] = useState<Filter>('all')
  const [catFilter, setCatFilter] = useState<string>('all')
  const [currentUser, setCurrentUser] = useState<AuthUserLite | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [captchaId, setCaptchaId] = useState('')
  const [captchaImage, setCaptchaImage] = useState('')
  const [captchaInput, setCaptchaInput] = useState('')
  const [loginErr, setLoginErr] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)

  const checkSession = useCallback(async () => {
    try {
      let res = await api<{ data: AuthUserLite | null }>('/auth/me')
      if (!res?.data) {
        // Attempt one silent cookie refresh so logged-in students/parents are recognized immediately
        const r = await api('/auth/refresh', 'POST').catch(() => null)
        if (r) {
          res = await api<{ data: AuthUserLite | null }>('/auth/me').catch(() => ({ data: null }))
        }
      }
      setCurrentUser(res?.data ?? null)
    } catch {
      setCurrentUser(null)
    }
  }, [])

  const loadCaptcha = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/auth/captcha?_t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include',
      })
      if (!res.ok) return
      const json = await res.json()
      const d = json?.data || json
      if (d?.id && d?.image) {
        setCaptchaId(d.id)
        setCaptchaImage(d.image)
      }
    } catch {}
  }, [])

  useEffect(() => {
    void checkSession()
    const onFocus = () => void checkSession()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [checkSession])

  useEffect(() => {
    if (loginOpen) {
      setLoginErr('')
      setCaptchaInput('')
      void loadCaptcha()
    }
  }, [loginOpen, loadCaptcha])

  const handlePopupLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginErr('')
    setLoginBusy(true)
    try {
      const res = await api<{ data: AuthUserLite }>('/auth/login', 'POST', {
        email: loginEmail.trim(),
        password: loginPassword,
        ...(captchaId ? { captchaId, captcha: captchaInput.trim() } : {}),
      })
      setCurrentUser(res?.data ?? null)
      setLoginOpen(false)
      setLoginPassword('')
      setCaptchaInput('')
      say('Signed in! You can now write and submit your review.')
    } catch (err: any) {
      setLoginErr(err?.message || 'Sign in failed. Please check your email, password, and security code.')
      void loadCaptcha()
    } finally {
      setLoginBusy(false)
    }
  }

  const actualReviewCount = reviews.length
  const displayedReviewCount =
    summary && typeof summary.count === 'number' && summary.count > 0
      ? summary.count
      : actualReviewCount
  const headline =
    actualReviewCount > 0
      ? Math.round((reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / actualReviewCount) * 10) / 10
      : summary && typeof (summary as any).actualCount === 'number' && (summary as any).actualCount > 0
        ? Number(summary.average || 0)
        : 0
  const hasReal = actualReviewCount > 0 && headline > 0
  const fromParams = hasReal ? parameterScores(summary?.parameters ?? {}) : []
  const scores = fromParams

  const count = (f: Filter) => (f === 'all' ? reviews.length : reviews.filter((r) => sentimentOf(r.rating) === f).length)
  const shown = reviews.filter((r) => {
    if (filter !== 'all' && sentimentOf(r.rating) !== filter) return false
    if (catFilter !== 'all') {
      const cr = r.categoryRatings
      if (!cr || !(catFilter in cr)) return false
    }
    return true
  })

  const add = async (rating: number, text: string, name: string, ratings: CategoryPayload): Promise<boolean> => {
    if (!currentUser) {
      setLoginOpen(true)
      return false
    }
    setSubmitting(true)
    try {
      const target = encodeURIComponent(String(school.slug ?? school.id))
      const res = await api<{ data: ApiReview }>(`/schools/${target}/reviews`, 'POST', {
        author: name || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || currentUser.email,
        rating,
        text,
        role: currentUser.role === 'school_owner' ? 'School Partner' : currentUser.role === 'student' ? 'Student' : 'Parent',
        ...(Object.keys(ratings).length > 0 ? { ratings: ratings as unknown as Record<string, number> } : {}),
      })
      const created = res?.data
      setReviews((prev) => [
        {
          id: created?.id ? String(created.id) : `u${Date.now()}`,
          who: created?.author || name || 'You',
          rating: created?.rating ?? rating,
          when: 'Just now',
          text: created?.text ?? text,
          sample: false,
          color: AVATAR_COLORS[prev.length % AVATAR_COLORS.length] ?? '#2f7f9a',
          categoryRatings: ratings,
        },
        ...prev,
      ])
      setFilter('all')
      setCatFilter('all')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gg:notify', { detail: { title: 'Review Submitted', body: `Your review for ${school.name} was recorded.`, link: '/account/reviews' } }))
        window.dispatchEvent(new Event('gg:history-updated'))
      }
      say(
        currentUser.role === 'admin'
          ? 'Review published successfully!'
          : 'Thanks! Your verified review has been submitted for approval.',
      )
      return true
    } catch (err: any) {
      if (err?.status === 401) {
        setCurrentUser(null)
        setLoginOpen(true)
        say('Please sign in to submit your review.')
      } else {
        say(err?.message || 'Could not save your review right now. Please try again.')
      }
      return false
    } finally {
      setSubmitting(false)
    }
  }

  const filters: readonly [Filter, string][] = [
    ['all', 'All'],
    ['good', '👍 Good'],
    ['average', '😐 Average'],
    ['bad', '👎 Bad'],
  ]

  const catLabelMap = new Map(categories.map((c) => [c.key, c.label]))

  return (
    <section id="reviews" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconStarOutline className="h-5 w-5" />} title="Parent Ratings & Reviews" tint="#fdf1d2" color="#d98a0b" />
          <p className={SUBTITLE_TOP}>Verified parent experiences, overall ratings &amp; category-wise feedback.</p>

          <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(17rem,22rem)_1fr]">
            <Reveal variant="left">
              <div className="rounded-xl border border-slate-200 bg-[#fffdf6] px-6 py-5">
                <div className="flex items-center gap-5">
                  {hasReal ? (
                    <>
                      <p className="text-[2.6rem] font-bold leading-none text-[#0e1f4d]">{headline.toFixed(1)}</p>
                      <div>
                        <span className="flex gap-0.5 text-[#f59e0b]" aria-hidden="true">
                          {Array.from({ length: 5 }, (_, i) => (
                            <span key={i} className={i < Math.round(headline) ? '' : 'text-slate-300'}>
                              <IconStar className="h-[1.05rem] w-[1.05rem]" />
                            </span>
                          ))}
                        </span>
                        <p className="mt-1.5 text-[0.807rem] text-slate-500">
                          {displayedReviewCount.toLocaleString('en-IN')} parent review{displayedReviewCount === 1 ? '' : 's'}
                        </p>
                        <span className="mt-2 inline-block rounded-full border border-[#a5dfc6] bg-[#e1f6ec] px-3 py-0.5 text-xs font-semibold text-[#17775a]">
                          {ratingWord(headline)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div>
                      <span className="inline-block rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
                        New Listing
                      </span>
                      <p className="mt-2 text-sm font-semibold text-[#0e1f4d]">No reviews yet</p>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        Be the first verified parent to rate or review {school.name}.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {scores.length > 0 && (
                <ul className="mt-5 space-y-3">
                  {scores.map(([label, score]) => (
                    <li key={label} className="flex items-center gap-4 text-xs sm:text-[0.85rem]">
                      <span className="w-[8rem] shrink-0 font-medium text-[#0e1f4d]">{label}</span>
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
                  <div role="tablist" aria-label="Filter reviews" className="flex flex-wrap gap-2">
                    {filters.map(([f, label]) => (
                      <button
                        key={f}
                        type="button"
                        role="tab"
                        aria-selected={filter === f}
                        onClick={() => setFilter(f)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          filter === f
                            ? 'border-[#2747e0] bg-[#2747e0] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-[#2747e0] hover:text-[#2747e0]'
                        }`}
                      >
                        {label} ({count(f)})
                      </button>
                    ))}
                  </div>

                  {/* Category filter pills */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCatFilter('all')}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                        catFilter === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All Categories
                    </button>
                    {categories.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setCatFilter(c.key)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          catFilter === c.key ? 'bg-[#3441d6] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>

                  <ul key={`${filter}-${catFilter}`} className="mt-3 max-h-[25rem] overflow-y-auto pr-2 [scrollbar-width:thin]">
                    {shown.map((r, i) => {
                      const sent = SENTIMENT[sentimentOf(r.rating)]
                      const crEntries = r.categoryRatings ? Object.entries(r.categoryRatings) : []
                      return (
                        <li key={r.id} className="anim-row border-t border-slate-200 py-4 first:border-t-0" style={{ '--row-delay': `${i * 70}ms` } as CSSProperties}>
                          <div className="flex items-start gap-3.5">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style={{ background: r.color }}>
                              {r.who.charAt(0)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0e1f4d]">
                                  {r.who}
                                  {r.topic && <span className="rounded-full bg-[#e8f0ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#2f45d6]">{r.topic}</span>}
                                </p>
                                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${sent.pill}`}>
                                  {sent.emoji} {sent.label}
                                </span>
                              </div>
                              <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                                <MiniStars rating={r.rating} />
                                {r.rating.toFixed(1)} · {r.when}
                              </p>
                              {r.text && <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-700">{r.text}</p>}
                              {crEntries.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                  {crEntries.map(([k, v]) => {
                                    const label = catLabelMap.get(k) || k.replace(/_/g, ' ')
                                    const num = typeof v === 'number' ? v : v?.rating
                                    const note = typeof v === 'object' ? v?.comment : ''
                                    return (
                                      <span
                                        key={k}
                                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-[11px] text-[#0e1f4d]"
                                      >
                                        <strong className="capitalize">{label}:</strong>
                                        {num ? <span className="font-bold text-amber-600">★ {num}</span> : null}
                                        {note ? <span className="text-slate-600">— {note}</span> : null}
                                      </span>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                    {shown.length === 0 && (
                      <li className="py-6 text-xs text-slate-500">No reviews match this category filter yet.</li>
                    )}
                  </ul>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
                  <span className="text-3xl">📝</span>
                  <h4 className="mt-2 text-sm font-bold text-[#0e1f4d]">Are you a parent with a child at this school?</h4>
                  <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                    Rate overall, write a quick review, or share feedback on a single category like Infrastructure or Hostel &amp; Food.
                  </p>
                </div>
              )}

              <div className="mt-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
                  {currentUser ? (
                    <span className="text-emerald-700 font-semibold">
                      Signed in as {`${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || currentUser.email} — ready to submit reviews
                    </span>
                  ) : (
                    <span>
                      Only signed-in users can post reviews.{' '}
                      <button
                        type="button"
                        onClick={() => setLoginOpen(true)}
                        className="font-bold text-[#3441d6] hover:underline cursor-pointer"
                      >
                        Sign in to write a review
                      </button>
                    </span>
                  )}
                </div>
                <WriteReview
                  categories={categories}
                  currentUser={currentUser}
                  onRequireLogin={() => setLoginOpen(true)}
                  onSubmit={add}
                  submitting={submitting}
                />
              </div>
            </Reveal>
          </div>
        </div>
      </Reveal>

      {loginOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0e1f4d]">Sign in to Write a Review</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Log in to your GurukulGateway account to submit a verified review for {school.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>

            {loginErr && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {loginErr}
              </div>
            )}

            <form onSubmit={handlePopupLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 focus:border-[#3441d6] focus:outline-none focus:ring-2 focus:ring-[#3441d6]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 focus:border-[#3441d6] focus:outline-none focus:ring-2 focus:ring-[#3441d6]/20"
                />
              </div>
              {captchaImage && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <img src={captchaImage} alt="Security code" className="h-10 rounded-lg border border-slate-200" />
                    <button
                      type="button"
                      onClick={() => void loadCaptcha()}
                      className="text-xs font-semibold text-[#3441d6] hover:underline cursor-pointer"
                    >
                      ↻ New code
                    </button>
                  </div>
                  <input
                    required
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    placeholder="Type the security code shown above"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-[#3441d6] focus:outline-none"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loginBusy}
                className="w-full rounded-xl bg-[#3441d6] hover:bg-[#2a35b8] py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {loginBusy ? 'Signing in...' : 'Sign In & Continue Review'}
              </button>
            </form>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>New to GurukulGateway?</span>
              <Link href="/register" className="font-bold text-[#3441d6] hover:underline">
                Create Free Account →
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
