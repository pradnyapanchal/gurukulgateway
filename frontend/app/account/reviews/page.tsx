'use client'

import { useEffect, useState } from 'react'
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

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    parentApi.getReviews()
      .then((res) => setReviews(res.data.reviews || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">My School Reviews</h1>
        <p className="text-xs text-slate-500 mt-1">
          Track the status of your reviews submitted for schools. Verified reviews help other parents make informed choices.
        </p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">✍️</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No reviews submitted yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            You can write honest reviews on any school profile to help prospective families.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-bold text-sm text-slate-900">{r.schoolName}</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    r.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : r.status === 'rejected'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {r.status === 'approved' ? 'Published' : r.status === 'pending' ? 'Under Review' : 'Rejected'}
                </span>
              </div>
              <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                {'★'.repeat(r.rating || 5)}{'☆'.repeat(5 - (r.rating || 5))}
                <span className="text-slate-500 font-normal ml-1">({r.rating}/5)</span>
              </div>
              <p className="font-bold text-xs text-slate-800">{r.title}</p>
              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl">{r.body}</p>
              {r.rejectReason && (
                <p className="text-[11px] text-rose-600 bg-rose-50 p-2 rounded-lg font-medium">
                  Reason: {r.rejectReason}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
