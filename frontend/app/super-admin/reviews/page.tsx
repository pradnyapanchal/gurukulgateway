'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/admin-api'
import { DisplayCountsEditor } from '@/components/super-admin/DisplayCountsEditor'
import { ChangeHistoryRevertPanel } from '@/components/shared/ChangeHistoryRevertPanel'

interface ReviewModerationItem {
  id: string
  dbId?: number
  schoolId: number
  schoolName: string
  schoolCity: string
  schoolBoard: string
  schoolType: string
  authorName: string
  authorRole: 'Parent' | 'Alumnus' | 'Student'
  isVerifiedParent: boolean
  overallRating: number
  recommended: boolean
  submittedAt: string
  rawDate: string
  title: string
  source: 'admin' | 'user'
  rawStatus: 'published' | 'hidden' | 'pending'
  status: 'new' | 'reported' | 'removal_requested' | 'approved' | 'rejected' | 'deleted'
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

function SuperAdminReviewsInner() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const rawSec = searchParams?.get('section')
  const urlSection: 'featured' | 'counts' | 'history' | 'reviews' =
    rawSec === 'featured' || rawSec === 'counts' || rawSec === 'history' ? rawSec : 'reviews'
  const [sectionMode, setSectionMode] = useState<'featured' | 'counts' | 'history' | 'reviews'>(urlSection)

  useEffect(() => {
    setSectionMode(urlSection)
  }, [urlSection])

