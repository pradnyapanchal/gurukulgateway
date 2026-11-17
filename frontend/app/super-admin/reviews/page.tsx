'use client'

import { useState } from 'react'
import Link from 'next/link'

interface ReviewModerationItem {
  id: string
  schoolId: number
  schoolName: string
  schoolCity: string
  authorName: string
  authorRole: 'Parent' | 'Alumnus' | 'Student'
  isVerifiedParent: boolean
  overallRating: number
  recommended: boolean
  submittedAt: string
  status: 'new' | 'reported' | 'removal_requested' | 'approved' | 'rejected'
  reportReason?: string
  removalReason?: string
  text: string
  redactedWords: string[]
  categories: {
    academics?: number
    infrastructure?: number
    safety?: number
    sports?: number
    valueForMoney?: number
    teachers?: number
  }
}

const SAMPLE_REVIEWS: ReviewModerationItem[] = [
  {
    id: 'rev-1',
    schoolId: 255,
    schoolName: 'Dhruv Global School',
    schoolCity: 'Pune',
    authorName: 'Rajesh Kulkarni',
    authorRole: 'Parent',
    isVerifiedParent: true,
    overallRating: 5,
    recommended: true,
    submittedAt: 'Today 10:24 AM',
    status: 'new',
    text: 'Outstanding campus environment and very dedicated teaching faculty. The boarding care and sports infrastructure are second to none in Pune.',
    redactedWords: [],
    categories: {
      academics: 5,
      infrastructure: 5,
      safety: 5,
      sports: 4,
      valueForMoney: 4,
      teachers: 5,
    },
  },
  {
    id: 'rev-2',
    schoolId: 256,
    schoolName: 'Green Valley International',
    schoolCity: 'Pune',
    authorName: 'Sneha Deshmukh',
    authorRole: 'Parent',
    isVerifiedParent: false,
    overallRating: 2,
    recommended: false,
    submittedAt: 'Yesterday',
    status: 'reported',
    reportReason: 'School Owner flagged: Competitor review claiming hostel food is substandard.',
    text: 'Hostel mess food quality is completely pathetic and unhygienic. Management charges exorbitant hidden fees without informing parents during admission.',
    redactedWords: [],
    categories: {
      academics: 3,
      infrastructure: 2,
      safety: 3,
      valueForMoney: 1,
    },
  },
  {
    id: 'rev-3',
    schoolId: 257,
    schoolName: 'Sunrise Public School',
    schoolCity: 'Mumbai',
    authorName: 'Vikram Mehta',
    authorRole: 'Parent',
    isVerifiedParent: true,
    overallRating: 1,
    recommended: false,
    submittedAt: '2 days ago',
    status: 'removal_requested',
    removalReason: 'Owner requested removal: Contains personal naming and defamatory allegations against staff.',
    text: 'The principal Mrs. Sharma is incompetent and rude. Staff never answers calls and admission office is a scam.',
    redactedWords: ['incompetent', 'rude', 'scam'],
    categories: {
      academics: 2,
      infrastructure: 2,
      safety: 2,
      teachers: 1,
    },
  },
]

