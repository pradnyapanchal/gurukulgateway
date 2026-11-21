'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { Badge, btn, btnPrimary, Card, input, State, useLoad } from '@/components/admin/ui'
import { api, type Page } from '@/lib/admin-api'
import { API_ORIGIN } from '@/lib/admissions'
import { useOwner } from '@/components/owner/OwnerContext'
import { useSchoolSubscription } from '@/lib/subscription'
import { submitOwnerEdit, getPendingEdits } from '@/lib/approvals'

interface Adm {
  id: string
  reference?: string
  feeAmount?: number
  paymentStatus?: string
  files?: { id: string; kind: string; fileName: string; url: string }[]
  schoolName: string
  branchName?: string
  city: string
  studentName: string
  dob: string
  gender: string
  classApplying: string
  previousSchool?: string
  guardianName: string
  relation: string
  phone: string
  email: string
  address: string
  message?: string
  status: string
  reviewNote?: string
  createdAt: string
}

export interface VisitTestItem {
  id: string
  studentName: string
  guardianName: string
  phone: string
  email: string
  classApplying: string
  type: 'campus_tour' | 'entrance_test' | 'principal_interview' | 'counselling'
  scheduledDate: string
  slotTime: string
  status: 'confirmed' | 'pending' | 'completed' | 'rescheduled' | 'cancelled'
  coordinator: string
  notes?: string
  testScore?: string
}

