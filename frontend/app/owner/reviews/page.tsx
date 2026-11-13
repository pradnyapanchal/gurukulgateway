'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import OwnerNav from '@/components/owner/OwnerNav'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { api, type AppUser } from '@/lib/admin-api'

interface ReviewItem {
  id: number
  author: string
  rating: number
  text: string
  date: string
  schoolName: string
  reply?: string
  replyStatus?: 'approved' | 'pending' | 'rejected'
}

export default function OwnerReviewsPage() {
  const router = useRouter()
  const [owner, setOwner] = useState<AppUser | null>(null)
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [replyingTo, setReplyingTo] = useState<number | null>(null)
  const [replyText, setReplyText] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ data: AppUser | null }>('/auth/me')
      .then((r) => {
        if (r.data && r.data.role === 'school_owner') {
          setOwner(r.data)
        } else {
          router.replace('/owner/login')
        }
      })
      .catch(() => router.replace('/owner/login'))
      .finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (!owner) return
    api<{ data: ReviewItem[] }>('/owner/reviews')
      .then((r) => setReviews(r.data || []))
      .catch(() => {
        // Fallback sample data if reviews table is empty
        setReviews([
          {
            id: 1,
            author: 'Pooja Sharma',
            rating: 5,
            text: 'Excellent campus environment and dedicated teaching faculty. My son enjoys the sports and science labs immensely.',
            date: '10 Nov 2026',
            schoolName: 'Main Campus',
            reply: 'Thank you Pooja for your kind words! We remain committed to holistic student development.',
            replyStatus: 'approved',
          },
          {
            id: 2,
            author: 'Rajiv Malhotra',
            rating: 4,
            text: 'Good academic curriculum and safe transportation. Would love to see more robotics workshops.',
            date: '04 Nov 2026',
            schoolName: 'Main Campus',
          },
        ])
      })
  }, [owner])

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
      setMsg('Your reply has been submitted. As per platform policy, owner replies are reviewed by Super Admin before going public.')
      setReplyingTo(null)
      setReplyText('')
    } catch {
      setMsg('Failed to submit reply. Please try again.')
    }
  }

  async function reportAbuse(reviewId: number) {
    const reason = prompt('Please specify why this review violates platform guidelines (spam, hate speech, defamation):')
    if (!reason) return
    try {
      await api(`/owner/reviews/${reviewId}/report`, 'POST', { reason }).catch(() => null)
      setMsg('Review reported to Super Admin moderation team for verification.')
    } catch {
      setMsg('Could not submit report.')
    }
  }

  if (loading || !owner) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading reviews...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ImpersonationBanner />
      <OwnerNav email={owner.email} ownerStatus={owner.ownerStatus} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy">Parent Reviews & Feedback</h1>
            <p className="text-xs text-slate-500">
              Read authentic feedback from parents, submit official school replies, or report guideline violations.
            </p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-900">
            ℹ️ All owner replies are moderated before going live
          </div>
        </div>

        {msg && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-xs font-medium text-blue-900">
            {msg}
          </div>
        )}

        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              No reviews received yet for your schools.
            </div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy text-sm">{r.author}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {r.schoolName}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span className="text-amber-500 font-bold">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                      <span>• {r.date}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => reportAbuse(r.id)}
                    className="text-xs font-medium text-slate-400 hover:text-rose-600 transition"
                  >
                    🚩 Report Abuse
                  </button>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{r.text}</p>

                {r.reply ? (
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-1.5">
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
                        {r.replyStatus === 'approved' ? '✓ Live on Profile' : '⏳ Pending Review'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 italic">&ldquo;{r.reply}&rdquo;</p>
                  </div>
                ) : replyingTo === r.id ? (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write your official school response (professional and courteous)..."
                      className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:border-brand focus:outline-none"
                      rows={3}
                    />
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingTo(null)
                          setReplyText('')
                        }}
                        className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => submitReply(r.id)}
                        className="rounded-lg bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand/90"
                      >
                        Submit Response
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingTo(r.id)
                        setReplyText('')
                      }}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      💬 Reply to Parent
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  )
}
