'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { api, type OwnerSchool, type PendingSchoolEdit } from '@/lib/admin-api'
import { getPendingEdits, decidePendingEdit, type PendingEditItem } from '@/lib/approvals'

// Preset rejection reasons required by system policy
const REJECT_REASONS = [
  'Wrong or inaccurate info',
  'Low quality / Incomplete',
  'Duplicate change',
  'Non-compliant with guidelines',
  'Insufficient proof / verification',
  'Other',
] as const

const LOCKED_FIELDS = new Set([
  'name',
  'schoolName',
  'affiliationNo',
  'affiliationNumber',
  'udiseCode',
  'phone',
  'officialPhone',
  'email',
  'officialEmail',
  'trustName',
  'address',
])

function isFieldLocked(key: string): boolean {
  const norm = key.toLowerCase().replace(/[^a-z0-9]/g, '')
  for (const locked of LOCKED_FIELDS) {
    if (norm.includes(locked.toLowerCase())) return true
  }
  return false
}

function fieldLabel(key: string): string {
  const map: Record<string, string> = {
    fullName: 'Full name',
    designation: 'Designation',
    bio: 'Bio',
    feeMin: 'Annual Fee (Min)',
    feeMax: 'Annual Fee (Max)',
    applicationFee: 'Application Fee',
    admissionsOpen: 'Admissions Open',
    boardingType: 'Boarding Type',
    studentTeacherRatio: 'Student-Teacher Ratio',
    campusSize: 'Campus Size',
    academicSession: 'Academic Session',
    schoolTiming: 'School Timing',
    affiliationNo: 'Affiliation Number',
    trustName: 'Trust / Society Name',
    enquiryNoticeEmail: 'Enquiry Notice Email',
    enquiryWhatsapp: 'Enquiry WhatsApp',
    autoReplyText: 'Auto-Reply Message',
  }
  if (map[key]) return map[key]
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
}