  const switchSection = (next: 'featured' | 'counts' | 'history' | 'reviews') => {
    setSectionMode(next)
    router.replace(`/super-admin/reviews?section=${next}`, { scroll: false })
  }
  const [tab, setTab] = useState<'all' | 'new' | 'reported' | 'removal_requested' | 'deleted'>('all')
  const [reviews, setReviews] = useState<ReviewModerationItem[]>([])
  const [schoolsList, setSchoolsList] = useState<Array<{ id: number; name: string; city: string }>>([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [boardFilter, setBoardFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [starFilter, setStarFilter] = useState<number | 0>(0)
  const [sourceFilter, setSourceFilter] = useState<'' | 'admin' | 'user'>('')
  const [dateFilter, setDateFilter] = useState('')
  const [reviewModal, setReviewModal] = useState<{
    open: boolean
    editingId?: number | undefined
    schoolId: string
    author: string
    rating: number
    title: string
    text: string
    reviewedOn: string
    status: 'published' | 'hidden'
    source: 'admin' | 'user'
  } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [reviewCats, setReviewCats] = useState<Array<{ key: string; label: string; description?: string }>>([])
  const [newCatLabel, setNewCatLabel] = useState('')
  const [showCatEditor, setShowCatEditor] = useState(false)

  useEffect(() => {
    api<{ data?: Array<{ key: string; label: string; description?: string }> }>('/admin/site/review-categories')
      .then((res) => {
        if (Array.isArray(res?.data)) setReviewCats(res.data)
      })
      .catch(() => {})
  }, [])

  const saveReviewCats = async (next: Array<{ key: string; label: string; description?: string }>) => {
    setReviewCats(next)
    try {
      await api('/admin/site/review-categories', 'POST', { categories: next })
      setMsg('✓ Saved Review Categories live for all school profiles & SEO landing pages!')
      setTimeout(() => setMsg(null), 4000)
    } catch {}
  }

  const loadReviews = () => {
    setLoading(true)
    api<{ data: any[] }>('/reviews?status=all&limit=100')
      .then((res) => {
        const rows = res?.data || []
        const mapped: ReviewModerationItem[] = rows.map((r: any) => ({
          id: `db-${r.id}`,
          dbId: Number(r.id),
          schoolId: Number(r.schoolId || 0),
          schoolName: r.schoolName || `School #${r.schoolId}`,
          schoolCity: r.city || 'India',
          schoolBoard: Array.isArray(r.board) ? r.board[0] || 'CBSE' : r.board || 'CBSE',
          schoolType: r.type || 'Day School',
          authorName: r.author || 'Parent',
          authorRole: (r.role === 'Alumnus' || r.role === 'Student' ? r.role : 'Parent') as 'Parent' | 'Alumnus' | 'Student',
          isVerifiedParent: Boolean(r.verified),
          overallRating: Number(r.rating || 5),
          recommended: Number(r.rating || 5) >= 4,
          submittedAt: r.reviewedOn ? new Date(r.reviewedOn).toLocaleDateString('en-IN') : 'Recently',
          rawDate: r.reviewedOn ? String(r.reviewedOn).slice(0, 10) : '',
          title: r.title || '',
          source: String(r.source || '').toLowerCase() === 'admin' ? 'admin' : 'user',
          rawStatus: (r.status === 'hidden' || r.status === 'rejected' ? 'hidden' : r.status === 'published' ? 'published' : 'pending') as 'published' | 'hidden' | 'pending',
          status: r.status === 'published' ? 'approved' : r.status === 'rejected' || r.status === 'deleted' || r.status === 'hidden' ? 'deleted' : r.status === 'reported' ? 'reported' : r.status === 'removal_requested' ? 'removal_requested' : 'new',
          text: r.text || r.title || '',
          redactedWords: [],
          categories: r.ratings || {},
        }))
        setReviews(mapped)
      })
      .catch(() => setReviews([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadReviews()
    api<{ data?: { schools?: Array<{ id: number; name: string; city: string }> } }>('/super-admin/display-counts')
      .then((res) => {
        if (Array.isArray(res?.data?.schools)) setSchoolsList(res.data.schools)
      })
      .catch(() => {})
  }, [])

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

  const handleDecide = async (id: string, decision: 'approve' | 'reject' | 'delete') => {
    const target = reviews.find((r) => r.id === id)
    if (target?.dbId) {
      if (decision === 'delete') {
        await api(`/reviews/${target.dbId}`, 'DELETE').catch(() => null)
      } else {
        await api(`/reviews/${target.dbId}`, 'PATCH', {
          status: decision === 'approve' ? 'published' : 'hidden',
        }).catch(() => null)
      }
    }
    if (decision === 'delete') {
      setReviews((prev) => prev.filter((r) => r.id !== id))
    } else {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: decision === 'approve' ? 'approved' : 'rejected' } : r))
      )
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    setMsg(
      decision === 'approve'
        ? '✓ Review approved and published to school profile.'
        : decision === 'reject'
        ? '✕ Review hidden from public profile.'
        : '🗑 Review removed from platform.'
    )
    setTimeout(() => setMsg(null), 4000)
  }

  const handleBulkAction = async (decision: 'approve' | 'reject' | 'delete') => {
    if (selectedIds.size === 0) return
    const ids = Array.from(selectedIds)
    for (const id of ids) {
      const target = reviews.find((r) => r.id === id)
      if (target?.dbId) {
        if (decision === 'delete') {
          await api(`/reviews/${target.dbId}`, 'DELETE').catch(() => null)
        } else {
          await api(`/reviews/${target.dbId}`, 'PATCH', {
            status: decision === 'approve' ? 'published' : 'hidden',
          }).catch(() => null)
        }
      }
    }
    if (decision === 'delete') {
      setReviews((prev) => prev.filter((r) => !selectedIds.has(r.id)))
    } else {
      setReviews((prev) =>
        prev.map((r) => (selectedIds.has(r.id) ? { ...r, status: decision === 'approve' ? 'approved' : 'rejected' } : r))
      )
    }
    setSelectedIds(new Set())
    setMsg(
      decision === 'approve'
        ? `✓ Bulk approved ${ids.length} review(s).`
        : decision === 'reject'
        ? `✕ Bulk hidden ${ids.length} review(s).`
        : `🗑 Bulk deleted ${ids.length} review(s).`
    )
    setTimeout(() => setMsg(null), 4000)
  }

  const filtered = reviews.filter((r) => {
    if (tab === 'new' && r.status !== 'new') return false
    if (tab === 'reported' && r.status !== 'reported') return false
    if (tab === 'removal_requested' && r.status !== 'removal_requested') return false
    if (tab === 'deleted' && r.status !== 'deleted') return false

    if (search.trim()) {
      const q = search.toLowerCase()
      if (!r.schoolName.toLowerCase().includes(q) && !r.authorName.toLowerCase().includes(q) && !r.text.toLowerCase().includes(q) && !r.title.toLowerCase().includes(q)) {
        return false
      }
    }
    if (cityFilter && r.schoolCity.toLowerCase() !== cityFilter.toLowerCase()) return false
    if (boardFilter && r.schoolBoard.toLowerCase() !== boardFilter.toLowerCase()) return false
    if (typeFilter && r.schoolType.toLowerCase() !== typeFilter.toLowerCase()) return false
    if (starFilter > 0 && Math.round(r.overallRating) !== starFilter) return false
    if (sourceFilter && r.source !== sourceFilter) return false
    if (dateFilter && r.rawDate !== dateFilter) return false
    return true
  })

  const distinctCities = Array.from(new Set(reviews.map((r) => r.schoolCity).filter(Boolean)))

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16 text-(--ad-ink)">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-(--ad-ink)">Views &amp; Reviews Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-(--ad-muted)">
            Manage display views/review counts for featured or selected schools, and add, edit, publish, hide, or delete reviews.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchSection('featured')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${sectionMode === 'featured' ? 'bg-amber-600 text-white' : 'border border-(--ad-line) bg-(--ad-card) text-(--ad-ink)'}`}
          >
            All Featured Schools
          </button>
          <button
            type="button"
            onClick={() => switchSection('counts')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${sectionMode === 'counts' ? 'bg-(--ad-primary) text-white' : 'border border-(--ad-line) bg-(--ad-card) text-(--ad-ink)'}`}
          >
            Featured Views &amp; Counts
          </button>
          <button
            type="button"
            onClick={() => switchSection('history')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${sectionMode === 'history' ? 'bg-slate-800 text-white' : 'border border-(--ad-line) bg-(--ad-card) text-(--ad-ink)'}`}
          >
            Featured History &amp; Revert
          </button>
          <button
            type="button"
            onClick={() => switchSection('reviews')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${sectionMode === 'reviews' ? 'bg-(--ad-primary) text-white' : 'border border-(--ad-line) bg-(--ad-card) text-(--ad-ink)'}`}
          >
            Manage Reviews ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() =>
              setReviewModal({
                open: true,
                schoolId: String(schoolsList[0]?.id || ''),
                author: '',
                rating: 5,
                title: '',
                text: '',
                reviewedOn: new Date().toISOString().slice(0, 10),
                status: 'published',
                source: 'admin',
              })
            }
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            + Add Review
          </button>
          <Link
            href="/super-admin"
            className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-3.5 py-1.5 text-xs font-semibold text-(--ad-ink) hover:border-(--ad-primary)"
          >
            ← Super Admin Home
          </Link>
        </div>
      </div>

