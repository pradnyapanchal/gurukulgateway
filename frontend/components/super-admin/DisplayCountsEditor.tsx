'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/admin-api'
import { pushPanelNotification } from '@/components/ui/NotificationBell'

interface SchoolCountRow {
  id: number
  slug?: string
  name: string
  city: string
  state: string
  type: string
  views: number
  reviews: number
  actual_views?: number
  actual_reviews?: number
  published_review_records?: number
  total_review_records?: number
  pin_recommended?: boolean
  partner?: boolean
  is_featured?: boolean
  views_mode?: 'dynamic' | 'manual'
  reviews_mode?: 'dynamic' | 'manual'
  manual_views?: number | null
  manual_reviews?: number | null
  displayed_views?: number
  displayed_reviews?: number
  featured_priority?: number
  show_on_homepage?: boolean
  show_badge?: boolean
  badge_label?: string
}

interface FeaturedCfgRow {
  priority: number
  show_on_homepage: boolean
  show_badge: boolean
  badge_label: string
}

interface OverrideRow {
  views: string
  views_mode: 'dynamic' | 'manual'
  reviews: string
  reviews_mode: 'dynamic' | 'manual'
}

interface ReviewRecord {
  id: number
  schoolId?: number
  school_id?: number
  author: string
  role?: string
  rating: number
  title?: string | null
  text: string
  status: 'published' | 'pending' | 'hidden'
  source?: string | null
  reviewedOn?: string
  createdAt?: string
}

type SectionTab = 'featured' | 'counts' | 'reviews'
const PAGE_SIZE = 50

function emitHistoryUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gg:history-updated'))
  }
}

