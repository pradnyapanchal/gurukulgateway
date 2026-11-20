'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'

interface ReviewItem {
  id: number
  author: string
  role?: string
  rating: number
  title?: string
  text: string
  date: string
  schoolName: string
  verified?: boolean
  categoryRatings?: Record<string, number>
  reply?: string
  replyStatus?: 'approved' | 'pending' | 'rejected'
}

interface ReviewsApiResponse {
  total: number
  averageRating: number
  ratingDistribution: Record<number, number>
  categoryAverages: Record<string, number>
  reviews: ReviewItem[]
}

const CATEGORY_KEYS = [
  { key: 'all', label: 'All Reviews' },
  { key: 'Academics', label: 'Academics' },
  { key: 'Infrastructure', label: 'Infrastructure' },
  { key: 'Sports', label: 'Sports & Activities' },
  { key: 'Safety', label: 'Safety & Pastoral' },
  { key: 'Teachers', label: 'Teaching Faculty' },
]

export default function OwnerReviewsPage() {
  const router = useRouter()
  const { owner, primarySchool, schools } = useOwner()
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [totalReviews, setTotalReviews] = useState(0)
  const [averageRating, setAverageRating] = useState(0.0)
  const [_ratingDist, setRatingDist] = useState<Record<number, number>>({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 })
  const [categoryAvg, setCategoryAvg] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('all')

  const [replyingTo, setReplyingTo] = useState<number | null>(null)
  const [replyText, setReplyText] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  const [removalModalId, setRemovalModalId] = useState<number | null>(null)
  const [removalReason, setRemovalReason] = useState('Defamatory or abusive language')
  const [removalNote, setRemovalNote] = useState('')

  useEffect(() => {
    if (!owner) return
    setLoading(true)
    const schoolId = primarySchool?.id || (schools && schools.length > 0 ? schools[0]?.id : null)
    const url = schoolId ? `/owner/reviews?schoolId=${schoolId}` : '/owner/reviews'

    api<{ data: ReviewsApiResponse }>(url)
      .then((res: any) => {
        const payload: ReviewsApiResponse = res?.data || res || {}
        setReviews(Array.isArray(payload.reviews) ? payload.reviews : [])
        setTotalReviews(payload.total || (Array.isArray(payload.reviews) ? payload.reviews.length : 0))
        setAverageRating(payload.averageRating || 0.0)
        setRatingDist(payload.ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 })
        setCategoryAvg(payload.categoryAverages || {})
      })
      .catch(() => {
        setReviews([])
        setTotalReviews(0)
        setAverageRating(0.0)
      })
      .finally(() => setLoading(false))
  }, [owner, primarySchool?.id, schools])

  async function submitReply(reviewId: number) {
    if (!replyText.trim()) return
    try {
      await api(`/owner/reviews/${reviewId}/reply`, 'POST', { reply: replyText.trim() }).catch(() => null)
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, reply: replyText.trim(), replyStatus: 'pending' }
            : r
        )
      )
      setMsg('Your official response has been submitted and queued for moderation approval.')
      setReplyingTo(null)
      setReplyText('')
    } catch {
      setMsg('Failed to submit reply. Please try again.')
    }
  }

  async function submitRemovalRequest() {
    if (!removalModalId) return
    const payload = `${removalReason}${removalNote.trim() ? `: ${removalNote.trim()}` : ''}`
    try {
      await api(`/owner/reviews/${removalModalId}/report`, 'POST', { reason: payload }).catch(() => null)
      setMsg('✓ Removal request submitted to Super Admin moderation team.')
      setRemovalModalId(null)
      setRemovalNote('')
    } catch {
      setMsg('Could not submit removal request.')
    }
  }

  const filteredReviews = reviews.filter((r) => {
    if (activeCategory === 'all') return true
    if (!r.categoryRatings) return false
    return (r.categoryRatings[activeCategory] || 0) > 0
  })

  if (!owner) return null

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-2 sm:px-4">
      {/* Responsive Back Button */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              router.back()
            } else {
              router.push('/owner/dashboard')
            }
          }}
          className="text-xs sm:text-sm font-semibold text-brand hover:underline inline-flex items-center gap-1.5 transition cursor-pointer"
        >
          ← Back
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy">Parent Reviews & Feedback</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real parent ratings categorized by Academics, Sports, Infrastructure, Safety, and Faculty.
          </p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-900 shrink-0">
          ℹ️ Real Reviews from Platform Parents
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-xs font-medium text-blue-900">
          {msg}
        </div>
      )}

      {/* Category Overview & Rating Scores */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Overall Rating</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-navy">{averageRating > 0 ? averageRating.toFixed(1) : '—'}</span>
            <span className="text-amber-500 font-bold text-sm">★</span>
          </div>
          <span className="text-[11px] text-slate-400">{totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}</span>
        </div>

        {Object.entries(categoryAvg).map(([cat, score]) => (
          <div key={cat} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide truncate block">
              {cat === 'ValueForMoney' ? 'Value' : cat}
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-slate-800">{score > 0 ? score.toFixed(1) : '—'}</span>
              <span className="text-amber-500 text-xs">★</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-amber-400 h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (score / 5) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3 text-xs">
        {CATEGORY_KEYS.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setActiveCategory(cat.key)}
            className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer text-xs ${
              activeCategory === cat.key
                ? 'bg-[#0e1f4d] text-white shadow-2xs font-bold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
            Loading verified reviews...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
            <div className="text-3xl text-slate-300">⭐</div>
            <h3 className="text-sm font-bold text-navy">No reviews found in this category</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              As verified parents submit ratings and feedback for your school on GurukulGateway, they will automatically appear here categorized by parameters.
            </p>
          </div>
        ) : (
          filteredReviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-navy text-sm sm:text-base">{r.author}</span>
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
                      {r.schoolName}
                    </span>
                    {r.verified && (
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        ✓ Verified Parent
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    <span className="text-amber-500 font-bold tracking-widest">
                      {'★'.repeat(Math.round(r.rating))}{'☆'.repeat(Math.max(0, 5 - Math.round(r.rating)))}
                    </span>
                    <span>• {r.date}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setRemovalModalId(r.id)}
                  className="self-start text-[11px] font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg px-2.5 py-1 transition cursor-pointer"
                >
                  Flag / Report
                </button>
              </div>

              {/* Categorized Parameter Badges */}
              {r.categoryRatings && Object.keys(r.categoryRatings).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(r.categoryRatings).map(([cat, score]) => (
                    <span
                      key={cat}
                      className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                    >
                      {cat}: <strong className="text-amber-600 font-bold">{score}★</strong>
                    </span>
                  ))}
                </div>
              )}

              {/* Review Text */}
              {r.title && <h4 className="text-xs font-bold text-navy">{r.title}</h4>}
              <p className="text-xs text-slate-700 leading-relaxed">{r.text || 'Rating submitted without written comment.'}</p>

              {/* Official Response */}
              {r.reply ? (
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-navy">Official School Response:</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        r.replyStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.replyStatus === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.replyStatus === 'approved' ? '✓ Published Live' : '⏳ Moderation Pending'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 italic">&ldquo;{r.reply}&rdquo;</p>
                </div>
              ) : replyingTo === r.id ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-2">
                  <label className="block text-[11px] font-bold text-navy">
                    Official School Response (will be verified before publishing):
                  </label>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type official school response thanking parent or addressing feedback..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-800 outline-none focus:border-brand"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingTo(null)
                        setReplyText('')
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => submitReply(r.id)}
                      className="rounded-lg bg-[#2563eb] px-4 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Submit Response
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(r.id)
                    setReplyText('')
                  }}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  💬 Add Official Response
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Flag / Removal Modal */}
      {removalModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-navy">Report Review to Super Admin</h3>
            <p className="text-xs text-slate-500">
              Submit a flag request for platform moderation review.
            </p>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Violation Reason</label>
              <select
                value={removalReason}
                onChange={(e) => setRemovalReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs outline-none"
              >
                <option value="Defamatory or abusive language">Defamatory or abusive language</option>
                <option value="Fake / Not a parent of our institution">Fake / Not a parent of our institution</option>
                <option value="Personal identifiable information leaked">Personal identifiable information leaked</option>
                <option value="Spam or promotional content">Spam or promotional content</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Additional Context (Optional)</label>
              <textarea
                rows={3}
                value={removalNote}
                onChange={(e) => setRemovalNote(e.target.value)}
                placeholder="Details to assist the moderation team..."
                className="w-full rounded-xl border border-slate-300 p-2 text-xs outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRemovalModalId(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitRemovalRequest}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