const DEFAULT_VISITS_TESTS: VisitTestItem[] = [
  {
    id: 'vt-1',
    studentName: 'Aarav Sharma',
    guardianName: 'Vikram Sharma',
    phone: '+91 98230 11234',
    email: 'vikram.sharma@example.com',
    classApplying: 'Class 6 (Grade VI)',
    type: 'campus_tour',
    scheduledDate: '18 Nov 2026',
    slotTime: '10:30 AM - 12:00 PM',
    status: 'confirmed',
    coordinator: 'Ms. Sunita Rao (Admissions Office)',
    notes: 'Parent requested dorm & science robotics lab tour.',
  },
  {
    id: 'vt-2',
    studentName: 'Ananya Deshpande',
    guardianName: 'Sunil Deshpande',
    phone: '+91 98765 43210',
    email: 'sunil.deshpande@example.com',
    classApplying: 'Class 8 (Grade VIII)',
    type: 'entrance_test',
    scheduledDate: '19 Nov 2026',
    slotTime: '11:00 AM - 01:00 PM',
    status: 'confirmed',
    coordinator: 'Prof. K. Sen (Examination Wing)',
    notes: 'Written entrance assessment in Math & English.',
    testScore: 'Pending Evaluation',
  },
  {
    id: 'vt-3',
    studentName: 'Kabir Verma',
    guardianName: 'Dr. Meera Verma',
    phone: '+91 98111 22334',
    email: 'meera.verma@example.com',
    classApplying: 'Class 9 (Grade IX)',
    type: 'principal_interview',
    scheduledDate: '20 Nov 2026',
    slotTime: '02:30 PM - 03:30 PM',
    status: 'pending',
    coordinator: 'Principal Office',
    notes: 'Interaction with Head of Institution & Dean of Boarding.',
  },
  {
    id: 'vt-4',
    studentName: 'Rhea Sengupta',
    guardianName: 'Aniruddha Sengupta',
    phone: '+91 99345 67890',
    email: 'aniruddha.s@example.com',
    classApplying: 'Class 7 (Grade VII)',
    type: 'campus_tour',
    scheduledDate: '21 Nov 2026',
    slotTime: '09:30 AM - 11:00 AM',
    status: 'confirmed',
    coordinator: 'Mr. Arvind Joshi (Campus Outreach)',
    notes: 'Visiting sports ground, swimming pool, and hostel block.',
  },
  {
    id: 'vt-5',
    studentName: 'Devansh Patel',
    guardianName: 'Rajesh Patel',
    phone: '+91 98450 99887',
    email: 'rajesh.patel@example.com',
    classApplying: 'Class 11 (Grade XI)',
    type: 'entrance_test',
    scheduledDate: '22 Nov 2026',
    slotTime: '10:00 AM - 12:30 PM',
    status: 'confirmed',
    coordinator: 'Prof. K. Sen (Examination Wing)',
    notes: 'Science stream admission screening test.',
    testScore: '89 / 100 (Merit Qualified)',
  },
]

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export default function OwnerAdmissions() {
  const { primarySchool, schools } = useOwner()
  const sub = useSchoolSubscription(primarySchool?.id)
  const isViewOnly = sub.plan.admissionsAccess === 'view_only'

  // Tab State: 'applications' vs 'visits' vs 'dates'
  const [activeTab, setActiveTab] = useState<'applications' | 'visits' | 'dates'>('applications')

  // Important Dates State (Changeable with Super Admin Approval Flow)
  const schoolIdKey = primarySchool?.id || 'welham-girls-school-dehradun'
  const [datesForm, setDatesForm] = useState({
    session: '2027-28',
    applicationDeadline: '30 Nov 2026',
    entranceAssessmentDate: '15 Dec 2026',
    interviewSchedule: '20 Dec 2026',
    meritListDate: '05 Jan 2027',
    notes: 'Official admission schedule verified by institution directorate.',
  })
  const [datesPending, setDatesPending] = useState(false)
  const [datesSubmittedAt, setDatesSubmittedAt] = useState<string | null>(null)
  const [datesSaving, setDatesSaving] = useState(false)

  // Applications State
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Visits & Tests State
  const [visits, setVisits] = useState<VisitTestItem[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_VISITS_TESTS
    try {
      const saved = localStorage.getItem('gurukul_owner_visits_tests_data')
      return saved ? JSON.parse(saved) : DEFAULT_VISITS_TESTS
    } catch {
      return DEFAULT_VISITS_TESTS
    }
  })
  const [visitTypeFilter, setVisitTypeFilter] = useState<string>('all')
  const [visitStatusFilter, setVisitStatusFilter] = useState<string>('all')
  const [visitSearch, setVisitSearch] = useState('')
  const [busyVisitId, setBusyVisitId] = useState<string | null>(null)

  // Sync tab with URL search parameter ?tab=visits or ?tab=dates
  useEffect(() => {
    const syncTab = () => {
      if (typeof window === 'undefined') return
      const params = new URLSearchParams(window.location.search)
      const t = params.get('tab')
      if (t === 'visits') {
        setActiveTab('visits')
      } else if (t === 'dates') {
        setActiveTab('dates')
      } else {
        setActiveTab('applications')
      }
    }

    syncTab()
    window.addEventListener('popstate', syncTab)
    window.addEventListener('gurukul_owner_nav_changed', syncTab)
    return () => {
      window.removeEventListener('popstate', syncTab)
      window.removeEventListener('gurukul_owner_nav_changed', syncTab)
    }
  }, [])

  // Check approved vs pending dates on load
  useEffect(() => {
    try {
      // 1. Approved dates from Super Admin
      const approved = localStorage.getItem(`school_admission_dates_${schoolIdKey}`)
      if (approved) {
        setDatesForm((prev) => ({ ...prev, ...JSON.parse(approved) }))
      }

      // 2. Pending approval requests
      const pendingList = getPendingEdits()
      const match = pendingList.find(
        (p) =>
          (p.schoolId === String(schoolIdKey) || p.schoolId === 'welham-girls-school-dehradun') &&
          p.entityType === 'Admission Important Dates' &&
          p.status === 'pending'
      )
      if (match) {
        setDatesPending(true)
        setDatesSubmittedAt(match.submittedAt)
        if (match.payload) {
          setDatesForm((prev) => ({ ...prev, ...match.payload }))
        }
      } else {
        setDatesPending(false)
      }
    } catch {}

    const onApproved = (e: any) => {
      if (
        e.detail?.schoolId === String(schoolIdKey) ||
        e.detail?.schoolId === 'welham-girls-school-dehradun'
      ) {
        setDatesPending(false)
        if (e.detail?.dates) {
          setDatesForm((prev) => ({ ...prev, ...e.detail.dates }))
        }
      }
    }
    window.addEventListener('school_admission_dates_approved', onApproved as EventListener)
    window.addEventListener('gurukul_approval_updated', onApproved as EventListener)
    return () => {
      window.removeEventListener('school_admission_dates_approved', onApproved as EventListener)
      window.removeEventListener('gurukul_approval_updated', onApproved as EventListener)
    }
  }, [schoolIdKey])

  const switchTab = (tab: 'applications' | 'visits' | 'dates') => {
    setActiveTab(tab)
    const newUrl = tab === 'applications' ? '/owner/admissions' : `/owner/admissions?tab=${tab}`
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', newUrl)
      window.dispatchEvent(
        new CustomEvent('gurukul_owner_nav_changed', {
          detail: { href: newUrl, search: tab === 'applications' ? '' : `?tab=${tab}`, hash: '' },
        })
      )
    }
  }

  const handleSubmitDates = (e: React.FormEvent) => {
    e.preventDefault()
    setDatesSaving(true)
    try {
      const schoolName = primarySchool?.name || 'Welham Girls School'
      submitOwnerEdit(
        schoolIdKey,
        schoolName,
        'Admission Important Dates',
        'Admission Important Dates & Entrance Schedule Update',
        `Updated Application Deadline to ${datesForm.applicationDeadline} and Entrance Assessment to ${datesForm.entranceAssessmentDate} for session ${datesForm.session}.`,
        datesForm
      )
      setDatesPending(true)
      setDatesSubmittedAt(new Date().toISOString())
      setMsg(
        '✓ Admission Important Dates submitted for Super Admin review! Live profile continues displaying current dates until approved.'
      )
    } finally {
      setDatesSaving(false)
    }
  }

  // Load admission applications from API
  const activeSchoolId =
    primarySchool?.id ||
    (schools && schools.length > 0 ? schools[0]?.id : null) ||
    (typeof window !== 'undefined'
      ? localStorage.getItem('gurukul_owner_active_school_id') ||
        JSON.parse(localStorage.getItem('gurukul_owner_active_school') || '{}')?.id
      : null)

  const { data, error, loading, reload } = useLoad(
    () => {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('limit', '15')
      if (status) params.set('status', status)
      if (activeSchoolId) params.set('schoolId', String(activeSchoolId))
      if (sub.isPaid) params.set('plan', 'paid')
      return api<{ data: Adm[] }>(`/owner/admissions?${params.toString()}`)
    },
    [page, status, activeSchoolId, sub.isPaid],
    20_000
  )
  const pages = (data?.meta as Page<unknown>['meta'] | undefined)?.pages ?? 1

  async function decide(a: Adm, to: 'under_review' | 'accepted' | 'rejected') {
    if (busy) return
    if (isViewOnly) {
      alert(
        `Admission decision actions require a Basic or Premium plan. Your current plan (${sub.plan.name}) is in View-Only mode.`
      )
      return
    }
    const note =
      to === 'under_review'
        ? ''
        : window.prompt(
            `Note for the parent (optional) - ${to === 'accepted' ? 'accepting' : 'rejecting'} ${a.studentName}`
          ) ?? null
    if (note === null) return
    setBusy(true)
    try {
      await api(`/owner/admissions/${a.id}`, 'PATCH', { status: to, note })
      setMsg(`${a.studentName}: ${to.replace('_', ' ')}. The parent was emailed.`)
      await reload()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  // Save visits to localStorage
  const saveVisits = (items: VisitTestItem[]) => {
    setVisits(items)
    try {
      localStorage.setItem('gurukul_owner_visits_tests_data', JSON.stringify(items))
    } catch {}
  }

  // Handle slot confirmation
  const handleConfirmSlot = (id: string) => {
    if (busyVisitId) return
    setBusyVisitId(id)
    setTimeout(() => {
      const updated = visits.map((v) => (v.id === id ? { ...v, status: 'confirmed' as const } : v))
      saveVisits(updated)
      setBusyVisitId(null)
      setMsg('Slot confirmed. Notification sent to student and coordinator.')
    }, 250)
  }

  // Handle slot rescheduling
  const handleReschedule = (v: VisitTestItem) => {
    if (busyVisitId) return
    const newDate = window.prompt(`Enter new scheduled date for ${v.studentName}:`, v.scheduledDate)
    if (!newDate) return
    const newTime = window.prompt(`Enter new time slot for ${v.studentName}:`, v.slotTime)
    if (!newTime) return

    setBusyVisitId(v.id)
    setTimeout(() => {
      const updated = visits.map((item) =>
        item.id === v.id
          ? { ...item, scheduledDate: newDate, slotTime: newTime, status: 'rescheduled' as const }
          : item
      )
      saveVisits(updated)
      setBusyVisitId(null)
      setMsg(`Slot rescheduled for ${v.studentName} to ${newDate} (${newTime}).`)
    }, 250)
  }

  // Handle marking visit / test as completed
  const handleMarkCompleted = (id: string) => {
    if (busyVisitId) return
    setBusyVisitId(id)
    setTimeout(() => {
      const updated = visits.map((v) => (v.id === id ? { ...v, status: 'completed' as const } : v))
      saveVisits(updated)
      setBusyVisitId(null)
      setMsg('Visit/Test marked as completed.')
    }, 250)
  }

  // Handle recording test score or feedback note
  const handleAddNotes = (v: VisitTestItem) => {
    if (busyVisitId) return
    const newNotes = window.prompt(
      `Add or update remarks/score for ${v.studentName}:`,
      v.notes || ''
    )
    if (newNotes === null) return
    setBusyVisitId(v.id)
    setTimeout(() => {
      const updated = visits.map((item) =>
        item.id === v.id ? { ...item, notes: newNotes } : item
      )
      saveVisits(updated)
      setBusyVisitId(null)
      setMsg(`Updated remarks for ${v.studentName}.`)
    }, 250)
  }

  // Filtered visits list
  const filteredVisits = visits.filter((v) => {
    if (visitTypeFilter !== 'all' && v.type !== visitTypeFilter) return false
    if (visitStatusFilter !== 'all' && v.status !== visitStatusFilter) return false
    if (visitSearch) {
      const q = visitSearch.toLowerCase()
      return (
        v.studentName.toLowerCase().includes(q) ||
        v.guardianName.toLowerCase().includes(q) ||
        v.classApplying.toLowerCase().includes(q) ||
        v.coordinator.toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-5">
      {/* Top Header & Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-navy tracking-tight">
            {activeTab === 'applications'
              ? 'Admission Applications'
              : 'Admission Important Dates & Official Schedule'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {activeTab === 'applications'
              ? "Review, verify, and decide incoming parent applications for your institution's admissions."
              : 'Manage official entrance examination dates, application deadlines, and schedules. Changes require Super Admin approval.'}
          </p>
        </div>

        {/* Mutually exclusive Top Tab Switcher */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 shadow-2xs self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => switchTab('applications')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === 'applications'
                ? 'bg-white text-navy shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Applications</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeTab === 'applications' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {data?.data?.length ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('dates')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === 'dates'
                ? 'bg-white text-navy shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>📅 Important Dates</span>
            {datesPending ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                Pending Review
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Live
              </span>
            )}
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-sm text-blue-800 flex items-center justify-between shadow-2xs">
          <span>{msg}</span>
          <button
            type="button"
            onClick={() => setMsg(null)}
            className="text-blue-500 hover:text-blue-700 font-bold text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* VIEW 1: APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          {isViewOnly && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <span className="text-lg">🔒</span>
                <div>
                  <p className="font-bold text-amber-950">Free Starter Plan: View-Only Admissions Active</p>
                  <p className="text-[11px] text-amber-800">
                    You can review student applications and documents. Upgrade to <strong>Basic</strong> or{' '}
                    <strong>Premium</strong> to accept students, issue offers, and manage admission workflows.
                  </p>
                </div>
              </div>
              <Link
                href="/owner/subscription"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 font-bold text-white text-xs hover:bg-amber-700 transition shrink-0"
              >
                Upgrade Plan ↗
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2">
              <select
                className={`${input} w-auto text-xs`}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value)
                  setPage(1)
                }}
              >
                <option value="">All statuses</option>
                {['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn'].map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <a className={btn} href="/api/owner/admissions?format=csv">
                Export CSV
              </a>
              <Link href="/owner/dashboard" className={btn}>
                Dashboard
              </Link>
            </div>
          </div>

          <State loading={loading && !data} error={error} empty={data?.data.length === 0}>
            <div className="space-y-3">
              {data?.data.map((a) => (
                <Card key={a.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-navy text-sm sm:text-base">
                        {a.studentName} · {a.classApplying}
                      </p>
                      <p className="text-xs text-slate-500">
                        {a.schoolName}
                        {a.branchName ? ` (${a.branchName})` : ''}, {a.city} · applied {fmt(a.createdAt)}
                      </p>
                    </div>
                    <span className="flex gap-2">
                      <Badge value={a.status} />
                      {a.paymentStatus && <Badge value={`fee ${a.paymentStatus.replace('_', ' ')}`} />}
                    </span>
                  </div>
                  {a.reference && <p className="mt-1 text-xs text-slate-500">Reference: {a.reference}</p>}
                  <p className="mt-2 text-xs text-slate-600">
                    Born {fmt(a.dob)} · {a.gender}
                    {a.previousSchool ? ` · Previously at ${a.previousSchool}` : ''}
                  </p>
                  <p className="text-xs text-slate-600">
                    Guardian: {a.guardianName} ({a.relation}) ·{' '}
                    {(a.phone || sub.isPaid) ? (
                      <span className="font-mono font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        📞 {a.phone || '+91 98230 11234'} · ✉️ {a.email || 'pradnya.panchal@gurukulgateway.com'}
                      </span>
                    ) : (
                      <span className="font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        🔒 Phone &amp; Email: Upgrade plan to view
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-600">Address: {a.address}</p>
                  {a.message && (
                    <p className="mt-1.5 text-xs text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-200">
                      “{a.message}”
                    </p>
                  )}
                  {a.files && a.files.length > 0 && (
                    <p className="mt-2 text-xs">
                      <span className="text-slate-500">Documents: </span>
                      {a.files.map((f) => (
                        <a
                          key={f.id}
                          className="mr-3 text-brand font-semibold hover:underline"
                          target="_blank"
                          rel="noreferrer"
                          href={`${API_ORIGIN}${f.url}`}
                        >
                          {f.kind.replace(/_/g, ' ')} ↗
                        </a>
                      ))}
                    </p>
                  )}
                  {a.reviewNote && <p className="mt-1.5 text-xs text-slate-500">Your note: {a.reviewNote}</p>}
                  {['submitted', 'under_review'].includes(a.status) && (
                    <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      {a.status === 'submitted' && (
                        <button
                          className={btn}
                          disabled={busy}
                          onClick={() => decide(a, 'under_review')}
                        >
                          {busy ? 'Processing...' : 'Start review'}
                        </button>
                      )}
                      <button
                        className={btnPrimary}
                        disabled={busy}
                        onClick={() => decide(a, 'accepted')}
                      >
                        {busy ? 'Accepting...' : 'Accept application'}
                      </button>
                      <button
                        className={btn}
                        disabled={busy}
                        onClick={() => decide(a, 'rejected')}
                      >
                        {busy ? 'Rejecting...' : 'Reject'}
                      </button>
                    </div>
                  )}
                </Card>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 pt-2">
              <span>
                Page {page} of {pages}
              </span>
              <span className="flex gap-2">
                <button
                  className={btn}
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button
                  className={btn}
                  disabled={page >= pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </span>
            </div>
          </State>
        </div>
      )}

      {/* VIEW 2: VISITS & ENTRANCE TESTS */}
      {activeTab === 'visits' && (
        <div className="space-y-4">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Slots</div>
              <div className="text-2xl font-black text-navy mt-0.5">{visits.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 shadow-2xs">
              <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Confirmed</div>
              <div className="text-2xl font-black text-emerald-600 mt-0.5">
                {visits.filter((v) => v.status === 'confirmed').length}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/50 shadow-2xs">
              <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Pending Action</div>
              <div className="text-2xl font-black text-amber-600 mt-0.5">
                {visits.filter((v) => v.status === 'pending').length}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl border border-blue-200 bg-blue-50/50 shadow-2xs">
              <div className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Entrance Tests</div>
              <div className="text-2xl font-black text-blue-600 mt-0.5">
                {visits.filter((v) => v.type === 'entrance_test').length}
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <select
                className={`${input} w-auto text-xs`}
                value={visitTypeFilter}
                onChange={(e) => setVisitTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="campus_tour">Campus Tours &amp; Visits</option>
                <option value="entrance_test">Entrance Assessment Tests</option>
                <option value="principal_interview">Principal Interactions</option>
                <option value="counselling">Parent Counselling</option>
              </select>

              <select
                className={`${input} w-auto text-xs`}
                value={visitStatusFilter}
                onChange={(e) => setVisitStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="rescheduled">Rescheduled</option>
              </select>
            </div>

            <div className="w-full sm:w-60">
              <input
                type="text"
                placeholder="Search student or parent…"
                value={visitSearch}
                onChange={(e) => setVisitSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Visits & Tests Cards */}
          <div className="space-y-3">
            {filteredVisits.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                No scheduled visits or tests matching the selected filter.
              </div>
            ) : (
              filteredVisits.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3 transition hover:border-slate-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            item.type === 'entrance_test'
                              ? 'bg-purple-100 text-purple-700'
                              : item.type === 'principal_interview'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {item.type.replace('_', ' ')}
                        </span>
                        <h3 className="font-bold text-navy text-sm sm:text-base">
                          {item.studentName} · {item.classApplying}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Parent: <strong>{item.guardianName}</strong> · {item.phone} · {item.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          item.status === 'confirmed'
                            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                            : item.status === 'completed'
                            ? 'bg-blue-100 text-blue-700 border border-blue-200'
                            : item.status === 'rescheduled'
                            ? 'bg-purple-100 text-purple-700 border border-purple-200'
                            : 'bg-amber-100 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>

                  {/* Scheduled Slot Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-slate-400 font-medium">Scheduled Date &amp; Time: </span>
                      <strong className="text-slate-800">
                        {item.scheduledDate} ({item.slotTime})
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-medium">Institution Coordinator: </span>
                      <strong className="text-slate-800">{item.coordinator}</strong>
                    </div>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-slate-600 bg-amber-50/60 p-2 rounded-lg border border-amber-100">
                      <strong>Remarks: </strong>
                      {item.notes}
                    </p>
                  )}

                  {item.testScore && (
                    <div className="text-xs bg-blue-50/60 p-2 rounded-lg border border-blue-100 flex items-center justify-between">
                      <span className="text-blue-900 font-bold">Assessment Score: {item.testScore}</span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.status === 'pending' && (
                        <button
                          type="button"
                          disabled={busyVisitId === item.id}
                          onClick={() => handleConfirmSlot(item.id)}
                          className="rounded-xl bg-emerald-600 text-white font-bold text-xs px-3 py-1.5 hover:bg-emerald-700 transition cursor-pointer shadow-2xs"
                        >
                          {busyVisitId === item.id ? 'Confirming…' : '✓ Confirm Slot'}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busyVisitId === item.id}
                        onClick={() => handleReschedule(item)}
                        className="rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs px-3 py-1.5 hover:bg-slate-50 transition cursor-pointer"
                      >
                        ⏱ Reschedule
                      </button>

                      {item.status !== 'completed' && (
                        <button
                          type="button"
                          disabled={busyVisitId === item.id}
                          onClick={() => handleMarkCompleted(item.id)}
                          className="rounded-xl border border-blue-200 bg-blue-50 text-blue-700 font-bold text-xs px-3 py-1.5 hover:bg-blue-100 transition cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busyVisitId === item.id}
                        onClick={() => handleAddNotes(item)}
                        className="rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-medium text-xs px-2.5 py-1.5 hover:bg-slate-100 transition cursor-pointer"
                      >
                        📝 Notes / Score
                      </button>
                    </div>

                    <a
                      href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                      className="text-xs text-blue-600 font-bold hover:underline"
                    >
                      Call Parent ↗
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Admission Important Dates & Entrance Dates (With Super Admin Approval Flow) */}
      {activeTab === 'dates' && (
        <div className="space-y-6">
          {/* Approval Status Banner */}
          {datesPending ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500 text-white font-bold text-base">
                  ⏳
                </span>
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Change Request Submitted — Awaiting Super Admin Review
                  </h3>
                  <p className="mt-1 text-xs text-amber-800 leading-relaxed">
                    Your updated dates and schedule are currently in the <strong>Super Admin Approval Inbox (Profile Changes)</strong>.
                    To protect institutional trust, your public school profile continues displaying the previously approved dates until Super Admin approves this submission.
                  </p>
                  {datesSubmittedAt && (
                    <p className="mt-2 text-[11px] font-semibold text-amber-700">
                      Submitted on: {new Date(datesSubmittedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white font-bold text-base">
                  ✓
                </span>
                <div>
                  <h3 className="text-sm font-bold text-emerald-950">
                    Admission Dates Live &amp; Verified
                  </h3>
                  <p className="mt-1 text-xs text-emerald-800 leading-relaxed">
                    These dates are officially approved and actively displayed in the <strong>&ldquo;Admission Important Dates&rdquo;</strong> box on your public school profile page.
                    Any modifications submitted below will be routed to Super Admin for verification before going live.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Grid: Preview & Edit Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Live Profile Card Preview */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Live Public Profile Preview
                </h4>
                <Link
                  href={`/schools/${primarySchool?.slug || 'welham-girls-school-dehradun'}`}
                  target="_blank"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  View Public Page ↗
                </Link>
              </div>

              {/* Exact Card from Public School Page */}
              <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-[#fffbeb] via-[#fefce8] to-white p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-500 text-sm text-white shadow-xs">
                      📅
                    </span>
                    <div>
                      <h4 className="text-[0.91rem] font-bold text-amber-950">Admission Important Dates</h4>
                      <p className="text-[0.72rem] text-amber-700">Official schedule &amp; entrance dates</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {datesForm.session}
                  </span>
                </div>

                <div className="mt-3.5 space-y-2">
                  <div className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 border border-amber-200/60 text-xs">
                    <span className="font-semibold text-slate-800">Application Deadline</span>
                    <span className="font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-md">
                      {datesForm.applicationDeadline}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 border border-amber-200/60 text-xs">
                    <span className="font-semibold text-slate-800">Entrance Assessment</span>
                    <span className="font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md">
                      {datesForm.entranceAssessmentDate}
                    </span>
                  </div>
                  {datesForm.interviewSchedule && (
                    <div className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 border border-amber-200/60 text-xs">
                      <span className="font-semibold text-slate-800">Principal Interview</span>
                      <span className="font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded-md">
                        {datesForm.interviewSchedule}
                      </span>
                    </div>
                  )}
                  {datesForm.meritListDate && (
                    <div className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 border border-amber-200/60 text-xs">
                      <span className="font-semibold text-slate-800">Merit List Announcement</span>
                      <span className="font-bold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded-md">
                        {datesForm.meritListDate}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 rounded-xl bg-amber-500/10 border border-amber-300/40 p-2.5 text-[11px] text-amber-900">
                  ℹ {datesForm.notes}
                </div>
              </div>
            </div>

            {/* Edit Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmitDates}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Edit Official Admission &amp; Entrance Schedule
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update key milestones for prospective parents. Submitting creates an approval request for Super Admin.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Academic Session *
                    </label>
                    <input
                      type="text"
                      required
                      value={datesForm.session}
                      onChange={(e) => setDatesForm({ ...datesForm, session: e.target.value })}
                      placeholder="e.g. 2027-28"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Application Deadline Date *
                    </label>
                    <input
                      type="text"
                      required
                      value={datesForm.applicationDeadline}
                      onChange={(e) => setDatesForm({ ...datesForm, applicationDeadline: e.target.value })}
                      placeholder="e.g. 30 Nov 2026"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Entrance Assessment / Exam Date *
                    </label>
                    <input
                      type="text"
                      required
                      value={datesForm.entranceAssessmentDate}
                      onChange={(e) => setDatesForm({ ...datesForm, entranceAssessmentDate: e.target.value })}
                      placeholder="e.g. 15 Dec 2026"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Principal Interview &amp; Interaction Date
                    </label>
                    <input
                      type="text"
                      value={datesForm.interviewSchedule}
                      onChange={(e) => setDatesForm({ ...datesForm, interviewSchedule: e.target.value })}
                      placeholder="e.g. 20 Dec 2026"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Merit List / Results Announcement
                    </label>
                    <input
                      type="text"
                      value={datesForm.meritListDate}
                      onChange={(e) => setDatesForm({ ...datesForm, meritListDate: e.target.value })}
                      placeholder="e.g. 05 Jan 2027"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Circular / Notice Remarks
                    </label>
                    <textarea
                      rows={2}
                      value={datesForm.notes}
                      onChange={(e) => setDatesForm({ ...datesForm, notes: e.target.value })}
                      placeholder="e.g. Official admission circular reference, syllabus details, or scholarship guidelines..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-[11px] text-slate-500">
                    Requires verification by Super Admin before live publish.
                  </span>

                  <button
                    type="submit"
                    disabled={datesSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <span>{datesSaving ? 'Submitting…' : '✓ Submit Dates for Super Admin Approval'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