export function DisplayCountsEditor({ initialSection = 'counts' }: { initialSection?: SectionTab } = {}) {
  const [section, setSection] = useState<SectionTab>(initialSection)
  useEffect(() => {
    setSection(initialSection)
  }, [initialSection])
  const [schools, setSchools] = useState<SchoolCountRow[]>([])
  const [featuredIds, setFeaturedIds] = useState<Set<number>>(new Set())
  const [overrides, setOverrides] = useState<Record<string, OverrideRow>>({})
  const [featuredCfg, setFeaturedCfg] = useState<Record<string, FeaturedCfgRow>>({})
  const [savingFeaturedCfg, setSavingFeaturedCfg] = useState(false)
  const [scope, setScope] = useState<'featured' | 'all' | 'non_featured'>('featured')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showAllRows, setShowAllRows] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingRowId, setSavingRowId] = useState<number | null>(null)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  // Section 3: Separate Review Content Management state
  const [reviews, setReviews] = useState<ReviewRecord[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [reviewSchoolId, setReviewSchoolId] = useState<string>('')
  const [reviewStatusFilter, setReviewStatusFilter] = useState<string>('all')
  const [reviewSearch, setReviewSearch] = useState('')
  const [showAddReview, setShowAddReview] = useState(false)
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null)
  const [rvForm, setRvForm] = useState({
    schoolId: '',
    author: '',
    role: 'Parent',
    rating: '5',
    title: '',
    text: '',
    status: 'published' as 'published' | 'pending' | 'hidden',
  })
  const [rvBusy, setRvBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const res = await api<{
        data: {
          overrides: Record<string, { views?: number; views_mode?: 'dynamic' | 'manual'; reviews?: number; reviews_mode?: 'dynamic' | 'manual' }>
          featured_config?: { items?: Record<string, Partial<FeaturedCfgRow>> }
          featured_ids: number[]
          schools: SchoolCountRow[]
          total_schools?: number
        }
      }>(`/super-admin/display-counts?_t=${Date.now()}`)
      const d = res?.data
      if (d) {
        setSchools(d.schools || [])
        const fset = new Set<number>(d.featured_ids || [])
        ;(d.schools || []).forEach((s) => {
          if (s.is_featured || s.pin_recommended || s.partner) fset.add(s.id)
        })
        setFeaturedIds(fset)
        const mapped: Record<string, OverrideRow> = {}
        for (const [k, v] of Object.entries(d.overrides || {})) {
          mapped[k] = {
            views: v.views !== undefined && v.views !== null ? String(v.views) : '',
            views_mode: v.views_mode === 'manual' ? 'manual' : 'dynamic',
            reviews: v.reviews !== undefined && v.reviews !== null ? String(v.reviews) : '',
            reviews_mode: v.reviews_mode === 'manual' ? 'manual' : 'dynamic',
          }
        }
        setOverrides(mapped)
        const rawFc = d.featured_config?.items || {}
        const fcMapped: Record<string, FeaturedCfgRow> = {}
        for (const sc of d.schools || []) {
          const k = String(sc.id)
          const raw = rawFc[k] || {}
          fcMapped[k] = {
            priority: Number(raw.priority ?? sc.featured_priority ?? 100),
            show_on_homepage: raw.show_on_homepage !== undefined ? Boolean(raw.show_on_homepage) : (sc.show_on_homepage ?? true),
            show_badge: raw.show_badge !== undefined ? Boolean(raw.show_badge) : (sc.show_badge ?? true),
            badge_label: String(raw.badge_label || sc.badge_label || 'Featured'),
          }
        }
        setFeaturedCfg(fcMapped)
      }
    } catch (e: any) {
      setErr(e?.message || 'Failed to load schools and display counts.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true)
    try {
      const qs = new URLSearchParams()
      qs.set('limit', '100')
      if (reviewStatusFilter !== 'all') qs.set('status', reviewStatusFilter)
      const path = reviewSchoolId
        ? `/schools/${encodeURIComponent(reviewSchoolId)}/reviews?${qs.toString()}`
        : `/reviews?${qs.toString()}`
      const res = await api<{ data: ReviewRecord[] }>(path)
      setReviews(Array.isArray(res?.data) ? res.data : [])
    } catch {
      setReviews([])
    } finally {
      setReviewsLoading(false)
    }
  }, [reviewSchoolId, reviewStatusFilter])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (section === 'reviews') {
      void loadReviews()
    }
  }, [section, loadReviews])

  useEffect(() => {
    setPage(1)
  }, [scope, search, section])

  const schoolNameById = useMemo(() => {
    const m = new Map<number, string>()
    schools.forEach((s) => m.set(s.id, s.name))
    return m
  }, [schools])

  const isFeatured = useCallback(
    (s: SchoolCountRow) => Boolean(s.is_featured || s.partner || s.pin_recommended || featuredIds.has(s.id)),
    [featuredIds],
  )

  const stats = useMemo(() => {
    let featured = 0
    let manualViews = 0
    let manualReviews = 0
    schools.forEach((s) => {
      const feat = isFeatured(s)
      if (feat) {
        featured += 1
        const ov = overrides[String(s.id)]
        if (ov?.views_mode === 'manual' && ov.views !== '') manualViews += 1
        if (ov?.reviews_mode === 'manual' && ov.reviews !== '') manualReviews += 1
      }
    })
    return { total: schools.length, featured, nonFeatured: schools.length - featured, manualViews, manualReviews }
  }, [schools, isFeatured, overrides])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return schools.filter((s) => {
      const feat = isFeatured(s)
      if (scope === 'featured' && !feat) return false
      if (scope === 'non_featured' && feat) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q) ||
        (s.state || '').toLowerCase().includes(q) ||
        String(s.id) === q
      )
    })
  }, [schools, isFeatured, scope, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleRows = showAllRows
    ? filtered
    : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const filteredReviews = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase()
    if (!q) return reviews
    return reviews.filter((r) => {
      const sName = schoolNameById.get(Number(r.schoolId ?? r.school_id ?? 0)) || ''
      return (
        (r.author || '').toLowerCase().includes(q) ||
        (r.title || '').toLowerCase().includes(q) ||
        (r.text || '').toLowerCase().includes(q) ||
        sName.toLowerCase().includes(q)
      )
    })
  }, [reviews, reviewSearch, schoolNameById])

  const setField = (id: number, field: 'views' | 'reviews', val: string) => {
    const k = String(id)
    const digitsOnly = val.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '')
    const modeField = field === 'views' ? 'views_mode' : 'reviews_mode'
    setOverrides((prev) => {
      const cur = prev[k] || { views: '', views_mode: 'dynamic', reviews: '', reviews_mode: 'dynamic' }
      return {
        ...prev,
        [k]: {
          ...cur,
          [field]: digitsOnly,
          // Keep Manual Mode active while typing/clearing; only clicking Dynamic switches mode back
          [modeField]: 'manual',
        },
      }
    })
  }

  const persistSchoolCounts = async (s: SchoolCountRow, nextOv: OverrideRow, reason?: string) => {
    setSavingRowId(s.id)
    setMsg('')
    setErr('')
    try {
      const feat = isFeatured(s)
      const payload = {
        action: 'update_school_counts',
        school_id: s.id,
        views_mode: feat ? nextOv.views_mode : 'dynamic',
        reviews_mode: feat ? nextOv.reviews_mode : 'dynamic',
        ...(nextOv.views.trim() !== '' ? { views: Math.max(0, Number(nextOv.views) || 0) } : {}),
        ...(nextOv.reviews.trim() !== '' ? { reviews: Math.max(0, Number(nextOv.reviews) || 0) } : {}),
      }
      const res = await api<{
        data?: {
          entry?: { views?: number; views_mode?: 'dynamic' | 'manual'; reviews?: number; reviews_mode?: 'dynamic' | 'manual' }
          school?: {
            actual_views: number
            actual_reviews: number
            views_mode: 'dynamic' | 'manual'
            reviews_mode: 'dynamic' | 'manual'
            displayed_views: number
            displayed_reviews: number
          }
        }
      }>('/super-admin/display-counts', 'POST', payload)
      const updated = res?.data?.school
      const savedEntry = res?.data?.entry
      if (updated) {
        setSchools((prev) =>
          prev.map((row) =>
            row.id === s.id
              ? {
                  ...row,
                  views: updated.actual_views,
                  reviews: updated.actual_reviews,
                  actual_views: updated.actual_views,
                  actual_reviews: updated.actual_reviews,
                  views_mode: updated.views_mode,
                  reviews_mode: updated.reviews_mode,
                  displayed_views: updated.displayed_views,
                  displayed_reviews: updated.displayed_reviews,
                }
              : row,
          ),
        )
      }
      if (savedEntry) {
        setOverrides((prev) => ({
          ...prev,
          [String(s.id)]: {
            views: savedEntry.views !== undefined && savedEntry.views !== null ? String(savedEntry.views) : '',
            views_mode: savedEntry.views_mode === 'manual' ? 'manual' : 'dynamic',
            reviews: savedEntry.reviews !== undefined && savedEntry.reviews !== null ? String(savedEntry.reviews) : '',
            reviews_mode: savedEntry.reviews_mode === 'manual' ? 'manual' : 'dynamic',
          },
        }))
      }
      const note =
        reason ||
        `Saved ${s.name} — Views: ${payload.views_mode.toUpperCase()}, Reviews: ${payload.reviews_mode.toUpperCase()}.`
      setMsg(note)
      pushPanelNotification('Display Counts Updated', note, '/super-admin/display-counts')
      emitHistoryUpdated()
    } catch (e: any) {
      setErr(e?.message || 'Could not save school counts.')
    } finally {
      setSavingRowId(null)
    }
  }

  const setCountMode = (s: SchoolCountRow, field: 'views_mode' | 'reviews_mode', nextMode: 'dynamic' | 'manual') => {
    if (nextMode === 'manual' && !isFeatured(s)) {
      setErr('Manual count manipulation is exclusively available for Featured schools.')
      return
    }
    const k = String(s.id)
    const cur = overrides[k] || { views: '', views_mode: 'dynamic', reviews: '', reviews_mode: 'dynamic' }
    const next: OverrideRow = { ...cur, [field]: nextMode }
    if (field === 'views_mode' && nextMode === 'manual' && cur.views === '') {
      const actual = s.actual_views ?? s.views ?? 0
      next.views = actual > 0 ? String(actual) : ''
    }
    if (field === 'reviews_mode' && nextMode === 'manual' && cur.reviews === '') {
      const actual = s.actual_reviews ?? s.reviews ?? 0
      next.reviews = actual > 0 ? String(actual) : ''
    }
    setOverrides((prev) => ({ ...prev, [k]: next }))
    // Switching back to Dynamic auto-saves immediately and pulls the latest real dynamic counts!
    if (nextMode === 'dynamic') {
      const label = field === 'views_mode' ? 'Views' : 'Reviews'
      void persistSchoolCounts(s, next, `${s.name} ${label} switched back to live Dynamic count.`)
    }
  }

  const toggleFeatured = async (school: SchoolCountRow, nextState: boolean) => {
    setTogglingId(school.id)
    setMsg('')
    setErr('')
    try {
      const res = await api<{
        data: {
          featured_ids: number[]
          overrides?: Record<string, any>
          school?: {
            actual_views: number
            actual_reviews: number
            views_mode: 'dynamic' | 'manual'
            reviews_mode: 'dynamic' | 'manual'
            displayed_views: number
            displayed_reviews: number
          }
        }
      }>(
        '/super-admin/display-counts',
        'POST',
        { action: 'toggle_featured', school_id: school.id, is_featured: nextState },
      )
      if (res?.data?.featured_ids) {
        setFeaturedIds(new Set(res.data.featured_ids))
      }
      const updated = res?.data?.school
      setSchools((prev) =>
        prev.map((s) =>
          s.id === school.id
            ? {
                ...s,
                pin_recommended: nextState,
                partner: nextState,
                is_featured: nextState,
                views_mode: updated?.views_mode ?? (nextState ? (s.views_mode ?? 'dynamic') : 'dynamic'),
                reviews_mode: updated?.reviews_mode ?? (nextState ? (s.reviews_mode ?? 'dynamic') : 'dynamic'),
                ...(updated
                  ? {
                      views: updated.actual_views,
                      reviews: updated.actual_reviews,
                      actual_views: updated.actual_views,
                      actual_reviews: updated.actual_reviews,
                      displayed_views: updated.displayed_views,
                      displayed_reviews: updated.displayed_reviews,
                    }
                  : {}),
              }
            : s,
        ),
      )
      if (!nextState) {
        setOverrides((prev) => {
          const cur = prev[String(school.id)]
          if (!cur) return prev
          return {
            ...prev,
            [String(school.id)]: { ...cur, views_mode: 'dynamic', reviews_mode: 'dynamic' },
          }
        })
      }
      const note = nextState
        ? `${school.name} marked as Featured — Manual Views & Reviews controls unlocked.`
        : `${school.name} removed from Featured — automatic Dynamic Views & Reviews restored.`
      setMsg(note)
      pushPanelNotification('Featured Status Updated', note, '/super-admin/display-counts')
      emitHistoryUpdated()
    } catch (e: any) {
      setErr(e?.message || 'Failed to update featured status.')
    } finally {
      setTogglingId(null)
    }
  }

  const saveSingleSchool = async (s: SchoolCountRow) => {
    const ov = overrides[String(s.id)] || { views: '', views_mode: 'dynamic', reviews: '', reviews_mode: 'dynamic' }
    await persistSchoolCounts(s, ov)
  }

  const updateFeaturedCfg = (key: string, patch: Partial<FeaturedCfgRow>) => {
    setFeaturedCfg((prev) => ({
      ...prev,
      [key]: {
        priority: prev[key]?.priority ?? 100,
        show_on_homepage: prev[key]?.show_on_homepage ?? true,
        show_badge: prev[key]?.show_badge ?? true,
        badge_label: prev[key]?.badge_label ?? 'Featured',
        ...patch,
      },
    }))
  }

  const saveFeaturedConfig = async () => {
    setSavingFeaturedCfg(true)
    setMsg('')
    setErr('')
    try {
      const payloadItems: Record<string, FeaturedCfgRow> = {}
      for (const sc of schools) {
        const k = String(sc.id)
        if (isFeatured(sc) && featuredCfg[k]) {
          payloadItems[k] = featuredCfg[k]
        }
      }
      await api('/super-admin/display-counts', 'POST', { action: 'save_featured_config', items: payloadItems })
      setMsg('✓ Saved Featured ordering, priority & visibility settings! Recorded in Featured History & Revert.')
      pushPanelNotification('Featured Settings Updated', `Saved ordering & display settings for ${Object.keys(payloadItems).length} featured schools.`)
      emitHistoryUpdated()
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Failed to save featured settings.')
    } finally {
      setSavingFeaturedCfg(false)
    }
  }

  const saveAll = async () => {
    setSaving(true)
    setMsg('')
    setErr('')
    try {
      const payload: Record<string, { views?: number; views_mode: 'dynamic' | 'manual'; reviews?: number; reviews_mode: 'dynamic' | 'manual' }> = {}
      for (const [k, v] of Object.entries(overrides)) {
        const sid = Number(k)
        const sObj = schools.find((x) => x.id === sid)
        const feat = sObj ? isFeatured(sObj) : featuredIds.has(sid)
        const entry: { views?: number; views_mode: 'dynamic' | 'manual'; reviews?: number; reviews_mode: 'dynamic' | 'manual' } = {
          views_mode: feat && v.views_mode === 'manual' && v.views.trim() !== '' ? 'manual' : 'dynamic',
          reviews_mode: feat && v.reviews_mode === 'manual' && v.reviews.trim() !== '' ? 'manual' : 'dynamic',
        }
        if (v.views.trim() !== '' && !Number.isNaN(Number(v.views))) entry.views = Math.max(0, Number(v.views))
        if (v.reviews.trim() !== '' && !Number.isNaN(Number(v.reviews))) entry.reviews = Math.max(0, Number(v.reviews))
        payload[k] = entry
      }
      const res = await api<{ data?: { overrides?: Record<string, any> } }>('/super-admin/display-counts', 'PUT', { overrides: payload })
      if (res?.data?.overrides) {
        const mapped: Record<string, OverrideRow> = {}
        for (const [k, v] of Object.entries(res.data.overrides)) {
          mapped[k] = {
            views: v?.views !== undefined && v?.views !== null ? String(v.views) : '',
            views_mode: v?.views_mode === 'manual' ? 'manual' : 'dynamic',
            reviews: v?.reviews !== undefined && v?.reviews !== null ? String(v.reviews) : '',
            reviews_mode: v?.reviews_mode === 'manual' ? 'manual' : 'dynamic',
          }
        }
        setOverrides(mapped)
      }
      const note = 'Saved all Featured Views & Reviews display counts. Live dynamic analytics continue recording in the background.'
      setMsg(note)
      pushPanelNotification('Display Counts Saved', note, '/super-admin/display-counts')
      emitHistoryUpdated()
    } catch (e: any) {
      setErr(e?.message || 'Failed to save display counts.')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault()
    setRvBusy(true)
    setMsg('')
    setErr('')
    try {
      if (editingReviewId) {
        await api(`/reviews/${editingReviewId}`, 'PATCH', {
          author: rvForm.author.trim() || 'Parent',
          role: rvForm.role.trim() || 'Parent',
          rating: Math.max(1, Math.min(5, Number(rvForm.rating) || 5)),
          title: rvForm.title.trim(),
          text: rvForm.text.trim(),
          status: rvForm.status,
        })
        setMsg('Review updated successfully (actual review count synced in background).')
        pushPanelNotification('Review Updated', `Updated review #${editingReviewId}.`, '/super-admin/reviews')
      } else {
        if (!rvForm.schoolId) {
          setErr('Please select a school first.')
          setRvBusy(false)
          return
        }
        await api('/reviews', 'POST', {
          schoolId: Number(rvForm.schoolId),
          author: rvForm.author.trim() || 'Parent',
          role: rvForm.role.trim() || 'Parent',
          rating: Math.max(1, Math.min(5, Number(rvForm.rating) || 5)),
          title: rvForm.title.trim(),
          text: rvForm.text.trim(),
          status: rvForm.status,
          source: 'super-admin',
        })
        setMsg('New review record added (actual dynamic review count updated automatically).')
        pushPanelNotification('Review Added', `Added review by ${rvForm.author.trim() || 'Parent'}.`, '/super-admin/reviews')
      }
      setShowAddReview(false)
      setEditingReviewId(null)
      setRvForm({ schoolId: reviewSchoolId || '', author: '', role: 'Parent', rating: '5', title: '', text: '', status: 'published' })
      await Promise.all([loadReviews(), load()])
      emitHistoryUpdated()
    } catch (e: any) {
      setErr(e?.message || 'Could not save review record.')
    } finally {
      setRvBusy(false)
    }
  }

  const handleQuickReviewStatus = async (rv: ReviewRecord, nextStatus: 'published' | 'hidden') => {
    try {
      await api(`/reviews/${rv.id}`, 'PATCH', { status: nextStatus })
      setMsg(`Review #${rv.id} marked as ${nextStatus}.`)
      pushPanelNotification('Review Status Changed', `Review #${rv.id} is now ${nextStatus}.`, '/super-admin/reviews')
      await Promise.all([loadReviews(), load()])
      emitHistoryUpdated()
    } catch (e: any) {
      setErr(e?.message || 'Failed to update review status.')
    }
  }

  const handleDeleteReview = async (rv: ReviewRecord) => {
    if (!confirm(`Delete review by "${rv.author}" permanently?`)) return
    try {
      await api(`/reviews/${rv.id}`, 'DELETE')
      setMsg(`Deleted review by "${rv.author}".`)
      pushPanelNotification('Review Deleted', `Deleted review #${rv.id}.`, '/super-admin/reviews')
      await Promise.all([loadReviews(), load()])
      emitHistoryUpdated()
    } catch (e: any) {
      setErr(e?.message || 'Failed to delete review.')
    }
  }

  return (
    <div className="space-y-4">
      {/* Header + Segregated Section Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Featured Schools — Manual &amp; Dynamic Views, Reviews &amp; Content Center
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All schools track real dynamic views &amp; reviews continuously in the background. Manual count display is unlocked <b>exclusively for Featured schools</b>; unfeaturing or switching to Dynamic restores live actual counts immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
              Total DB: {stats.total}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-semibold">
              Featured: {stats.featured}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 font-semibold">
              Manual Views: {stats.manualViews}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-semibold">
              Manual Reviews: {stats.manualReviews}
            </span>
          </div>
        </div>

        {/* Segregated 3-Section Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setSection('featured')
              setScope('all')
            }}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              section === 'featured'
                ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs'
                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="text-xs font-bold">1. Featured Schools Placement</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Mark or unmark Featured schools across all {stats.total} database records
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSection('counts')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              section === 'counts'
                ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-xs'
                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="text-xs font-bold">2. Manual vs. Dynamic Views &amp; Reviews Counts</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Featured-only manual overrides with live dynamic counts tracked separately
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSection('reviews')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              section === 'reviews'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs'
                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="text-xs font-bold">3. Separate Review Content Management</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Add, edit, publish, hide, or delete actual review records independently
            </div>
          </button>
        </div>

        {msg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {msg}
          </div>
        )}
        {err && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {err}
          </div>
        )}
      </div>

      {/* SECTION 1 & SECTION 2: Featured Placement / Manual & Dynamic Counts */}
      {(section === 'featured' || section === 'counts') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setScope('featured')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    scope === 'featured' ? 'bg-amber-500 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Featured Only ({stats.featured})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    scope === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Database Schools ({stats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('non_featured')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    scope === 'non_featured' ? 'bg-slate-700 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Non-Featured ({stats.nonFeatured})
                </button>
              </div>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by school name, city, state, or ID..."
                className="w-64 sm:w-80 px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void load()}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                ↻ Refresh Live Counts
              </button>
              {section === 'featured' && (
                <button
                  type="button"
                  onClick={() => void saveFeaturedConfig()}
                  disabled={savingFeaturedCfg}
                  className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingFeaturedCfg ? 'Saving...' : 'Save Featured Order & Visibility'}
                </button>
              )}
              {section === 'counts' && (
                <button
                  type="button"
                  onClick={() => void saveAll()}
                  disabled={saving}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save All Display Counts'}
                </button>
              )}
            </div>
          </div>

          {section === 'featured' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
              <b>Featured Rule:</b> Only schools marked as Featured appear in Featured placements and unlock Manual Views &amp; Reviews controls. Removing Featured status immediately restores live Dynamic Views &amp; Reviews on the website.
            </div>
          )}

          {section === 'counts' && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900">
              <b>Count Separation Guarantee:</b> Changing Displayed Reviews Count here <b>never modifies, duplicates, or deletes</b> actual review records. Live actual views and reviews keep accumulating in the background even while Manual Mode is active.
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading all database schools...</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 text-left">
                  <tr>
                    <th className="px-3 py-2.5">School</th>
                    <th className="px-3 py-2.5">Featured Status</th>
                    {section === 'counts' && (
                      <>
                        <th className="px-3 py-2.5">Views (Active / Actual vs Manual)</th>
                        <th className="px-3 py-2.5">Reviews (Active / Actual vs Manual)</th>
                        <th className="px-3 py-2.5 text-right">Action</th>
                      </>
                    )}
                    {section === 'featured' && (
                      <>
                        <th className="px-3 py-2.5">Order &amp; Priority</th>
                        <th className="px-3 py-2.5">Visibility &amp; Display Settings</th>
                        <th className="px-3 py-2.5">Live Counts &amp; Modes</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map((s) => {
                    const feat = isFeatured(s)
                    const ov = overrides[String(s.id)] || { views: '', views_mode: 'dynamic', reviews: '', reviews_mode: 'dynamic' }
                    const actualViews = s.actual_views ?? s.views ?? 0
                    const actualReviews = s.actual_reviews ?? s.reviews ?? 0
                    const vMode: 'dynamic' | 'manual' = feat && ov.views_mode === 'manual' ? 'manual' : 'dynamic'
                    const rMode: 'dynamic' | 'manual' = feat && ov.reviews_mode === 'manual' ? 'manual' : 'dynamic'
                    const displayedViews = vMode === 'manual' ? (ov.views !== '' ? Number(ov.views) : actualViews) : actualViews
                    const displayedReviews = rMode === 'manual' ? (ov.reviews !== '' ? Number(ov.reviews) : actualReviews) : actualReviews

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70 align-top">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{s.name}</div>
                          <div className="text-[11px] text-slate-500">
                            #{s.id} · {s.city}, {s.state} · {s.type}
                          </div>
                        </td>

                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            disabled={togglingId === s.id}
                            onClick={() => void toggleFeatured(s, !feat)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition disabled:opacity-50 ${
                              feat
                                ? 'bg-amber-500 text-white hover:bg-amber-600'
                                : 'bg-slate-100 text-slate-700 hover:bg-amber-100 hover:text-amber-900 border border-slate-200'
                            }`}
                          >
                            {togglingId === s.id ? 'Updating...' : feat ? '★ Featured (Click to Remove)' : '☆ Mark Featured'}
                          </button>
                        </td>

                        {section === 'featured' && (
                          <>
                            <td className="px-3 py-2.5">
                              {feat ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min={1}
                                    max={9999}
                                    value={featuredCfg[String(s.id)]?.priority ?? 100}
                                    onChange={(e) => updateFeaturedCfg(String(s.id), { priority: Math.max(1, Number(e.target.value) || 1) })}
                                    className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono text-slate-900"
                                    title="Lower number = higher priority"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => updateFeaturedCfg(String(s.id), { priority: Math.max(1, (featuredCfg[String(s.id)]?.priority ?? 100) - 1) })}
                                    className="px-1.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold cursor-pointer"
                                    title="Move higher priority"
                                  >↑</button>
                                  <button
                                    type="button"
                                    onClick={() => updateFeaturedCfg(String(s.id), { priority: (featuredCfg[String(s.id)]?.priority ?? 100) + 1 })}
                                    className="px-1.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold cursor-pointer"
                                    title="Move lower priority"
                                  >↓</button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">Featured only</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              {feat ? (
                                <div className="space-y-1.5 min-w-[200px]">
                                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                                    <label className="inline-flex items-center gap-1 cursor-pointer font-medium text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={featuredCfg[String(s.id)]?.show_on_homepage ?? true}
                                        onChange={(e) => updateFeaturedCfg(String(s.id), { show_on_homepage: e.target.checked })}
                                      />
                                      Homepage Visible
                                    </label>
                                    <label className="inline-flex items-center gap-1 cursor-pointer font-medium text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={featuredCfg[String(s.id)]?.show_badge ?? true}
                                        onChange={(e) => updateFeaturedCfg(String(s.id), { show_badge: e.target.checked })}
                                      />
                                      Show Badge
                                    </label>
                                  </div>
                                  <input
                                    type="text"
                                    maxLength={40}
                                    value={featuredCfg[String(s.id)]?.badge_label ?? 'Featured'}
                                    onChange={(e) => updateFeaturedCfg(String(s.id), { badge_label: e.target.value })}
                                    placeholder="Badge label (e.g. Featured)"
                                    className="w-full rounded-lg border border-slate-300 px-2 py-1 text-[11px] text-slate-800"
                                  />
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">Mark Featured to manage visibility</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap gap-1">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${vMode === 'manual' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                  Views: {vMode.toUpperCase()} ({displayedViews.toLocaleString('en-IN')} / real {actualViews.toLocaleString('en-IN')})
                                </span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${rMode === 'manual' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                  Reviews: {rMode.toUpperCase()} ({displayedReviews.toLocaleString('en-IN')} / real {actualReviews.toLocaleString('en-IN')})
                                </span>
                              </div>
                            </td>
                          </>
                        )}

                        {section === 'counts' && (
                          <>
                            {/* Views cell */}
                            <td className="px-3 py-2.5 space-y-1.5 min-w-[230px]">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className={`px-1.5 py-0.5 rounded font-bold ${vMode === 'manual' ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                  Active: {vMode === 'manual' ? 'MANUAL' : 'DYNAMIC'} ({displayedViews.toLocaleString('en-IN')})
                                </span>
                                <span className="text-slate-500 font-mono">
                                  Actual: {actualViews.toLocaleString('en-IN')}
                                </span>
                              </div>
                              {feat ? (
                                <div className="flex items-center gap-1.5">
                                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(s, 'views_mode', 'dynamic')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.views_mode !== 'manual' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Dynamic
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(s, 'views_mode', 'manual')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.views_mode === 'manual' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Manual
                                    </button>
                                  </div>
                                  {ov.views_mode === 'manual' && (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      pattern="[0-9]*"
                                      value={ov.views}
                                      onFocus={(e) => e.currentTarget.select()}
                                      onChange={(e) => setField(s.id, 'views', e.target.value)}
                                      placeholder="Enter count"
                                      aria-label={`Manual views for ${s.name}`}
                                      className="w-28 px-2.5 py-1 rounded-lg border border-indigo-400 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                                    />
                                  )}
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">
                                  Locked to Dynamic (Featured schools only)
                                </div>
                              )}
                            </td>

                            {/* Reviews cell */}
                            <td className="px-3 py-2.5 space-y-1.5 min-w-[230px]">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className={`px-1.5 py-0.5 rounded font-bold ${rMode === 'manual' ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                  Active: {rMode === 'manual' ? 'MANUAL' : 'DYNAMIC'} ({displayedReviews.toLocaleString('en-IN')})
                                </span>
                                <span className="text-slate-500 font-mono">
                                  Actual: {actualReviews.toLocaleString('en-IN')}
                                </span>
                              </div>
                              {feat ? (
                                <div className="flex items-center gap-1.5">
                                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(s, 'reviews_mode', 'dynamic')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.reviews_mode !== 'manual' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Dynamic
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(s, 'reviews_mode', 'manual')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.reviews_mode === 'manual' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Manual
                                    </button>
                                  </div>
                                  {ov.reviews_mode === 'manual' && (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      pattern="[0-9]*"
                                      value={ov.reviews}
                                      onFocus={(e) => e.currentTarget.select()}
                                      onChange={(e) => setField(s.id, 'reviews', e.target.value)}
                                      placeholder="Enter count"
                                      aria-label={`Manual reviews for ${s.name}`}
                                      className="w-28 px-2.5 py-1 rounded-lg border border-indigo-400 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                                    />
                                  )}
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">
                                  Locked to Dynamic (Featured schools only)
                                </div>
                              )}
                            </td>

                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              {feat ? (
                                <button
                                  type="button"
                                  disabled={savingRowId === s.id}
                                  onClick={() => void saveSingleSchool(s)}
                                  className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                                >
                                  {savingRowId === s.id ? 'Saving...' : 'Save'}
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">Dynamic</span>
                              )}
                            </td>
                          </>
                        )}
                      </tr>
                    )
                  })}
                  {visibleRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No schools matched this filter. Switch to <b>All Database Schools</b> to browse all {stats.total} schools.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {filtered.length > PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-slate-500">
                Showing {showAllRows ? filtered.length : visibleRows.length} of {filtered.length} matching schools
              </span>
              <div className="flex items-center gap-2">
                {!showAllRows && (
                  <>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      Prev
                    </button>
                    <span className="font-semibold text-slate-700">
                      Page {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowAllRows((v) => !v)}
                  className="px-2.5 py-1 rounded-lg border border-indigo-200 text-indigo-700 font-semibold cursor-pointer"
                >
                  {showAllRows ? 'Paginate (50/page)' : `Show All (${filtered.length})`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: Separate Review Content Management */}
      {section === 'reviews' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Actual Review Records Manager (Decoupled from Display Counts)</h3>
              <p className="text-xs text-slate-500">
                View, add, edit, publish/hide, and delete genuine school reviews. Manual review count settings never touch these records.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadReviews()}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                ↻ Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingReviewId(null)
                  setRvForm({
                    schoolId: reviewSchoolId || (schools[0] ? String(schools[0].id) : ''),
                    author: '',
                    role: 'Parent',
                    rating: '5',
                    title: '',
                    text: '',
                    status: 'published',
                  })
                  setShowAddReview(true)
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                + Add Review
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={reviewSchoolId}
              onChange={(e) => setReviewSchoolId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white max-w-xs"
            >
              <option value="">All Schools ({schools.length})</option>
              {schools.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name} ({s.city})
                </option>
              ))}
            </select>
            <select
              value={reviewStatusFilter}
              onChange={(e) => setReviewStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="pending">Pending Moderation</option>
              <option value="hidden">Hidden</option>
            </select>
            <input
              value={reviewSearch}
              onChange={(e) => setReviewSearch(e.target.value)}
              placeholder="Search review author, title, content..."
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
            />
          </div>

          {showAddReview && (
            <form onSubmit={handleSaveReview} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-950">
                  {editingReviewId ? `Edit Review #${editingReviewId}` : 'Add New School Review'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddReview(false)
                    setEditingReviewId(null)
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {!editingReviewId && (
                  <select
                    required
                    value={rvForm.schoolId}
                    onChange={(e) => setRvForm((p) => ({ ...p, schoolId: e.target.value }))}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  >
                    <option value="">Select school...</option>
                    {schools.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.name} ({s.city})
                      </option>
                    ))}
                  </select>
                )}
                <input
                  required
                  value={rvForm.author}
                  onChange={(e) => setRvForm((p) => ({ ...p, author: e.target.value }))}
                  placeholder="Reviewer Name"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <select
                  value={rvForm.role}
                  onChange={(e) => setRvForm((p) => ({ ...p, role: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <option value="Parent">Parent</option>
                  <option value="Alumni">Alumni</option>
                  <option value="Current Student">Current Student</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step={0.5}
                  required
                  value={rvForm.rating}
                  onChange={(e) => setRvForm((p) => ({ ...p, rating: e.target.value }))}
                  placeholder="Rating (1-5)"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <input
                  value={rvForm.title}
                  onChange={(e) => setRvForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Headline (optional)"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <select
                  value={rvForm.status}
                  onChange={(e) => setRvForm((p) => ({ ...p, status: e.target.value as 'published' | 'pending' | 'hidden' }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <option value="published">Published</option>
                  <option value="pending">Pending</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={rvForm.text}
                onChange={(e) => setRvForm((p) => ({ ...p, text: e.target.value }))}
                placeholder="Review content..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <button
                type="submit"
                disabled={rvBusy}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {rvBusy ? 'Saving...' : editingReviewId ? 'Update Review' : 'Save Review'}
              </button>
            </form>
          )}

          {reviewsLoading ? (
            <div className="py-10 text-center text-xs text-slate-500">Loading review records...</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 text-left">
                  <tr>
                    <th className="px-3 py-2.5">School &amp; Reviewer</th>
                    <th className="px-3 py-2.5">Rating</th>
                    <th className="px-3 py-2.5">Review Content</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReviews.map((rv) => {
                    const sid = Number(rv.schoolId ?? rv.school_id ?? 0)
                    return (
                      <tr key={rv.id} className="hover:bg-slate-50/60 align-top">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{schoolNameById.get(sid) || `School #${sid}`}</div>
                          <div className="text-[11px] text-slate-500">
                            {rv.author} · {rv.role || 'Parent'}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-bold text-amber-600 whitespace-nowrap">★ {rv.rating}</td>
                        <td className="px-3 py-2.5 max-w-md">
                          {rv.title && <div className="font-semibold text-slate-800">{rv.title}</div>}
                          <div className="text-slate-600 line-clamp-2">{rv.text || '—'}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              rv.status === 'published'
                                ? 'bg-emerald-100 text-emerald-800'
                                : rv.status === 'pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {rv.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                          {rv.status !== 'published' ? (
                            <button
                              type="button"
                              onClick={() => void handleQuickReviewStatus(rv, 'published')}
                              className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold cursor-pointer"
                            >
                              Publish
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleQuickReviewStatus(rv, 'hidden')}
                              className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold cursor-pointer"
                            >
                              Hide
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(rv.id)
                              setRvForm({
                                schoolId: String(sid),
                                author: rv.author || '',
                                role: rv.role || 'Parent',
                                rating: String(rv.rating || 5),
                                title: rv.title || '',
                                text: rv.text || '',
                                status: rv.status,
                              })
                              setShowAddReview(true)
                            }}
                            className="px-2 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteReview(rv)}
                            className="px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {filteredReviews.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No review records found for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