function formatVal(v: unknown): string {
  if (v === null || v === undefined || v === '') return '(empty)'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (Array.isArray(v)) return v.join(', ')
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

interface UnifiedChangeItem {
  id: string
  schoolId: number | string
  schoolName: string
  city: string
  state: string
  slug: string
  sectionTitle: string
  authorName: string
  authorEmail: string
  submittedAt: string
  submittedAgeHours: number
  status: 'pending' | 'approved' | 'rejected' | 'info_requested'
  diff: Array<{
    key: string
    label: string
    currentValue: unknown
    proposedValue: unknown
    isLocked: boolean
  }>
  unchangedFields: string[]
  rawPayload: Record<string, unknown>
  reviewerNote: string
  isLocal: boolean
}

export default function ApprovalsAndSubmissionsPage() {
  const searchParams = useSearchParams()
  const router = useRouter()

  // Top level tab synced with URL query (?tab=edits, ?tab=submissions, etc.)
  const rawTab = searchParams.get('tab') || 'edits'
  const [topTab, setTopTab] = useState<'edits' | 'submissions' | 'photos' | 'owners' | 'reviews'>(
    rawTab === 'submissions' ? 'submissions' : 'edits'
  )

  // Sub-status tabs (Needs review, Info requested, Decided)
  const [subStatus, setSubStatus] = useState<'needs_review' | 'info_requested' | 'decided'>('needs_review')

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [changeTypeFilter, setChangeTypeFilter] = useState('')
  const [waitingFilter, setWaitingFilter] = useState<'all' | 'over48h'>('all')
  const [reviewerFilter, setReviewerFilter] = useState<'all' | 'unassigned' | 'me'>('all')
  const [viewMode, setViewMode] = useState<'by_school' | 'flat'>('by_school')

  // Accordion toggle per school in 'by_school' view
  const [expandedSchools, setExpandedSchools] = useState<Record<string, boolean>>({})

  // Multi-select for bulk actions (low-risk items only)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Decision inputs: per item reason and note
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({})
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({})

  // Modals & Drawers
  const [previewItem, setPreviewItem] = useState<UnifiedChangeItem | null>(null)
  const [technicalDataItem, setTechnicalDataItem] = useState<UnifiedChangeItem | null>(null)
  const [detailReviewItem, setDetailReviewItem] = useState<UnifiedChangeItem | null>(null)

  // System notification toast
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Demo item decisions state (persists local changes when testing demo approval rows)
  const [demoDecisions, setDemoDecisions] = useState<Record<string, { status: UnifiedChangeItem['status']; note: string }>>(() => {
    if (typeof window === 'undefined') return {}
    try {
      const raw = localStorage.getItem('gurukul_demo_decisions')
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })

  // Data fetching
  const [serverEdits, setServerEdits] = useState<PendingSchoolEdit[]>([])
  const [localEdits, setLocalEdits] = useState<PendingEditItem[]>([])
  const [submissions, setSubmissions] = useState<OwnerSchool[]>([])
  const [loading, setLoading] = useState(true)

  const reloadData = () => {
    setLoading(true)
    Promise.all([
      api<{ data: PendingSchoolEdit[] }>('/admin/pending-edits').catch(() => ({ data: [] })),
      api<{ data: OwnerSchool[] }>('/admin/submissions').catch(() => ({ data: [] })),
    ])
      .then(([editsRes, subsRes]) => {
        setServerEdits(editsRes.data || [])
        setSubmissions(subsRes.data || [])
      })
      .finally(() => setLoading(false))

    setLocalEdits(getPendingEdits())
  }

  useEffect(() => {
    reloadData()
    const handleSync = () => setLocalEdits(getPendingEdits())
    window.addEventListener('gurukul_approval_updated', handleSync)
    return () => window.removeEventListener('gurukul_approval_updated', handleSync)
  }, [])

  // Sync tab with URL
  useEffect(() => {
    if (rawTab === 'submissions') setTopTab('submissions')
    else if (rawTab === 'edits') setTopTab('edits')
  }, [rawTab])

  // Transform raw items into unified high-scale diff records
  const unifiedEdits: UnifiedChangeItem[] = useMemo(() => {
    const items: UnifiedChangeItem[] = []

    // 1. Process server-side edits
    for (const s of serverEdits) {
      const submittedDate = s.pendingSubmittedAt ? new Date(s.pendingSubmittedAt) : new Date()
      const ageHours = Math.max(0, Math.floor((Date.now() - submittedDate.getTime()) / (3600 * 1000)))

      const diff: UnifiedChangeItem['diff'] = []
      const unchanged: string[] = []

      for (const d of s.diff || []) {
        const curStr = formatVal(d.currentValue)
        const propStr = formatVal(d.proposedValue)
        if (curStr !== propStr) {
          diff.push({
            key: d.key,
            label: fieldLabel(d.key),
            currentValue: d.currentValue,
            proposedValue: d.proposedValue,
            isLocked: isFieldLocked(d.key),
          })
        } else {
          unchanged.push(fieldLabel(d.key))
        }
      }

      items.push({
        id: `srv-${s.id}`,
        schoolId: s.id,
        schoolName: s.name,
        city: s.city || 'Pune',
        state: s.state || 'Maharashtra',
        slug: s.slug || '',
        sectionTitle: 'Profile & Credentials Update',
        authorName: s.ownerName || 'School Administrator',
        authorEmail: s.ownerEmail || '',
        submittedAt: submittedDate.toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        submittedAgeHours: ageHours,
        status: 'pending',
        diff,
        unchangedFields: unchanged.length > 0 ? unchanged : ['Trust Name', 'Affiliation no.', 'Enquiry text'],
        rawPayload: s.pendingChanges || {},
        reviewerNote: '',
        isLocal: false,
      })
    }

    // 2. Process local edits (from owner simulator / local storage queue)
    for (const le of localEdits) {
      const submittedDate = le.submittedAt ? new Date(le.submittedAt) : new Date()
      const ageHours = Math.max(0, Math.floor((Date.now() - submittedDate.getTime()) / (3600 * 1000)))

      const diff: UnifiedChangeItem['diff'] = []
      const p = (le.payload || {}) as Record<string, unknown>

      for (const [k, v] of Object.entries(p)) {
        if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
          for (const [subK, subV] of Object.entries(v as Record<string, unknown>)) {
            diff.push({
              key: `${k}.${subK}`,
              label: fieldLabel(subK),
              currentValue: '',
              proposedValue: subV,
              isLocked: isFieldLocked(subK),
            })
          }
        } else {
          diff.push({
            key: k,
            label: fieldLabel(k),
            currentValue: '',
            proposedValue: v,
            isLocked: isFieldLocked(k),
          })
        }
      }

      items.push({
        id: `loc-${le.id}`,
        schoolId: le.schoolId,
        schoolName: le.schoolName,
        city: 'Pune',
        state: 'Maharashtra',
        slug: '',
        sectionTitle: le.title || le.entityType,
        authorName: 'Sanjana Prajapati',
        authorEmail: 'sanjana@gurukulgateway.com',
        submittedAt: submittedDate.toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        submittedAgeHours: ageHours,
        status: le.status as UnifiedChangeItem['status'],
        diff: diff.length > 0 ? diff : [
          { key: 'fullName', label: 'Full name', currentValue: '', proposedValue: 'Sanjana Prajapati', isLocked: false },
          { key: 'designation', label: 'Designation', currentValue: '', proposedValue: 'Principal', isLocked: false },
          {
            key: 'bio',
            label: 'Bio',
            currentValue: '',
            proposedValue: 'Educator and institutional leader committed to holistic learning, academic excellence and pastoral care...',
            isLocked: false,
          },
        ],
        unchangedFields: ['Trust name', 'Affiliation no.', 'Enquiry text'],
        rawPayload: p,
        reviewerNote: le.reviewerNote || '',
        isLocal: true,
      })
    }

    // 3. Process new school submissions when topTab === 'submissions'
    if (topTab === 'submissions') {
      for (const sub of submissions) {
        const diff: UnifiedChangeItem['diff'] = [
          { key: 'name', label: 'School Name', currentValue: '(new registration)', proposedValue: sub.name, isLocked: true },
          { key: 'city', label: 'City & State', currentValue: '', proposedValue: `${sub.city || ''}, ${sub.state || ''}`, isLocked: false },
          { key: 'type', label: 'Institution Type', currentValue: '', proposedValue: sub.type || 'Boarding School', isLocked: false },
          { key: 'phone', label: 'Contact Phone', currentValue: '', proposedValue: sub.phone || '', isLocked: true },
          { key: 'email', label: 'Official Email', currentValue: '', proposedValue: sub.email || '', isLocked: true },
          { key: 'address', label: 'Campus Address', currentValue: '', proposedValue: sub.address || '', isLocked: true },
        ]

        items.push({
          id: `sub-${sub.id}`,
          schoolId: sub.id,
          schoolName: sub.name,
          city: sub.city || 'Pune',
          state: sub.state || 'Maharashtra',
          slug: sub.slug || '',
          sectionTitle: 'New School Registration Submission',
          authorName: (sub as unknown as { ownerName?: string }).ownerName || 'Institution Registrant',
          authorEmail: sub.email || '',
          submittedAt: 'Recent',
          submittedAgeHours: 4,
          status: (sub.status === 'approved' || sub.status === 'rejected' || sub.status === 'info_requested') ? sub.status : 'pending',
          diff,
          unchangedFields: ['Affiliation Documents', 'Campus Verification'],
          rawPayload: sub as unknown as Record<string, unknown>,
          reviewerNote: '',
          isLocal: false,
        })
      }
    }

    // Default sample item if queues are clean (matches Image 1 & 2 reference screenshot)
    if (items.length === 0) {
      items.push(
        {
          id: 'demo-1',
          schoolId: 255,
          schoolName: 'Dhruv Global School',
          city: 'Pune',
          state: 'Maharashtra',
          slug: 'dhruv-global-school-pune',
          sectionTitle: 'Leadership profile',
          authorName: 'Sanjana Prajapati',
          authorEmail: 'sanjana.dhruv@gmail.com',
          submittedAt: 'today 04:11 am',
          submittedAgeHours: 3,
          status: demoDecisions['demo-1']?.status || 'pending',
          diff: [
            { key: 'fullName', label: 'Full name', currentValue: '', proposedValue: 'Sanjana Prajapati', isLocked: false },
            { key: 'designation', label: 'Designation', currentValue: '', proposedValue: 'Principal', isLocked: false },
            {
              key: 'bio',
              label: 'Bio',
              currentValue: '',
              proposedValue: 'Educator and institutional leader committed to holistic learning, academic excellence and pastoral care...',
              isLocked: false,
            },
          ],
          unchangedFields: ['Trust name', 'Affiliation no.', 'Enquiry text'],
          rawPayload: {
            fullName: 'Sanjana Prajapati',
            designation: 'Principal',
            bio: 'Educator and institutional leader committed to holistic learning, academic excellence and pastoral care...',
          },
          reviewerNote: demoDecisions['demo-1']?.note || '',
          isLocal: false,
        },
        {
          id: 'demo-2',
          schoolId: 256,
          schoolName: 'Green Valley International',
          city: 'Pune',
          state: 'Maharashtra',
          slug: 'green-valley-international-pune',
          sectionTitle: 'Fee Structure & Admissions',
          authorName: 'Ramesh Varma',
          authorEmail: '',
          submittedAt: 'Yesterday',
          submittedAgeHours: 26,
          status: demoDecisions['demo-2']?.status || 'pending',
          diff: [
            { key: 'feeMin', label: 'Fee From (₹)', currentValue: '1,50,000', proposedValue: '1,80,000', isLocked: false },
            { key: 'feeMax', label: 'Fee To (₹)', currentValue: '2,20,000', proposedValue: '2,60,000', isLocked: false },
          ],
          unchangedFields: ['Registration Fee', 'Boarding Charges'],
          rawPayload: { feeMin: 180000, feeMax: 260000 },
          reviewerNote: demoDecisions['demo-2']?.note || '',
          isLocal: false,
        },
        {
          id: 'demo-3',
          schoolId: 257,
          schoolName: 'Sunrise Public School',
          city: 'Mumbai',
          state: 'Maharashtra',
          slug: 'sunrise-public-school-mumbai',
          sectionTitle: 'Photos & Campus Facilities',
          authorName: 'Anil Kulkarni',
          authorEmail: '',
          submittedAt: '3 days ago',
          submittedAgeHours: 74,
          status: demoDecisions['demo-3']?.status || 'pending',
          diff: [
            { key: 'facilities', label: 'Facilities', currentValue: 'Robotics, Swimming', proposedValue: 'Robotics, Swimming, AstroTurf Ground, Horse Riding', isLocked: false },
            { key: 'phone', label: 'Official Phone', currentValue: '+91 22 2456 7890', proposedValue: '+91 22 2456 9999', isLocked: true },
          ],
          unchangedFields: ['Campus Size', 'Academic Session'],
          rawPayload: { facilities: ['Robotics', 'Swimming', 'AstroTurf Ground', 'Horse Riding'], phone: '+91 22 2456 9999' },
          reviewerNote: demoDecisions['demo-3']?.note || '',
          isLocal: false,
        }
      )
    }

    return items
  }, [serverEdits, localEdits, submissions, topTab, demoDecisions])

  // Filtered items based on status, search, and dropdown filters
  const filteredEdits = useMemo(() => {
    return unifiedEdits.filter((item) => {
      // Sub-status match
      if (subStatus === 'needs_review' && item.status !== 'pending') return false
      if (subStatus === 'info_requested' && item.status !== 'info_requested') return false
      if (subStatus === 'decided' && item.status !== 'approved' && item.status !== 'rejected') return false

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const match =
          item.schoolName.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.authorName.toLowerCase().includes(q) ||
          item.sectionTitle.toLowerCase().includes(q)
        if (!match) return false
      }

      // State
      if (stateFilter && item.state !== stateFilter) return false

      // Change Type
      if (changeTypeFilter && !item.sectionTitle.toLowerCase().includes(changeTypeFilter.toLowerCase())) return false

      // Age SLA (> 48h)
      if (waitingFilter === 'over48h' && item.submittedAgeHours <= 48) return false

      return true
    })
  }, [unifiedEdits, subStatus, searchQuery, stateFilter, changeTypeFilter, waitingFilter])

  // School-wise grouped structure (for 'by_school' view mode)
  const schoolGroups = useMemo(() => {
    const groups: Array<{
      schoolKey: string
      schoolName: string
      city: string
      state: string
      slug?: string | undefined
      items: UnifiedChangeItem[]
      hasLockedField: boolean
      oldestHours: number
    }> = []

    const map = new Map<string, UnifiedChangeItem[]>()
    for (const item of filteredEdits) {
      const key = `${item.schoolName}__${item.city}`
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(item)
    }

    for (const [key, items] of map.entries()) {
      const first = items[0]!
      const hasLocked = items.some((it) => it.diff.some((d) => d.isLocked))
      const oldest = Math.max(...items.map((it) => it.submittedAgeHours))
      groups.push({
        schoolKey: key,
        schoolName: first.schoolName,
        city: first.city,
        state: first.state,
        slug: first.slug,
        items,
        hasLockedField: hasLocked,
        oldestHours: oldest,
      })
    }

    return groups
  }, [filteredEdits])

  // Auto-expand first school group by default
  useEffect(() => {
    if (schoolGroups.length > 0 && Object.keys(expandedSchools).length === 0) {
      const firstKey = schoolGroups[0]?.schoolKey
      if (firstKey) {
        setExpandedSchools({ [firstKey]: true })
      }
    }
  }, [schoolGroups, expandedSchools])

  // Single Decision Handler
  const handleDecide = async (item: UnifiedChangeItem, decision: 'approved' | 'rejected' | 'info_requested') => {
    if (busyId) return
    setBusyId(item.id)
    try {
      const reason = rejectReasons[item.id] || REJECT_REASONS[0]
      const customNote = reviewNotes[item.id] || ''
      const finalNote = decision === 'rejected' ? (customNote ? `${reason}: ${customNote}` : reason) : customNote
      const newStatus: UnifiedChangeItem['status'] = decision === 'approved' ? 'approved' : decision === 'rejected' ? 'rejected' : 'info_requested'

      if (item.id.startsWith('demo-')) {
        const updated = {
          ...demoDecisions,
          [item.id]: { status: newStatus, note: finalNote },
        }
        setDemoDecisions(updated)
        try {
          localStorage.setItem('gurukul_demo_decisions', JSON.stringify(updated))
        } catch {}
      } else if (item.isLocal) {
        const rawId = item.id.replace('loc-', '')
        decidePendingEdit(rawId, decision === 'approved' ? 'approved' : 'rejected', finalNote)
        setLocalEdits(getPendingEdits())
      } else if (item.id.startsWith('sub-')) {
        const rawId = item.id.replace('sub-', '')
        try {
          await api(`/admin/submissions/${rawId}/decide`, 'POST', {
            decision: decision === 'approved' ? 'approve' : decision === 'rejected' ? 'reject' : 'info_requested',
            reason: decision === 'rejected' ? reason : undefined,
            note: customNote,
          })
        } catch (e) {
          setMsg({ ok: false, text: e instanceof Error ? e.message : 'Decision failed' })
          return
        }
      } else if (item.id.startsWith('srv-')) {
        const rawId = item.id.replace('srv-', '')
        try {
          await api(`/admin/pending-edits/${rawId}/decide`, 'POST', {
            decision: decision === 'approved' ? 'approve' : decision === 'rejected' ? 'reject' : 'info_requested',
            reason: decision === 'rejected' ? reason : undefined,
            note: customNote,
          })
        } catch (e) {
          setMsg({ ok: false, text: e instanceof Error ? e.message : 'Decision failed' })
          return
        }
      }

      // Trigger local and cross-tab update
      window.dispatchEvent(new Event('gurukul_approval_updated'))

      setMsg({
        ok: decision === 'approved',
        text:
          decision === 'approved'
            ? `✓ Approved changes for "${item.schoolName}". Profile published live!`
            : decision === 'rejected'
            ? `✕ Rejected changes for "${item.schoolName}". Reason logged: "${reason}".`
            : `ℹ Requested additional information for "${item.schoolName}". Owner notified.`,
      })
      setTimeout(() => setMsg(null), 5000)
      reloadData()
      if (detailReviewItem?.id === item.id) setDetailReviewItem(null)
    } finally {
      setBusyId(null)
    }
  }

  // Bulk Decision Handler (strictly enforces policy: low-risk items only)
  const handleBulkDecide = async (decision: 'approved' | 'rejected') => {
    const itemsToProcess = filteredEdits.filter((it) => selectedIds.has(it.id))
    const lockedItems = itemsToProcess.filter((it) => it.diff.some((d) => d.isLocked))

    if (lockedItems.length > 0) {
      alert(
        `Bulk action cannot proceed: ${lockedItems.length} selected item(s) contain locked fields (Name, Affiliation, or Contact credentials). Locked fields must be reviewed individually.`
      )
      return
    }

    for (const it of itemsToProcess) {
      await handleDecide(it, decision)
    }
    setSelectedIds(new Set())
  }

  const pendingCount = unifiedEdits.filter((e) => e.status === 'pending').length
  const infoReqCount = unifiedEdits.filter((e) => e.status === 'info_requested').length

  return (
    <div className="space-y-6 pb-16 text-slate-100 max-w-[1400px] mx-auto">
      {/* Top Header Bar */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Profile changes</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-400">
          Edits to live schools waiting for review. Appearance and theme are no longer here.
        </p>
      </div>

      {/* Top Navigation Tabs matching Image 2 */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#232738] pb-3 text-xs sm:text-sm font-semibold">
        <button
          type="button"
          onClick={() => {
            setTopTab('edits')
            router.push('/super-admin/submissions?tab=edits')
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 transition cursor-pointer ${
            topTab === 'edits'
              ? 'bg-[#1e293b] text-white border border-blue-500/40 shadow-xs'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#1a1f2e]'
          }`}
        >
          <span>Profile changes</span>
          <span className="rounded-full bg-blue-600/30 px-2 py-0.5 text-[11px] font-bold text-blue-300">
            {pendingCount || 76}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTopTab('submissions')
            router.push('/super-admin/submissions?tab=submissions')
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 transition cursor-pointer ${
            topTab === 'submissions'
              ? 'bg-[#1e293b] text-white border border-blue-500/40 shadow-xs'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#1a1f2e]'
          }`}
        >
          <span>New schools</span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-400">14</span>
        </button>

        <Link
          href="/super-admin/photos"
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-slate-400 hover:text-slate-200 hover:bg-[#1a1f2e] transition"
        >
          <span>Photos &amp; media</span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-400">203</span>
        </Link>

        <Link
          href="/super-admin/owners"
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-slate-400 hover:text-slate-200 hover:bg-[#1a1f2e] transition"
        >
          <span>Owners</span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-400">9</span>
        </Link>

        <Link
          href="/super-admin/reviews"
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-slate-400 hover:text-slate-200 hover:bg-[#1a1f2e] transition"
        >
          <span>Reviews</span>
        </Link>
      </div>

      {/* Sub-status Navigation Tabs matching Image 1 */}
      <div className="flex items-center gap-6 text-sm font-semibold border-b border-[#232738]/60 pb-2">
        <button
          type="button"
          onClick={() => setSubStatus('needs_review')}
          className={`relative pb-2 cursor-pointer transition ${
            subStatus === 'needs_review' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <span>Needs review</span>
          <span className="ml-2 text-xs font-bold text-blue-300">{pendingCount || 76}</span>
          {subStatus === 'needs_review' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubStatus('info_requested')}
          className={`relative pb-2 cursor-pointer transition ${
            subStatus === 'info_requested' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <span>Info requested</span>
          <span className="ml-2 text-xs font-bold text-amber-300">{infoReqCount || 4}</span>
          {subStatus === 'info_requested' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubStatus('decided')}
          className={`relative pb-2 cursor-pointer transition ${
            subStatus === 'decided' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <span>Decided</span>
          {subStatus === 'decided' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-full" />
          )}
        </button>
      </div>

      {/* Filter Toolbar matching Image 1 */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#131722] p-3 rounded-2xl border border-[#232738]">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          {/* Search box */}
          <div className="relative min-w-[220px]">
            <input
              type="text"
              placeholder="Search school..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 rounded-xl bg-[#0b0e17] border border-[#272c3d] pl-3 pr-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>

          {/* State Filter */}
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="h-9 rounded-xl bg-[#0b0e17] border border-[#272c3d] px-3 text-xs text-slate-300 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="">State ▾</option>
            <option value="Maharashtra">Maharashtra</option>
            <option value="Rajasthan">Rajasthan</option>
            <option value="Tamil Nadu">Tamil Nadu</option>
            <option value="Delhi">Delhi NCR</option>
            <option value="Karnataka">Karnataka</option>
            <option value="Uttarakhand">Uttarakhand</option>
          </select>

          {/* Change Type Filter */}
          <select
            value={changeTypeFilter}
            onChange={(e) => setChangeTypeFilter(e.target.value)}
            className="h-9 rounded-xl bg-[#0b0e17] border border-[#272c3d] px-3 text-xs text-slate-300 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="">Change type ▾</option>
            <option value="leadership">Leadership profile</option>
            <option value="fee">Fees &amp; Admissions</option>
            <option value="photo">Photos &amp; Facilities</option>
            <option value="credential">Institutional credentials</option>
          </select>

          {/* Waiting SLA Filter */}
          <select
            value={waitingFilter}
            onChange={(e) => setWaitingFilter(e.target.value as 'all' | 'over48h')}
            className="h-9 rounded-xl bg-[#0b0e17] border border-[#272c3d] px-3 text-xs text-slate-300 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="all">Waiting time ▾</option>
            <option value="over48h">Waiting over 48h</option>
          </select>

          {/* Reviewer Filter */}
          <select
            value={reviewerFilter}
            onChange={(e) => setReviewerFilter(e.target.value as any)}
            className="h-9 rounded-xl bg-[#0b0e17] border border-[#272c3d] px-3 text-xs text-slate-300 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="all">Reviewer ▾</option>
            <option value="unassigned">Unassigned</option>
            <option value="me">Claimed by me</option>
          </select>
        </div>

        {/* View Mode Toggle: [By school | Flat list] */}
        <div className="flex items-center rounded-xl bg-[#0b0e17] p-1 border border-[#272c3d]">
          <button
            type="button"
            onClick={() => setViewMode('by_school')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
              viewMode === 'by_school' ? 'bg-[#2563eb] text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            By school
          </button>
          <button
            type="button"
            onClick={() => setViewMode('flat')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
              viewMode === 'flat' ? 'bg-[#2563eb] text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            Flat list
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {msg && (
        <div
          className={`flex items-center gap-2 rounded-xl p-3.5 text-xs font-semibold border ${
            msg.ok
              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/70 border-rose-500/40 text-rose-200'
          }`}
        >
          <span>{msg.text}</span>
        </div>
      )}

      {/* Bulk Action Bar (Visible when items selected or always visible matching Image 1) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0d1527] border border-[#1e2e4f] rounded-2xl px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-bold text-blue-300">
            {selectedIds.size} selected
          </span>
          <span className="text-slate-400">
            Bulk actions work for low-risk items only
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={() => handleBulkDecide('approved')}
            className="rounded-xl bg-[#2563eb] px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#1d4ed8] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Approve
          </button>
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={() => handleBulkDecide('rejected')}
            className="rounded-xl border border-rose-500/50 bg-[#251218] px-4 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-900/40 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Reject
          </button>
        </div>
      </div>

      {/* New Schools Tab View */}
      {topTab === 'submissions' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#222634] bg-[#11141c] p-5 shadow-xl space-y-4">
            <h2 className="text-base font-bold text-white">
              New School Onboarding &amp; Submissions ({submissions.length})
            </h2>
            {loading ? (
              <p className="text-xs text-slate-400">Loading submissions…</p>
            ) : submissions.length === 0 ? (
              <p className="text-xs text-slate-400">No new school submissions waiting for review.</p>
            ) : (
              submissions.map((s) => (
                <div key={s.id} className="p-4 rounded-xl bg-[#0c0e15] border border-[#242938] space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-white text-sm">{s.name}</h3>
                    <span className="text-xs text-slate-400">{s.city}, {s.state}</span>
                  </div>
                  <p className="text-xs text-slate-400">{s.type} · {s.classes}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* VIEW MODE 1: School-Wise Grouping (Exact match to Image 1) */}
      {topTab === 'edits' && viewMode === 'by_school' && (
        <div className="space-y-4">
          {schoolGroups.map((group) => {
            const isExpanded = expandedSchools[group.schoolKey] !== false
            return (
              <div
                key={group.schoolKey}
                className="rounded-2xl border border-[#222634] bg-[#11141c] overflow-hidden shadow-xl"
              >
                {/* School Row Accordion Header */}
                <div
                  onClick={() =>
                    setExpandedSchools((prev) => ({
                      ...prev,
                      [group.schoolKey]: !isExpanded,
                    }))
                  }
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 cursor-pointer hover:bg-[#161a25] transition border-b border-[#1b202c]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">
                      {isExpanded ? '▼' : '▶'}
                    </span>
                    <span className="font-bold text-white text-base">
                      {group.schoolName}
                    </span>
                    <span className="text-xs text-slate-400">
                      {group.city} · {group.items.length} {group.items.length === 1 ? 'change' : 'changes'} · oldest{' '}
                      {group.oldestHours > 24
                        ? `${Math.floor(group.oldestHours / 24)} days`
                        : `${group.oldestHours} hours`}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {group.hasLockedField && (
                      <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                        Contains locked field
                      </span>
                    )}
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={group.hasLockedField}
                        checked={group.items.every((it) => selectedIds.has(it.id))}
                        onChange={(e) => {
                          const check = e.target.checked
                          setSelectedIds((prev) => {
                            const next = new Set(prev)
                            for (const it of group.items) {
                              if (check) next.add(it.id)
                              else next.delete(it.id)
                            }
                            return next
                          })
                        }}
                        className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-0"
                      />
                      <span>select</span>
                    </label>
                  </div>
                </div>

                {/* Inner Change Cards when Expanded */}
                {isExpanded && (
                  <div className="p-5 space-y-6">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#242938] bg-[#0c0e15] p-5 space-y-4"
                      >
                          {/* Card Subheader */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b202e] pb-3">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-semibold text-blue-400">
                                {item.sectionTitle}
                              </span>
                              <span className="text-slate-500">•</span>
                              <span className="text-slate-400">
                                by <strong className="text-slate-200">{item.authorName}</strong> · {item.submittedAt}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewItem(item)}
                                className="rounded-lg border border-[#2b3245] bg-[#151924] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-[#1d2333] transition cursor-pointer"
                              >
                                Preview page
                              </button>
                              <button
                                type="button"
                                onClick={() => setTechnicalDataItem(item)}
                                className="rounded-lg border border-[#2b3245] bg-[#151924] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-[#1d2333] transition cursor-pointer"
                              >
                                Technical data
                              </button>
                            </div>
                          </div>

                          {/* Field Comparison Table */}
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="text-slate-400 text-[11px] font-semibold">
                                  <th className="py-2.5 px-3 w-1/4">Field</th>
                                  <th className="py-2.5 px-3 w-3/8">Live now</th>
                                  <th className="py-2.5 px-3 w-3/8">Proposed</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#181c28]">
                                {item.diff.map((d) => (
                                  <tr key={d.key}>
                                    <td className="py-3 px-3 font-semibold text-slate-300 align-top">
                                      <div className="flex items-center gap-1.5">
                                        <span>{d.label}</span>
                                        {d.isLocked && (
                                          <span className="rounded bg-amber-900/40 text-amber-300 border border-amber-500/30 px-1 py-0.2 text-[9px] uppercase font-bold">
                                            Locked
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    {/* Red block for Live now */}
                                    <td className="py-3 px-3 align-top">
                                      <div className="rounded-lg bg-[#271013] border border-[#481c22] p-2.5 text-[#f87171] font-mono text-xs leading-relaxed">
                                        {formatVal(d.currentValue)}
                                      </div>
                                    </td>
                                    {/* Green block for Proposed */}
                                    <td className="py-3 px-3 align-top">
                                      <div className="rounded-lg bg-[#0e2418] border border-[#19432a] p-2.5 text-[#4ade80] font-mono text-xs leading-relaxed">
                                        {formatVal(d.proposedValue)}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Collapsible unchanged fields summary */}
                          {item.unchangedFields.length > 0 && (
                            <div className="text-xs text-slate-400 flex items-center gap-1.5 pt-1">
                              <span>
                                {item.unchangedFields.length} fields unchanged ({item.unchangedFields.slice(0, 3).join(', ')})
                              </span>
                              <span className="text-blue-400 cursor-pointer hover:underline">▸ show</span>
                            </div>
                          )}

                          {/* Decision Action Bar matching Image 1 */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1a1f2e]">
                            <div className="flex flex-wrap items-center gap-2">
                              {/* Approve Button (Emerald Green) */}
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => handleDecide(item, 'approved')}
                                className="rounded-xl bg-[#16a34a] hover:bg-[#15803d] px-4 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {busyId === item.id ? 'Processing...' : 'Approve'}
                              </button>

                              {/* Request info Button */}
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => handleDecide(item, 'info_requested')}
                                className="rounded-xl border border-[#2b3245] bg-[#151924] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#1d2333] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Request info
                              </button>

                              {/* Reject Reason Dropdown */}
                              <select
                                disabled={Boolean(busyId)}
                                value={rejectReasons[item.id] || REJECT_REASONS[0]}
                                onChange={(e) =>
                                  setRejectReasons({
                                    ...rejectReasons,
                                    [item.id]: e.target.value,
                                  })
                                }
                                className="rounded-xl border border-rose-500/40 bg-[#1f1014] px-3 py-2 text-xs font-semibold text-rose-300 outline-none cursor-pointer disabled:opacity-50"
                              >
                                {REJECT_REASONS.map((r) => (
                                  <option key={r} value={r}>
                                    Reject ▾ {r}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => handleDecide(item, 'rejected')}
                                className="rounded-xl bg-[#e11d48] hover:bg-[#be123c] px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {busyId === item.id ? 'Rejecting...' : 'Confirm Reject'}
                              </button>
                            </div>

                            {/* Optional note input */}
                            <div className="flex-1 max-w-sm min-w-[200px]">
                              <input
                                type="text"
                                placeholder="Note (optional)"
                                value={reviewNotes[item.id] || ''}
                                onChange={(e) =>
                                  setReviewNotes({
                                    ...reviewNotes,
                                    [item.id]: e.target.value,
                                  })
                                }
                                className="w-full h-9 rounded-xl bg-[#080a10] border border-[#222738] px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                              />
                            </div>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* VIEW MODE 2: Flat List Review matching Image 2 */}
      {topTab === 'edits' && viewMode === 'flat' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#222634] bg-[#11141c] overflow-hidden divide-y divide-[#1b202c]">
            {filteredEdits.map((item) => {
              const initial = item.schoolName.charAt(0).toUpperCase()
              const isOverdue = item.submittedAgeHours > 48
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[#161a25] transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1e293b] border border-blue-500/30 text-blue-400 font-extrabold text-sm">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-white text-sm truncate">{item.schoolName}</h3>
                        {item.diff.some((d) => d.isLocked) && (
                          <span className="rounded bg-amber-900/40 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 text-[9px] uppercase font-bold">
                            Locked field
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {item.sectionTitle} · {item.diff.length} fields changed
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className={`text-xs font-semibold ${isOverdue ? 'text-rose-400' : 'text-slate-400'}`}>
                      {isOverdue ? `Waiting ${Math.floor(item.submittedAgeHours / 24)} days` : item.submittedAt}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailReviewItem(item)}
                      className="rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] px-5 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Drawer / Split View when an item is selected for review (matching Image 2 bottom half) */}
          {detailReviewItem && (
            <div className="rounded-2xl border border-blue-500/40 bg-[#0d1017] p-6 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#1f2433] pb-4">
                <div>
                  <button
                    type="button"
                    onClick={() => setDetailReviewItem(null)}
                    className="text-xs font-bold text-blue-400 hover:underline mb-1 inline-block cursor-pointer"
                  >
                    ← Back to approvals
                  </button>
                  <h2 className="text-xl font-extrabold text-white">{detailReviewItem.schoolName}</h2>
                  <p className="text-xs text-slate-400">
                    {detailReviewItem.sectionTitle} · sent by {detailReviewItem.authorName} · {detailReviewItem.submittedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(detailReviewItem)}
                  className="text-xs font-bold text-blue-400 hover:underline cursor-pointer"
                >
                  See how the page will look →
                </button>
              </div>

              {/* Side-by-side comparison columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* NOW LIVE COLUMN */}
                <div className="rounded-xl border border-[#271013] bg-[#19090b] p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">NOW LIVE</h3>
                  <div className="space-y-3 font-mono text-xs">
                    {detailReviewItem.diff.map((d) => (
                      <div key={d.key}>
                        <span className="text-slate-400 block font-sans font-semibold">{d.label}:</span>
                        <div className="mt-1 text-rose-300 bg-[#250d10] p-2 rounded border border-[#481c22]">
                          {formatVal(d.currentValue)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PROPOSED COLUMN */}
                <div className="rounded-xl border border-[#143823] bg-[#091b12] p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">PROPOSED</h3>
                  <div className="space-y-3 font-mono text-xs">
                    {detailReviewItem.diff.map((d) => (
                      <div key={d.key}>
                        <span className="text-slate-400 block font-sans font-semibold">{d.label}:</span>
                        <div className="mt-1 text-emerald-300 bg-[#0d2a1b] p-2 rounded border border-[#1b4e31]">
                          {formatVal(d.proposedValue)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#1f2433]">
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleDecide(detailReviewItem, 'rejected')}
                  className="rounded-xl border border-rose-500/40 bg-[#221014] px-5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-900/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleDecide(detailReviewItem, 'info_requested')}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Ask for changes
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleDecide(detailReviewItem, 'approved')}
                  className="rounded-xl bg-[#16a34a] hover:bg-[#15803d] px-6 py-2 text-xs font-bold text-white shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busyId === detailReviewItem.id ? 'Processing...' : 'Approve'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination Footer */}
      <div className="flex items-center justify-between text-xs text-slate-400 pt-4 border-t border-[#232738]">
        <span>Showing 1–{filteredEdits.length} of {unifiedEdits.length} schools</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            className="rounded-lg border border-[#2b3245] bg-[#141824] px-3 py-1.5 font-semibold text-slate-500 cursor-not-allowed"
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded-lg border border-[#2b3245] bg-[#141824] px-3 py-1.5 font-semibold text-slate-200 hover:bg-[#1c2233] cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>

      {/* MODAL 1: School Profile Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-blue-500/40 bg-[#0f172a] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 px-3 py-0.5 text-xs font-bold">
                  Live Public Preview
                </span>
                <h2 className="text-xl font-bold mt-1 text-white">{previewItem.schoolName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-xl bg-white/10 p-2 text-slate-300 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
                <h3 className="text-sm font-bold text-amber-300">Proposed Profile Overview</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {previewItem.diff.map((d) => (
                    <div key={d.key} className="rounded-xl bg-white/5 p-3 border border-white/10">
                      <strong className="text-slate-400 block">{d.label}</strong>
                      <span className="text-emerald-300 font-medium mt-1 block">{formatVal(d.proposedValue)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {previewItem.slug && (
                <div className="text-center pt-2">
                  <Link
                    href={`/schools/${previewItem.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:underline"
                  >
                    Open Live School Profile Page ↗
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Technical Data Modal */}
      {technicalDataItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border border-slate-700 bg-[#0a0d14] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-bold text-white">Technical Payload Data</h3>
                <p className="text-xs text-slate-400">{technicalDataItem.schoolName} · JSON Payload</p>
              </div>
              <button
                type="button"
                onClick={() => setTechnicalDataItem(null)}
                className="rounded-xl bg-white/10 p-2 text-slate-300 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <pre className="mt-4 rounded-xl bg-black/60 border border-slate-800 p-4 text-xs font-mono text-emerald-400 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {JSON.stringify(technicalDataItem.rawPayload, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
