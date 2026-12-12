'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import { parentApi } from '@/lib/parent-api'

interface ReviewItem {
  id: string
  schoolId: number
  schoolName: string
  rating: number
  title: string
  body: string
  status: string
  rejectReason?: string
  createdAt: string
}

interface SchoolOption {
  id: number
  name: string
  city?: string
  state?: string
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [schoolQuery, setSchoolQuery] = useState('')
  const [schoolResults, setSchoolResults] = useState<SchoolOption[]>([])
  const [selectedSchool, setSelectedSchool] = useState<SchoolOption | null>(null)
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null)

  const loadReviews = async () => {
    setLoading(true)
    try {
      const res = await parentApi.getReviews()
      setReviews(res.data.reviews || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadReviews()
  }, [])

  useEffect(() => {
    if (!showForm) return
    const timer = setTimeout(async () => {
      try {
        const q = schoolQuery.trim()
        const res = await api<{ data: SchoolOption[] }>(
          `/schools?light=1&limit=15${q ? `&q=${encodeURIComponent(q)}` : ''}`,
        )
        setSchoolResults(Array.isArray(res.data) ? res.data : [])
      } catch {
        setSchoolResults([])
      }
    }, 200)
    return () => clearTimeout(timer)
  }, [schoolQuery, showForm])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    if (!selectedSchool) {
      setFeedback({ type: 'err', msg: 'Please select a school to review.' })
      return
    }
    if (!body.trim()) {
      setFeedback({ type: 'err', msg: 'Please write your review experience.' })
      return
    }
    setSubmitting(true)
    try {
      await parentApi.submitReview({
        schoolId: selectedSchool.id,
        rating,
        title: title.trim() || `${rating}/5 review for ${selectedSchool.name}`,
        text: body.trim(),
      })
      setFeedback({ type: 'ok', msg: 'Thank you! Your review has been submitted and is now visible below.' })
      setTitle('')
      setBody('')
      setSelectedSchool(null)
      setSchoolQuery('')
      setShowForm(false)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gg:notify', { detail: { title: 'Review Submitted', body: `Your review for ${selectedSchool.name} was submitted.`, link: '/account/reviews' } }))
        window.dispatchEvent(new Event('gg:history-updated'))
      }
      await loadReviews()
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err?.message || 'Could not submit review. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">My School Reviews</h1>
          <p className="text-xs text-slate-500 mt-1">
            Write and track your verified reviews for schools to help other students and parents make informed choices.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setShowForm((v) => !v); setFeedback(null) }}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm self-start sm:self-auto"
        >
          {showForm ? 'Close Form' : '+ Write a Review'}
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Submit a Verified School Review</h2>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Select School *</label>
            {selectedSchool ? (
              <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs">
                <span className="font-bold text-blue-900">
                  {selectedSchool.name}{selectedSchool.city ? ` — ${selectedSchool.city}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSchool(null)}
                  className="text-blue-700 hover:underline font-semibold"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  value={schoolQuery}
                  onChange={(e) => setSchoolQuery(e.target.value)}
                  placeholder="Type school name or city to search..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
                {schoolResults.length > 0 && (
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
                    {schoolResults.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSchool(s)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 flex items-center justify-between"
                      >
                        <span className="font-semibold text-slate-800">{s.name}</span>
                        <span className="text-[11px] text-slate-500">{[s.city, s.state].filter(Boolean).join(', ')}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Overall Rating *</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`h-9 w-9 rounded-xl border text-base font-bold transition ${
                    star <= rating
                      ? 'bg-amber-50 border-amber-300 text-amber-500'
                      : 'bg-slate-50 border-slate-200 text-slate-300'
                  }`}
                >
                  ★
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-slate-600">{rating} / 5</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Review Headline</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Great boarding environment and supportive teachers"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Your Review *</label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your honest feedback about academics, faculty, hostel, sports, safety, and admissions..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">✍️</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No reviews submitted yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Click &ldquo;+ Write a Review&rdquo; above or visit any school profile page to share your experience.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {reviews.map((r) => {
            const isLive = r.status === 'approved' || r.status === 'published'
            return (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="font-bold text-sm text-slate-900">{r.schoolName}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isLive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : r.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {isLive ? 'Published' : r.status === 'pending' ? 'Under Review' : 'Rejected'}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                  {'★'.repeat(r.rating || 5)}{'☆'.repeat(5 - (r.rating || 5))}
                  <span className="text-slate-500 font-normal ml-1">({r.rating}/5)</span>
                </div>
                {r.title && <p className="font-bold text-xs text-slate-800">{r.title}</p>}
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl">{r.body}</p>
                {r.rejectReason && (
                  <p className="text-[11px] text-rose-600 bg-rose-50 p-2 rounded-lg font-medium">
                    Reason: {r.rejectReason}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