      {sectionMode === 'featured' && <DisplayCountsEditor initialSection="featured" />}
      {sectionMode === 'counts' && <DisplayCountsEditor initialSection="counts" />}
      {sectionMode === 'history' && <ChangeHistoryRevertPanel />}

      {sectionMode === 'reviews' && (
        <>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      {/* Configurable Review Categories Manager (Synced to Profile Review Form & SEO Landing Pages) */}
      <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-4 shadow-xs space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-extrabold text-(--ad-ink)">
              🏷️ Review Categories ({reviewCats.length})
            </span>
            <span className="ml-2 text-(--ad-muted)">
              Controls the optional category fields shown on all school profiles &amp; SEO landing pages.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowCatEditor((v) => !v)}
            className="rounded-lg border border-(--ad-line) px-3 py-1 font-bold text-(--ad-primary) hover:bg-slate-50 cursor-pointer"
          >
            {showCatEditor ? 'Hide Manager' : 'Manage Categories'}
          </button>
        </div>

        {showCatEditor && (
          <div className="space-y-3 border-t border-(--ad-line) pt-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
                placeholder="Add new review category (e.g. Infrastructure, Transport, Mess Food)…"
                className="flex-1 rounded-xl border border-(--ad-line) bg-(--ad-card) px-3 py-2 text-(--ad-ink)"
              />
              <button
                type="button"
                onClick={() => {
                  const lbl = newCatLabel.trim()
                  if (!lbl) return
                  const key = lbl.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
                  if (reviewCats.some((c) => c.key === key)) return
                  saveReviewCats([...reviewCats, { key, label: lbl }])
                  setNewCatLabel('')
                }}
                className="rounded-xl bg-(--ad-primary) px-4 py-2 font-bold text-white cursor-pointer"
              >
                + Add Category
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {reviewCats.map((c) => (
                <span
                  key={c.key}
                  className="inline-flex items-center gap-2 rounded-full border border-(--ad-line) bg-slate-50 px-3 py-1 font-bold text-(--ad-ink)"
                >
                  {c.label}
                  <button
                    type="button"
                    onClick={() => saveReviewCats(reviewCats.filter((x) => x.key !== c.key))}
                    className="text-rose-600 hover:underline cursor-pointer"
                    title="Remove category"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-(--ad-line) pb-3 text-xs sm:text-sm font-semibold">
        {[
          { key: 'all', label: 'All Reviews', count: reviews.length },
          { key: 'new', label: 'Pending Reviews', count: reviews.filter((r) => r.status === 'new').length },
          { key: 'reported', label: 'Reported by Users', count: reviews.filter((r) => r.status === 'reported').length },
          { key: 'removal_requested', label: 'Owner Removal Requests', count: reviews.filter((r) => r.status === 'removal_requested').length },
          { key: 'deleted', label: 'Hidden / Rejected', count: reviews.filter((r) => r.status === 'deleted').length },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key as any)
              setSelectedIds(new Set())
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 transition cursor-pointer ${
              tab === t.key
                ? 'bg-(--ad-primary) text-white shadow-xs'
                : 'text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-primary-soft)'
            }`}
          >
            <span>{t.label}</span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tab === t.key ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter Bar (Search + City + Board + Type + Star Rating) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-(--ad-card) p-3.5 rounded-2xl border border-(--ad-line) shadow-xs">
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search school, parent name, or review content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) pl-3 pr-8 text-xs text-(--ad-ink) placeholder-(--ad-muted) focus:outline-none focus:border-(--ad-primary)"
          />
        </div>

        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) cursor-pointer"
        >
          <option value="">All Cities ▾</option>
          {distinctCities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={boardFilter}
          onChange={(e) => setBoardFilter(e.target.value)}
          className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) cursor-pointer"
        >
          <option value="">All Boards ▾</option>
          <option value="CBSE">CBSE</option>
          <option value="ICSE">ICSE</option>
          <option value="IB">IB</option>
          <option value="IGCSE">IGCSE</option>
          <option value="State Board">State Board</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) cursor-pointer"
        >
          <option value="">All School Types ▾</option>
          <option value="Boarding School">Boarding School</option>
          <option value="Day School">Day School</option>
          <option value="Play School">Play School</option>
        </select>

        <select
          value={starFilter}
          onChange={(e) => setStarFilter(Number(e.target.value))}
          className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) cursor-pointer"
        >
          <option value={0}>All Star Ratings ▾</option>
          <option value={5}>5 Stars (Exceptional)</option>
          <option value={4}>4 Stars (Very Good)</option>
          <option value={3}>3 Stars (Average)</option>
          <option value={2}>2 Stars (Poor)</option>
          <option value={1}>1 Star (Critical)</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as '' | 'admin' | 'user')}
          className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) cursor-pointer"
        >
          <option value="">All Sources ▾</option>
          <option value="admin">Admin-added</option>
          <option value="user">User submitted</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary)"
        />
      </div>

      {/* Bulk Moderation Toolbar */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--ad-line) bg-(--ad-card) px-4 py-2.5 shadow-xs text-xs">
          <label className="flex items-center gap-2 font-semibold text-(--ad-ink) cursor-pointer">
            <input
              type="checkbox"
              checked={selectedIds.size > 0 && selectedIds.size === filtered.length}
              onChange={(e) => {
                if (e.target.checked) setSelectedIds(new Set(filtered.map((r) => r.id)))
                else setSelectedIds(new Set())
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>Select all ({selectedIds.size} of {filtered.length} selected)</span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={() => handleBulkAction('approve')}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition disabled:opacity-40 cursor-pointer"
            >
              ✓ Bulk Approve ({selectedIds.size})
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={() => handleBulkAction('reject')}
              className="rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-1.5 text-xs font-bold text-slate-700 transition disabled:opacity-40 cursor-pointer"
            >
              ✕ Bulk Hide ({selectedIds.size})
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={() => {
                if (confirm(`Permanently delete ${selectedIds.size} selected review(s)?`)) {
                  handleBulkAction('delete')
                }
              }}
              className="rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 px-4 py-1.5 text-xs font-bold text-rose-700 transition disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <span>🗑 Bulk Delete ({selectedIds.size})</span>
            </button>
          </div>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12 rounded-2xl border border-(--ad-line) bg-(--ad-card) text-(--ad-muted) text-xs">
            Loading reviews...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border border-(--ad-line) bg-(--ad-card) text-(--ad-muted) text-xs">
            No reviews found matching your filters.
          </div>
        ) : (
          filtered.map((r) => {
            const words = r.text.split(' ')
            const isSelected = selectedIds.has(r.id)
            return (
              <div
                key={r.id}
                className={`rounded-2xl border bg-(--ad-card) p-5 space-y-4 shadow-xs transition ${
                  isSelected ? 'border-(--ad-primary) ring-2 ring-blue-500/15' : 'border-(--ad-line)'
                }`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-(--ad-line) pb-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {
                        setSelectedIds((prev) => {
                          const next = new Set(prev)
                          if (next.has(r.id)) next.delete(r.id)
                          else next.add(r.id)
                          return next
                        })
                      }}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-(--ad-ink)">{r.schoolName}</h2>
                        <span className="text-xs text-(--ad-muted)">· {r.schoolCity}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {r.schoolBoard} · {r.schoolType}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.source === 'admin' ? 'bg-purple-100 text-purple-800 border border-purple-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                          {r.source === 'admin' ? 'Admin-added' : 'User submitted'}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${r.rawStatus === 'published' ? 'bg-emerald-100 text-emerald-800' : r.rawStatus === 'hidden' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'}`}>
                          {r.rawStatus}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-(--ad-muted) mt-1">
                        <span className="text-(--ad-ink) font-semibold">{r.authorName}</span>
                        <span>({r.authorRole})</span>
                        {r.isVerifiedParent && (
                          <span className="rounded bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold">
                            ✓ Verified Parent
                          </span>
                        )}
                        <span>• {r.submittedAt}</span>
                      </div>
                    </div>
                  </div>

                  {/* Stars & Recommendation */}
                  <div className="flex items-center gap-3">
                    <span className="text-amber-500 font-bold text-sm tracking-widest">
                      {'★'.repeat(r.overallRating)}
                      <span className="text-slate-300">{'★'.repeat(5 - r.overallRating)}</span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        r.recommended
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {r.recommended ? '✓ Recommended' : '✕ Not Recommended'}
                    </span>
                  </div>
                </div>

                {/* Reason Alert if Reported or Removal Requested */}
                {(r.reportReason || r.removalReason) && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
                    <strong className="block text-rose-900 font-bold">Flagged Reason:</strong>
                    <p>{r.reportReason || r.removalReason}</p>
                  </div>
                )}

                {/* Category Parameter Ratings Chips */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {Object.entries(r.categories).map(([k, score]) => (
                    <span
                      key={k}
                      className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-slate-700 text-[11px]"
                    >
                      <strong className="capitalize">{k}:</strong> {score}★
                    </span>
                  ))}
                </div>

                {/* Interactive Word Redaction Workspace */}
                <div className="rounded-xl bg-slate-50 border border-(--ad-line) p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-(--ad-muted) uppercase tracking-wider">
                    <span>Review Text (Click any word to redact):</span>
                    {r.redactedWords.length > 0 && (
                      <span className="text-amber-700 font-mono">
                        {r.redactedWords.length} words redacted
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-(--ad-ink) flex flex-wrap gap-1.5 pt-1">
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
                              ? 'bg-rose-100 text-rose-800 border border-rose-300 line-through'
                              : 'hover:bg-blue-100 hover:text-blue-900'
                          }`}
                        >
                          {isRedacted ? '[Edited by moderator]' : w}
                        </span>
                      )
                    })}
                  </p>
                </div>

                {/* Actions Footer */}
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-(--ad-line)">
                  {r.dbId && (
                    <button
                      type="button"
                      onClick={() =>
                        setReviewModal({
                          open: true,
                          editingId: r.dbId,
                          schoolId: String(r.schoolId),
                          author: r.authorName,
                          rating: r.overallRating,
                          title: r.title,
                          text: r.text,
                          reviewedOn: r.rawDate || new Date().toISOString().slice(0, 10),
                          status: r.rawStatus === 'hidden' ? 'hidden' : 'published',
                          source: r.source,
                        })
                      }
                      className="rounded-xl border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                    >
                      Edit Review
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete review from "${r.authorName}" for ${r.schoolName}?`)) {
                        handleDecide(r.id, 'delete')
                      }
                    }}
                    className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer flex items-center gap-1"
                    title="Permanently remove review from school"
                  >
                    <span>🗑 Delete Review</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecide(r.id, 'reject')}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    Hide Review
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecide(r.id, 'approve')}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                  >
                    {r.redactedWords.length > 0 ? 'Redact & Approve' : 'Publish / Approve'}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
        </>
      )}

      {reviewModal?.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setReviewModal(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                if (reviewModal.editingId) {
                  await api(`/reviews/${reviewModal.editingId}`, 'PATCH', {
                    author: reviewModal.author,
                    rating: reviewModal.rating,
                    title: reviewModal.title,
                    text: reviewModal.text,
                    reviewedOn: reviewModal.reviewedOn,
                    status: reviewModal.status,
                    source: reviewModal.source,
                  })
                  setMsg('✓ Review updated.')
                } else {
                  await api('/reviews', 'POST', {
                    schoolId: Number(reviewModal.schoolId),
                    author: reviewModal.author,
                    rating: reviewModal.rating,
                    title: reviewModal.title,
                    text: reviewModal.text,
                    reviewedOn: reviewModal.reviewedOn,
                    status: reviewModal.status,
                    source: reviewModal.source,
                  })
                  setMsg('✓ New review added.')
                }
                setReviewModal(null)
                loadReviews()
              } catch {
                setMsg('Could not save review.')
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">{reviewModal.editingId ? 'Edit Review' : 'Add Review'}</h3>
            {!reviewModal.editingId && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">School</label>
                <select
                  required
                  value={reviewModal.schoolId}
                  onChange={(e) => setReviewModal({ ...reviewModal, schoolId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {schoolsList.map((sc) => (
                    <option key={sc.id} value={sc.id}>{sc.name} ({sc.city})</option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reviewer Name</label>
                <input required value={reviewModal.author} onChange={(e) => setReviewModal({ ...reviewModal, author: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Rating (1 to 5)</label>
                <select value={reviewModal.rating} onChange={(e) => setReviewModal({ ...reviewModal, rating: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <input type="date" value={reviewModal.reviewedOn} onChange={(e) => setReviewModal({ ...reviewModal, reviewedOn: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select value={reviewModal.status} onChange={(e) => setReviewModal({ ...reviewModal, status: e.target.value as 'published' | 'hidden' })} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  <option value="published">Published</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Source</label>
                <select value={reviewModal.source} onChange={(e) => setReviewModal({ ...reviewModal, source: e.target.value as 'admin' | 'user' })} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  <option value="admin">Admin-added</option>
                  <option value="user">User submitted</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Review Title</label>
              <input value={reviewModal.title} onChange={(e) => setReviewModal({ ...reviewModal, title: e.target.value })} placeholder="Headline..." className="w-full rounded-lg border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Review Text</label>
              <textarea required rows={3} value={reviewModal.text} onChange={(e) => setReviewModal({ ...reviewModal, text: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReviewModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-(--ad-primary) px-4 py-2 font-bold text-white cursor-pointer">Save Review</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default function SuperAdminReviewsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading reviews &amp; counts...</div>}>
      <SuperAdminReviewsInner />
    </Suspense>
  )
}