export default function SuperAdminReviewsPage() {
  const [tab, setTab] = useState<'new' | 'reported' | 'removal_requested' | 'decided'>('new')
  const [reviews, setReviews] = useState<ReviewModerationItem[]>(SAMPLE_REVIEWS)
  const [search, setSearch] = useState('')
  const [starFilter, setStarFilter] = useState<number | 0>(0)
  const [msg, setMsg] = useState<string | null>(null)

  // Local word redaction toggle
  const toggleRedactWord = (reviewId: string, word: string) => {
    setReviews((prev) =>
      prev.map((r) => {
        if (r.id !== reviewId) return r
        const clean = word.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').trim()
        if (!clean) return r
        const exists = r.redactedWords.includes(clean)
        const nextWords = exists ? r.redactedWords.filter((w) => w !== clean) : [...r.redactedWords, clean]
        return { ...r, redactedWords: nextWords }
      })
    )
  }

  const handleDecide = (id: string, decision: 'approve' | 'reject' | 'delete') => {
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: decision === 'approve' ? 'approved' : 'rejected' } : r))
    )
    setMsg(
      decision === 'approve'
        ? '✓ Review approved and published to school profile.'
        : decision === 'reject'
        ? '✕ Review rejected and hidden from public profile.'
        : '🗑 Review removed from platform.'
    )
    setTimeout(() => setMsg(null), 4000)
  }

  const filtered = reviews.filter((r) => {
    if (tab === 'new' && r.status !== 'new') return false
    if (tab === 'reported' && r.status !== 'reported') return false
    if (tab === 'removal_requested' && r.status !== 'removal_requested') return false
    if (tab === 'decided' && r.status !== 'approved' && r.status !== 'rejected') return false

    if (search.trim()) {
      const q = search.toLowerCase()
      if (!r.schoolName.toLowerCase().includes(q) && !r.authorName.toLowerCase().includes(q) && !r.text.toLowerCase().includes(q)) {
        return false
      }
    }
    if (starFilter > 0 && Math.round(r.overallRating) !== starFilter) return false
    return true
  })

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16 text-slate-100">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Parent Reviews Moderation</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Moderate genuine parent reviews, inspect reports, enforce community standards, and redact inappropriate language.
          </p>
        </div>
        <Link
          href="/super-admin"
          className="rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
        >
          ← Super Admin Home
        </Link>
      </div>

      {msg && (
        <div className="rounded-xl border border-blue-500/40 bg-blue-950/70 p-3.5 text-xs font-semibold text-blue-200">
          {msg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#232738] pb-3 text-xs sm:text-sm font-semibold">
        {[
          { key: 'new', label: 'New Reviews', count: reviews.filter((r) => r.status === 'new').length },
          { key: 'reported', label: 'Reported by Users', count: reviews.filter((r) => r.status === 'reported').length },
          { key: 'removal_requested', label: 'Owner Removal Requests', count: reviews.filter((r) => r.status === 'removal_requested').length },
          { key: 'decided', label: 'Decided Archive', count: reviews.filter((r) => ['approved', 'rejected'].includes(r.status)).length },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as any)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 transition cursor-pointer ${
              tab === t.key
                ? 'bg-[#1e293b] text-white border border-blue-500/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1a1f2e]'
            }`}
          >
            <span>{t.label}</span>
            <span className="rounded-full bg-blue-600/30 px-2 py-0.5 text-[11px] font-bold text-blue-300">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#131722] p-3 rounded-2xl border border-[#232738]">
        <div className="relative flex-1 min-w-[220px]">
          <input
            type="text"
            placeholder="Search school, parent name, or review content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-xl bg-[#0b0e17] border border-[#272c3d] pl-3 pr-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={starFilter}
          onChange={(e) => setStarFilter(Number(e.target.value))}
          className="h-9 rounded-xl bg-[#0b0e17] border border-[#272c3d] px-3 text-xs text-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
        >
          <option value={0}>All Star Ratings ▾</option>
          <option value={5}>5 Stars (Exceptional)</option>
          <option value={4}>4 Stars (Very Good)</option>
          <option value={3}>3 Stars (Average)</option>
          <option value={2}>2 Stars (Poor)</option>
          <option value={1}>1 Star (Critical)</option>
        </select>
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border border-[#232738] bg-[#11141c] text-slate-500 text-xs">
            No reviews found in this queue.
          </div>
        ) : (
          filtered.map((r) => {
            const words = r.text.split(' ')
            return (
              <div
                key={r.id}
                className="rounded-2xl border border-[#222634] bg-[#11141c] p-5 space-y-4 shadow-xl"
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1b202c] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-white">{r.schoolName}</h2>
                      <span className="text-xs text-slate-400">· {r.schoolCity}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                      <span className="text-slate-200 font-semibold">{r.authorName}</span>
                      <span>({r.authorRole})</span>
                      {r.isVerifiedParent && (
                        <span className="rounded bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 text-[10px] font-bold">
                          ✓ Verified Parent
                        </span>
                      )}
                      <span>• {r.submittedAt}</span>
                    </div>
                  </div>

                  {/* Stars & Recommendation */}
                  <div className="flex items-center gap-3">
                    <span className="text-amber-400 font-bold text-sm tracking-widest">
                      {'★'.repeat(r.overallRating)}
                      <span className="text-slate-600">{'★'.repeat(5 - r.overallRating)}</span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        r.recommended
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {r.recommended ? '✓ Recommended' : '✕ Not Recommended'}
                    </span>
                  </div>
                </div>

                {/* Reason Alert if Reported or Removal Requested */}
                {(r.reportReason || r.removalReason) && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 space-y-1">
                    <strong className="block text-rose-300 font-bold">Flagged Reason:</strong>
                    <p>{r.reportReason || r.removalReason}</p>
                  </div>
                )}

                {/* Category Parameter Ratings Chips */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {Object.entries(r.categories).map(([k, score]) => (
                    <span
                      key={k}
                      className="rounded-lg bg-[#181d2a] border border-[#2b3346] px-2.5 py-1 text-slate-300 text-[11px]"
                    >
                      <strong className="capitalize">{k}:</strong> {score}★
                    </span>
                  ))}
                </div>

                {/* Interactive Word Redaction Workspace */}
                <div className="rounded-xl bg-[#0a0d14] border border-[#1f2433] p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <span>Review Text (Click any word to redact):</span>
                    {r.redactedWords.length > 0 && (
                      <span className="text-amber-400 font-mono">
                        {r.redactedWords.length} words redacted
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-slate-200 flex flex-wrap gap-1.5 pt-1">
                    {words.map((w, idx) => {
                      const cleanWord = w.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').trim()
                      const isRedacted = r.redactedWords.includes(cleanWord)
                      return (
                        <span
                          key={idx}
                          onClick={() => toggleRedactWord(r.id, cleanWord)}
                          title="Click to toggle word redaction"
                          className={`px-1.5 py-0.5 rounded cursor-pointer transition select-none ${
                            isRedacted
                              ? 'bg-rose-950 text-rose-300 border border-rose-500 line-through'
                              : 'hover:bg-blue-600/30 hover:text-white'
                          }`}
                        >
                          {isRedacted ? '[Edited by moderator]' : w}
                        </span>
                      )
                    })}
                  </p>
                </div>

                {/* Actions Footer */}
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#1b202c]">
                  <button
                    type="button"
                    onClick={() => handleDecide(r.id, 'reject')}
                    className="rounded-xl border border-rose-500/40 bg-[#251218] px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-900/40 transition cursor-pointer"
                  >
                    Reject Review
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecide(r.id, 'approve')}
                    className="rounded-xl bg-[#16a34a] hover:bg-[#15803d] px-5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                  >
                    {r.redactedWords.length > 0 ? 'Redact & Approve' : 'Approve Review'}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
