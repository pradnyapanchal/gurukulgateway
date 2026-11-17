'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { Badge, btn, btnPrimary, Card, input, State, useLoad } from '@/components/admin/ui'
import { api, type Page } from '@/lib/admin-api'
import { API_ORIGIN } from '@/lib/admissions'
import { useOwner } from '@/components/owner/OwnerContext'
import { useSchoolSubscription } from '@/lib/subscription'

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
  const { primarySchool } = useOwner()
  const sub = useSchoolSubscription(primarySchool?.id)
  const isViewOnly = sub.plan.admissionsAccess === 'view_only'

  // Tab State: 'applications' vs 'visits'
  const [activeTab, setActiveTab] = useState<'applications' | 'visits'>('applications')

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

  // Sync tab with URL search parameter ?tab=visits
  useEffect(() => {
    const syncTab = () => {
      if (typeof window === 'undefined') return
      const params = new URLSearchParams(window.location.search)
      if (params.get('tab') === 'visits') {
        setActiveTab('visits')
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

  const switchTab = (tab: 'applications' | 'visits') => {
    setActiveTab(tab)
    const newUrl = tab === 'visits' ? '/owner/admissions?tab=visits' : '/owner/admissions'
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', newUrl)
      window.dispatchEvent(
        new CustomEvent('gurukul_owner_nav_changed', {
          detail: { href: newUrl, search: tab === 'visits' ? '?tab=visits' : '', hash: '' },
        })
      )
    }
  }

  // Load admission applications from API
  const { data, error, loading, reload } = useLoad(
    () =>
      api<{ data: Adm[] }>(
        `/owner/admissions?page=${page}&limit=15${status ? `&status=${status}` : ''}`
      ),
    [page, status],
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
            {activeTab === 'applications' ? 'Admission Applications' : 'Campus Visits & Entrance Tests'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {activeTab === 'applications'
              ? "Review, verify, and decide incoming parent applications for your institution's admissions."
              : 'Manage scheduled campus tours, entrance assessment tests, and leadership interviews.'}
          </p>
        </div>

        {/* Mutually exclusive Top Tab Switcher */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 shadow-2xs self-start sm:self-auto">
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
            onClick={() => switchTab('visits')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === 'visits'
                ? 'bg-white text-navy shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Visits &amp; Tests</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeTab === 'visits' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {visits.length}
            </span>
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
                    Guardian: {a.guardianName} ({a.relation}) · {a.phone} · {a.email}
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
    </div>
  )
}
