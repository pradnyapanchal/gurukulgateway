'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { api, type OwnerSchool, type PendingSchoolEdit } from '@/lib/admin-api'
import {
  getPendingEdits,
  decidePendingEdit,
  type PendingEditItem,
  getChangeHistory,
  restoreSchoolVersion,
  type ChangeHistoryRecord,
} from '@/lib/approvals'
import { triggerGlobalToast } from '@/components/common/GlobalToast'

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
    session: 'Academic Session',
    applicationDeadline: 'Application Deadline',
    entranceAssessmentDate: 'Entrance Assessment Date',
    interviewSchedule: 'Interview Schedule',
    meritListDate: 'Merit List Announcement',
    photosCount: 'Campus Photos Count',
    videosCount: 'Campus Videos Count',
    classFees: 'Class-by-Class Fee Breakdown Table',
  }
  if (map[key]) return map[key]
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
}

function formatVal(v: unknown): string {
  if (v === null || v === undefined || v === '') return '(empty)'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (Array.isArray(v)) {
    if (v.length > 0 && typeof v[0] === 'object' && v[0] !== null && ('className' in v[0] || 'cls' in v[0])) {
      return v
        .map(
          (r: any) =>
            `${r.className || r.cls}: ₹${Number(r.annualFee || 0).toLocaleString('en-IN')}/yr (One-Time: ₹${Number(r.oneTimeFee || 0).toLocaleString('en-IN')}, Apply: ${r.applyBy || 'N/A'}, ${r.open ? 'Open' : 'Closed'})`
        )
        .join('\n')
    }
    return v.join(', ')
  }
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

// Known live institution directory baseline data for accurate Before vs After comparisons
const KNOWN_LIVE_SCHOOLS: Record<string, Record<string, any>> = {
  welham: {
    name: "Welham Girls' School",
    city: 'Dehradun',
    state: 'Uttarakhand',
    classes: 'Class 6 - 12',
    boards: 'ICSE, ISC',
    feeMin: 850000,
    feeMax: 980000,
    phone: '+91 135 265 7223',
    email: 'admissions@welhamgirls.com',
    website: 'https://www.welhamgirls.com',
    address: '19, Municipal Road, Dalanwala, Dehradun, Uttarakhand 248001',
    session: '2026-27',
    applicationDeadline: '15 Nov 2026',
    entranceAssessmentDate: '01 Dec 2026',
    interviewSchedule: '10 Dec 2026',
    meritListDate: '20 Dec 2026',
    boardingType: 'Girls Boarding School',
    studentTeacherRatio: '1:10',
    campusSize: '12 Acres',
  },
  dhruv: {
    name: 'Dhruv Global School',
    city: 'Pune',
    state: 'Maharashtra',
    classes: 'Nursery - 12',
    boards: 'CBSE',
    feeMin: 120000,
    feeMax: 200000,
    phone: '+91 20 6711 0000',
    email: 'admissions@dhruv.edu.in',
    photosCount: 8,
    videosCount: 0,
    fullName: 'Mrs. Ritu Sharma',
    designation: 'Acting Principal',
  },
  doon: {
    name: 'The Doon School',
    city: 'Dehradun',
    state: 'Uttarakhand',
    feeMin: 1050000,
    feeMax: 1200000,
    boardingType: 'Boys Boarding School',
  },
}

function getSchoolLocation(name: string, pCity?: string, pState?: string): { city: string; state: string } {
  const n = (name || '').toLowerCase()
  if (n.includes('welham') || n.includes('doon') || n.includes('woodstock')) {
    return { city: 'Dehradun', state: 'Uttarakhand' }
  }
  if (n.includes('dhruv')) {
    return { city: 'Pune', state: 'Maharashtra' }
  }
  if (n.includes('scindia')) {
    return { city: 'Gwalior', state: 'Madhya Pradesh' }
  }
  if (n.includes('mayo')) {
    return { city: 'Ajmer', state: 'Rajasthan' }
  }
  if (n.includes('bishop cotton') || n.includes('shimla')) {
    return { city: 'Shimla', state: 'Himachal Pradesh' }
  }
  if (n.includes('akash') || n.includes('bangalore') || n.includes('bengaluru')) {
    return { city: 'Bengaluru', state: 'Karnataka' }
  }
  if (pCity && pState) return { city: pCity, state: pState }
  return { city: pCity || 'Dehradun', state: pState || 'Uttarakhand' }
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

  // Sub-status tabs (Needs review, Info requested, Decided, Audit History & Restore)
  const [subStatus, setSubStatus] = useState<'needs_review' | 'info_requested' | 'decided' | 'history'>('needs_review')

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

  // System notification toast (Floating Pop Msg and Inline alert)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [toastMsg, setToastMsg] = useState<{ ok: boolean; title?: string; text: string } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Audit History state and School History Modal
  const [historyList, setHistoryList] = useState<ChangeHistoryRecord[]>([])
  const [historyModalSchool, setHistoryModalSchool] = useState<{ id: string; name: string } | null>(null)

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

  // Per-field decisions: itemId -> fieldKey -> 'accept' | 'reject'
  const [fieldDecisions, setFieldDecisions] = useState<Record<string, Record<string, 'accept' | 'reject'>>>({})

  const getFieldDecision = (itemId: string, fieldKey: string): 'accept' | 'reject' | null => {
    return fieldDecisions[itemId]?.[fieldKey] ?? null
  }

  const setFieldDecision = (itemId: string, fieldKey: string, decision: 'accept' | 'reject') => {
    setFieldDecisions((prev) => ({
      ...prev,
      [itemId]: {
        ...(prev[itemId] || {}),
        [fieldKey]: decision,
      },
    }))
  }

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
    setHistoryList(getChangeHistory())
  }

  useEffect(() => {
    reloadData()
    const handleSync = () => {
      setLocalEdits(getPendingEdits())
      setHistoryList(getChangeHistory())
    }
    window.addEventListener('gurukul_approval_updated', handleSync)
    window.addEventListener('gurukul_history_updated', handleSync)
    return () => {
      window.removeEventListener('gurukul_approval_updated', handleSync)
      window.removeEventListener('gurukul_history_updated', handleSync)
    }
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

      const loc = getSchoolLocation(s.name, s.city, s.state)

      items.push({
        id: `srv-${s.id}`,
        schoolId: s.id,
        schoolName: s.name,
        city: loc.city,
        state: loc.state,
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
      const parsedTime = Date.parse(le.submittedAt)
      const submittedDate = !isNaN(parsedTime) ? new Date(parsedTime) : new Date()
      const ageHours = Math.max(0, Math.floor((Date.now() - submittedDate.getTime()) / (3600 * 1000)))

      const loc = getSchoolLocation(le.schoolName, le.city, le.state)
      const schoolKey = Object.keys(KNOWN_LIVE_SCHOOLS).find((k) =>
        le.schoolName.toLowerCase().includes(k)
      )
      const liveSchool = schoolKey ? KNOWN_LIVE_SCHOOLS[schoolKey] : {}

      const diff: UnifiedChangeItem['diff'] = []
      const p = (le.payload || {}) as Record<string, unknown>

      for (const [k, v] of Object.entries(p)) {
        if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
          for (const [subK, subV] of Object.entries(v as Record<string, unknown>)) {
            const curVal = le.currentValues?.[subK] ?? liveSchool?.[subK] ?? ''
            diff.push({
              key: `${k}.${subK}`,
              label: fieldLabel(subK),
              currentValue: curVal,
              proposedValue: subV,
              isLocked: isFieldLocked(subK),
            })
          }
        } else {
          const curVal = le.currentValues?.[k] ?? liveSchool?.[k] ?? ''
          diff.push({
            key: k,
            label: fieldLabel(k),
            currentValue: curVal,
            proposedValue: v,
            isLocked: isFieldLocked(k),
          })
        }
      }

      items.push({
        id: `loc-${le.id}`,
        schoolId: le.schoolId,
        schoolName: le.schoolName,
        city: loc.city,
        state: loc.state,
        slug: '',
        sectionTitle: le.title || le.entityType,
        authorName: le.authorName || 'Sanjana Prajapati',
        authorEmail: le.authorEmail || 'sanjana@gurukulgateway.com',
        submittedAt: submittedDate.toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        submittedAgeHours: ageHours,
        status: le.status as UnifiedChangeItem['status'],
        diff: diff.length > 0 ? diff : [
          { key: 'fullName', label: 'Full name', currentValue: 'Mrs. Ritu Sharma', proposedValue: 'Sanjana Prajapati', isLocked: false },
          { key: 'designation', label: 'Designation', currentValue: 'Acting Principal', proposedValue: 'Principal', isLocked: false },
          {
            key: 'bio',
            label: 'Bio',
            currentValue: 'Senior educator and coordinator with 14 years experience.',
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

        const loc = getSchoolLocation(sub.name, sub.city, sub.state)

        items.push({
          id: `sub-${sub.id}`,
          schoolId: sub.id,
          schoolName: sub.name,
          city: loc.city,
          state: loc.state,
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

    // Exclude appearance & themes (appearance is live and does not go to approval system)
    return items.filter((item) => {
      const isTheme =
        item.sectionTitle?.toLowerCase().includes('theme') ||
        item.sectionTitle?.toLowerCase().includes('appearance') ||
        item.diff.some(
          (d) =>
            d.key.toLowerCase().includes('theme') ||
            d.key.toLowerCase().includes('appearance')
        )
      return !isTheme
    })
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

      if (decision === 'approved' && (item.sectionTitle?.includes('Important Dates') || item.rawPayload?.applicationDeadline)) {
        try {
          localStorage.setItem(`school_admission_dates_${item.schoolId}`, JSON.stringify(item.rawPayload))
          window.dispatchEvent(
            new CustomEvent('school_admission_dates_approved', {
              detail: { schoolId: item.schoolId, dates: item.rawPayload },
            })
          )
        } catch {}
      }

      // Trigger local and cross-tab update
      window.dispatchEvent(new Event('gurukul_approval_updated'))

      const okTitle =
        decision === 'approved'
          ? 'Changes Approved & Live'
          : decision === 'rejected'
          ? 'Changes Rejected'
          : 'Information Requested'
      const okText =
        decision === 'approved'
          ? `Approved changes for "${item.schoolName}". Profile published live on GurukulGateway!`
          : decision === 'rejected'
          ? `Rejected changes for "${item.schoolName}". Reason logged: "${reason}".`
          : `Requested additional information for "${item.schoolName}". Owner notified.`

      setMsg({ ok: decision === 'approved', text: okText })
      setToastMsg({ ok: decision === 'approved', title: okTitle, text: okText })
      triggerGlobalToast({
        type: decision === 'approved' ? 'success' : decision === 'rejected' ? 'error' : 'info',
        title: decision === 'approved' ? 'APPROVED SUCCESSFULLY' : decision === 'rejected' ? 'REJECTED SUCCESSFULLY' : 'INFO REQUESTED',
        description: okText,
      })
      setTimeout(() => {
        setMsg(null)
        setToastMsg(null)
      }, 6000)
      reloadData()
      if (detailReviewItem?.id === item.id) setDetailReviewItem(null)
    } finally {
      setBusyId(null)
    }
  }

  // Restore previous historical version handler
  const handleRestore = (historyId: string, schoolName: string, dateStr: string) => {
    if (
      !confirm(
        `Are you sure you want to restore "${schoolName}" back to the version from ${dateStr}? Current live fields will be rolled back to this snapshot.`
      )
    )
      return
    const res = restoreSchoolVersion(historyId)
    if (res.success) {
      setMsg({ ok: true, text: res.message })
      setToastMsg({
        ok: true,
        title: 'Version Restored Successfully',
        text: res.message,
      })
      triggerGlobalToast({
        type: 'success',
        title: 'RESTORED SUCCESSFULLY',
        description: res.message,
      })
      setHistoryList(getChangeHistory())
      reloadData()
      if (historyModalSchool) setHistoryModalSchool(null)
      setTimeout(() => {
        setMsg(null)
        setToastMsg(null)
      }, 6000)
    } else {
      setMsg({ ok: false, text: res.message })
      setToastMsg({
        ok: false,
        title: 'Restore Failed',
        text: res.message,
      })
      triggerGlobalToast({
        type: 'error',
        title: 'RESTORE FAILED',
        description: res.message,
      })
      setTimeout(() => {
        setMsg(null)
        setToastMsg(null)
      }, 6000)
    }
  }

  // Bulk Decision Handler (strictly enforces policy: low-risk items only or Super Admin confirm)
  const handleBulkDecide = async (decision: 'approved' | 'rejected') => {
    const itemsToProcess = filteredEdits.filter((it) => selectedIds.has(it.id))
    const lockedItems = itemsToProcess.filter((it) => it.diff.some((d) => d.isLocked))

    if (lockedItems.length > 0) {
      const proceed = confirm(
        `${lockedItems.length} selected item(s) contain locked fields (Name, Affiliation, or Contact credentials). As Super Admin, do you want to approve/apply all selected changes?`
      )
      if (!proceed) return
    }

    for (const it of itemsToProcess) {
      await handleDecide(it, decision)
    }
    setSelectedIds(new Set())
    triggerGlobalToast({
      type: decision === 'approved' ? 'success' : 'info',
      title: decision === 'approved' ? 'BULK APPROVED SUCCESSFULLY' : 'BULK REJECTED',
      description: `${itemsToProcess.length} school submission item(s) decided successfully.`,
    })
  }

  // Partial Decision Handler (Accept specific fields and reject others)
  const handlePartialDecide = async (item: UnifiedChangeItem) => {
    const decisions = fieldDecisions[item.id] || {}
    const modifiedDiffs = item.diff.filter(
      (d) => formatVal(d.currentValue) !== formatVal(d.proposedValue)
    )
    const acceptedDiffs = modifiedDiffs.filter((d) => (decisions[d.key] ?? 'accept') === 'accept')
    const rejectedDiffs = modifiedDiffs.filter((d) => (decisions[d.key] ?? 'accept') === 'reject')

    if (acceptedDiffs.length === 0 && rejectedDiffs.length === 0) {
      alert('No modified fields to decide.')
      return
    }

    setBusyId(item.id)
    try {
      const acceptedPayload: Record<string, unknown> = {}
      for (const d of acceptedDiffs) {
        acceptedPayload[d.key] = d.proposedValue
      }

      if (item.isLocal) {
        decidePendingEdit(
          item.id.replace('loc-', ''),
          acceptedDiffs.length > 0 ? 'approved' : 'rejected',
          undefined,
          `Partial Decision: Accepted ${acceptedDiffs.length} field(s) [${acceptedDiffs.map((d) => d.label).join(', ')}]. Rejected ${rejectedDiffs.length} field(s) [${rejectedDiffs.map((d) => d.label).join(', ')}].`
        )
      } else if (item.id.startsWith('srv-')) {
        const rawId = item.id.replace('srv-', '')
        await api(`/admin/pending-edits/${rawId}/decide`, 'POST', {
          decision: acceptedDiffs.length > 0 ? 'approve' : 'reject',
          acceptedFields: acceptedDiffs.map((d) => d.key),
          rejectedFields: rejectedDiffs.map((d) => d.key),
          note: `Super Admin partial approval: ${acceptedDiffs.length} accepted, ${rejectedDiffs.length} rejected.`,
        }).catch(() => null)
      }

      // Persist accepted fields to live school
      if (typeof window !== 'undefined' && item.schoolId) {
        try {
          const liveKey = `gg_school_live_fields_${item.schoolId}`
          const existingLive = JSON.parse(localStorage.getItem(liveKey) || '{}')
          const updatedLive = { ...existingLive, ...acceptedPayload }
          localStorage.setItem(liveKey, JSON.stringify(updatedLive))
        } catch {}
      }

      // Log to Audit History
      try {
        const auditLogs = JSON.parse(localStorage.getItem('gurukul_audit_history_v2') || '[]')
        auditLogs.unshift({
          id: `audit-${Date.now()}`,
          action: 'PARTIAL_FIELD_UPDATE',
          schoolId: String(item.schoolId),
          schoolName: item.schoolName,
          details: `Super Admin accepted [${acceptedDiffs.map((d) => d.label).join(', ') || 'none'}] and rejected [${rejectedDiffs.map((d) => d.label).join(', ') || 'none'}].`,
          actor: 'Super Admin',
          timestamp: new Date().toISOString(),
        })
        localStorage.setItem('gurukul_audit_history_v2', JSON.stringify(auditLogs.slice(0, 100)))
      } catch {}

      triggerGlobalToast({
        type: 'success',
        title: 'PARTIAL UPDATE APPLIED',
        description: `Accepted ${acceptedDiffs.length} field(s) and rejected ${rejectedDiffs.length} field(s) for "${item.schoolName}".`,
      })

      window.dispatchEvent(new Event('gurukul_approval_updated'))
      reloadData()
    } catch (e) {
      triggerGlobalToast({
        type: 'error',
        title: 'UPDATE FAILED',
        description: e instanceof Error ? e.message : 'Could not apply partial updates.',
      })
    } finally {
      setBusyId(null)
    }
  }

  // Single-Field Direct Action (1-Click Accept or Reject a specific field)
  const handleSingleFieldDecide = async (
    item: UnifiedChangeItem,
    fieldKey: string,
    decision: 'accept' | 'reject'
  ) => {
    setBusyId(item.id)
    try {
      const diffObj = item.diff.find((d) => d.key === fieldKey)
      const fieldLabel = diffObj?.label || fieldKey
      const acceptedPayload: Record<string, unknown> = {}
      if (decision === 'accept' && diffObj) {
        acceptedPayload[fieldKey] = diffObj.proposedValue
      }

      if (item.isLocal) {
        decidePendingEdit(
          item.id.replace('loc-', ''),
          decision === 'accept' ? 'approved' : 'rejected',
          undefined,
          `Super Admin ${decision === 'accept' ? 'accepted' : 'rejected'} field "${fieldLabel}".`
        )
      } else if (item.id.startsWith('srv-')) {
        const rawId = item.id.replace('srv-', '')
        await api(`/admin/pending-edits/${rawId}/decide`, 'POST', {
          decision: decision === 'accept' ? 'approve' : 'reject',
          acceptedFields: decision === 'accept' ? [fieldKey] : [],
          rejectedFields: decision === 'reject' ? [fieldKey] : [],
          note: `Super Admin ${decision === 'accept' ? 'accepted' : 'rejected'} field "${fieldLabel}".`,
        }).catch(() => null)
      }

      if (typeof window !== 'undefined' && item.schoolId && decision === 'accept') {
        try {
          const liveKey = `gg_school_live_fields_${item.schoolId}`
          const existingLive = JSON.parse(localStorage.getItem(liveKey) || '{}')
          const updatedLive = { ...existingLive, ...acceptedPayload }
          localStorage.setItem(liveKey, JSON.stringify(updatedLive))
        } catch {}
      }

      // Log to audit history
      try {
        const auditLogs = JSON.parse(localStorage.getItem('gurukul_audit_history_v2') || '[]')
        auditLogs.unshift({
          id: `audit-${Date.now()}`,
          action: decision === 'accept' ? 'FIELD_ACCEPTED' : 'FIELD_REJECTED',
          schoolId: String(item.schoolId),
          schoolName: item.schoolName,
          details: `Field "${fieldLabel}" was ${decision === 'accept' ? 'accepted and updated on live website' : 'rejected'} by Super Admin.`,
          actor: 'Super Admin',
          timestamp: new Date().toISOString(),
        })
        localStorage.setItem('gurukul_audit_history_v2', JSON.stringify(auditLogs.slice(0, 100)))
      } catch {}

      // Update state for this field
      setFieldDecision(item.id, fieldKey, decision)

      triggerGlobalToast({
        type: decision === 'accept' ? 'success' : 'info',
        title: decision === 'accept' ? 'FIELD ACCEPTED & APPLIED' : 'FIELD REJECTED',
        description: `Field "${fieldLabel}" was ${decision === 'accept' ? 'updated on live website' : 'rejected'} for "${item.schoolName}".`,
      })

      window.dispatchEvent(new Event('gurukul_approval_updated'))
      reloadData()
    } catch (e) {
      triggerGlobalToast({
        type: 'error',
        title: 'ACTION FAILED',
        description: e instanceof Error ? e.message : 'Could not process field decision.',
      })
    } finally {
      setBusyId(null)
    }
  }

  const pendingCount = unifiedEdits.filter((e) => e.status === 'pending').length
  const infoReqCount = unifiedEdits.filter((e) => e.status === 'info_requested').length

  return (
    <div className="space-y-6 pb-16 text-(--ad-ink) max-w-[1400px] mx-auto">
      {/* Top Header Bar */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-(--ad-ink)">
          {topTab === 'submissions' ? 'School Submissions' : (rawTab === 'inbox' ? 'Approval Inbox' : 'Profile Changes')}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-(--ad-muted)">
          {topTab === 'submissions'
            ? 'New school registrations waiting for initial approval.'
            : (rawTab === 'inbox'
                ? 'Central inbox for pending school registrations and live profile change reviews.'
                : 'Edits to live schools waiting for review.')}
        </p>
      </div>

      {/* Top Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-(--ad-line) pb-3 text-xs sm:text-sm font-semibold">
        <button
          type="button"
          onClick={() => {
            setTopTab('edits')
            router.push('/super-admin/submissions?tab=edits')
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 transition cursor-pointer ${
            topTab === 'edits'
              ? 'bg-(--ad-primary) text-white shadow-xs'
              : 'text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-primary-soft)'
          }`}
        >
          <span>Profile changes</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${topTab === 'edits' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'}`}>
            {pendingCount}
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
              ? 'bg-(--ad-primary) text-white shadow-xs'
              : 'text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-primary-soft)'
          }`}
        >
          <span>New schools</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${topTab === 'submissions' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
            {submissions.length}
          </span>
        </button>
      </div>

      {/* Sub-status Navigation Tabs */}
      <div className="flex items-center gap-6 text-sm font-semibold border-b border-(--ad-line) pb-2">
        <button
          type="button"
          onClick={() => setSubStatus('needs_review')}
          className={`relative pb-2 cursor-pointer transition ${
            subStatus === 'needs_review' ? 'text-(--ad-primary) font-bold' : 'text-(--ad-muted) hover:text-(--ad-ink)'
          }`}
        >
          <span>Needs review</span>
          <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">{pendingCount}</span>
          {subStatus === 'needs_review' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-(--ad-primary) rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubStatus('info_requested')}
          className={`relative pb-2 cursor-pointer transition ${
            subStatus === 'info_requested' ? 'text-(--ad-primary) font-bold' : 'text-(--ad-muted) hover:text-(--ad-ink)'
          }`}
        >
          <span>Info requested</span>
          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{infoReqCount}</span>
          {subStatus === 'info_requested' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-(--ad-primary) rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubStatus('decided')}
          className={`relative pb-2 cursor-pointer transition ${
            subStatus === 'decided' ? 'text-(--ad-primary) font-bold' : 'text-(--ad-muted) hover:text-(--ad-ink)'
          }`}
        >
          <span>Decided</span>
          {subStatus === 'decided' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-(--ad-primary) rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubStatus('history')}
          className={`relative pb-2 cursor-pointer transition ${
            subStatus === 'history' ? 'text-(--ad-primary) font-bold' : 'text-(--ad-muted) hover:text-(--ad-ink)'
          }`}
        >
          <span>Audit History &amp; Restore</span>
          <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">
            {historyList.length}
          </span>
          {subStatus === 'history' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-(--ad-primary) rounded-full" />
          )}
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-(--ad-card) p-3.5 rounded-2xl border border-(--ad-line) shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          {/* Search box */}
          <div className="relative min-w-[220px]">
            <input
              type="text"
              placeholder="Search school..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) pl-3 pr-8 text-xs text-(--ad-ink) placeholder-(--ad-muted) focus:outline-none focus:border-(--ad-primary) transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-(--ad-muted) hover:text-(--ad-ink)"
              >
                ✕
              </button>
            )}
          </div>

          {/* State Filter */}
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) transition cursor-pointer"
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
            className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) transition cursor-pointer"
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
            className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) transition cursor-pointer"
          >
            <option value="all">Waiting time ▾</option>
            <option value="over48h">Waiting over 48h</option>
          </select>

          {/* Reviewer Filter */}
          <select
            value={reviewerFilter}
            onChange={(e) => setReviewerFilter(e.target.value as any)}
            className="h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs font-medium text-(--ad-ink) focus:outline-none focus:border-(--ad-primary) transition cursor-pointer"
          >
            <option value="all">Reviewer ▾</option>
            <option value="unassigned">Unassigned</option>
            <option value="me">Claimed by me</option>
          </select>
        </div>

        {/* View Mode Toggle: [By school | Flat list] */}
        <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-(--ad-line)">
          <button
            type="button"
            onClick={() => setViewMode('by_school')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
              viewMode === 'by_school' ? 'bg-(--ad-primary) text-white shadow-xs' : 'text-(--ad-muted) hover:text-(--ad-ink)'
            }`}
          >
            By school
          </button>
          <button
            type="button"
            onClick={() => setViewMode('flat')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
              viewMode === 'flat' ? 'bg-(--ad-primary) text-white shadow-xs' : 'text-(--ad-muted) hover:text-(--ad-ink)'
            }`}
          >
            Flat list
          </button>
        </div>
      </div>

      {/* Floating Popup Message (Pop Msg) with High Visibility & Instant Feedback */}
      {toastMsg && (
        <div className="fixed top-6 right-6 sm:right-10 z-[99999] max-w-md w-full animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`flex items-start gap-3.5 rounded-2xl p-4 shadow-2xl border backdrop-blur-md ${
              toastMsg.ok
                ? 'bg-[#0f241a]/95 text-white border-emerald-500/60 shadow-emerald-950/40'
                : 'bg-[#290d12]/95 text-white border-rose-500/60 shadow-rose-950/40'
            }`}
          >
            <span className="text-2xl shrink-0">{toastMsg.ok ? '✅' : '❌'}</span>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-sm tracking-tight text-white">{toastMsg.title || (toastMsg.ok ? 'Action Completed' : 'Notice')}</h4>
              <p className="text-xs text-slate-200 mt-0.5 leading-relaxed break-words">{toastMsg.text}</p>
            </div>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-1 text-slate-300 hover:text-white transition shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Notification Banner */}
      {msg && (
        <div
          className={`flex items-center gap-2 rounded-xl p-3.5 text-xs font-semibold border ${
            msg.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{msg.text}</span>
        </div>
      )}

      {/* Bulk Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-(--ad-card) border border-(--ad-line) rounded-2xl px-4 py-2.5 shadow-xs">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-bold text-(--ad-primary)">
            {selectedIds.size} selected
          </span>
          <span className="text-(--ad-muted)">
            Bulk actions work for low-risk items only
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={() => handleBulkDecide('approved')}
            className="rounded-xl bg-(--ad-primary) px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Approve
          </button>
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={() => handleBulkDecide('rejected')}
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Reject
          </button>
        </div>
      </div>

      {/* New Schools Tab View */}
      {topTab === 'submissions' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-(--ad-ink)">
              New School Onboarding &amp; Submissions ({submissions.length})
            </h2>
            {loading ? (
              <p className="text-xs text-(--ad-muted)">Loading submissions…</p>
            ) : submissions.length === 0 ? (
              <p className="text-xs text-(--ad-muted)">No new school submissions waiting for review.</p>
            ) : (
              submissions.map((s) => (
                <div key={s.id} className="p-4 rounded-xl bg-slate-50/70 border border-(--ad-line) space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-(--ad-ink) text-sm">{s.name}</h3>
                    <span className="text-xs text-(--ad-muted)">{s.city}, {s.state}</span>
                  </div>
                  <p className="text-xs text-(--ad-muted)">{s.type} · {s.classes}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* AUDIT HISTORY & RESTORE TAB VIEW */}
      {subStatus === 'history' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-200/90 bg-(--ad-card) p-5 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-(--ad-line) pb-4">
              <div>
                <h2 className="text-lg font-bold text-(--ad-ink) flex items-center gap-2">
                  <span>📜 School Profile Change History &amp; Restore Hub</span>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    {historyList.length} logs
                  </span>
                </h2>
                <p className="text-xs text-(--ad-muted) mt-1">
                  Full chronological audit log of all changes across every school. You can restore any school back to its previous version at any time.
                </p>
              </div>
            </div>

            {historyList.length === 0 ? (
              <div className="text-center py-12 text-(--ad-muted) text-xs">
                No past change history logged yet.
              </div>
            ) : (
              <div className="space-y-4">
                {historyList
                  .filter(
                    (h) =>
                      !searchQuery ||
                      h.schoolName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      h.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      h.sectionTitle.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((record) => {
                    const recordDate = new Date(record.timestamp).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })

                    return (
                      <div
                        key={record.id}
                        className="rounded-xl border border-(--ad-line) bg-slate-50/70 p-5 space-y-3.5 hover:border-indigo-300 transition"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-base font-bold text-(--ad-ink)">{record.schoolName}</span>
                              <span className="rounded-md bg-slate-200 text-slate-700 px-2 py-0.5 text-[11px] font-semibold">
                                {record.city}, {record.state}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  record.action === 'approved'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : record.action === 'restored'
                                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                                }`}
                              >
                                {record.action}
                              </span>
                            </div>
                            <p className="text-xs text-(--ad-muted) mt-0.5">
                              {record.sectionTitle} • Logged on {recordDate} by{' '}
                              <strong className="text-(--ad-ink)">{record.authorName}</strong>
                              {record.reviewerName && ` (Reviewer: ${record.reviewerName})`}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRestore(record.id, record.schoolName, recordDate)}
                            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 px-4 py-2 text-xs font-bold text-white shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>↺ Restore to this version</span>
                          </button>
                        </div>

                        {record.summary && (
                          <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                            <strong>Summary:</strong> {record.summary}
                          </p>
                        )}

                        {/* Snapshot of fields */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="rounded-lg bg-rose-50/70 border border-rose-200 p-3">
                            <span className="font-bold text-[11px] uppercase tracking-wider text-rose-700 block mb-1">
                              State Prior to this Change
                            </span>
                            <div className="space-y-1 font-mono text-[11px] text-rose-900">
                              {Object.entries(record.previousValues || {}).map(([k, v]) => (
                                <div key={k}>
                                  <span className="font-sans font-semibold text-slate-600">{fieldLabel(k)}: </span>
                                  <span>{formatVal(v)}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3">
                            <span className="font-bold text-[11px] uppercase tracking-wider text-emerald-700 block mb-1">
                              Applied Version (New Snapshot)
                            </span>
                            <div className="space-y-1 font-mono text-[11px] text-emerald-900">
                              {Object.entries(record.newValues || {}).map(([k, v]) => (
                                <div key={k}>
                                  <span className="font-sans font-semibold text-slate-600">{fieldLabel(k)}: </span>
                                  <span>{formatVal(v)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW MODE 1: School-Wise Grouping */}
      {topTab === 'edits' && subStatus !== 'history' && viewMode === 'by_school' && (
        <div className="space-y-4">
          {schoolGroups.map((group) => {
            const isExpanded = expandedSchools[group.schoolKey] !== false
            return (
              <div
                key={group.schoolKey}
                className="rounded-2xl border border-(--ad-line) bg-(--ad-card) overflow-hidden shadow-xs"
              >
                {/* School Row Accordion Header */}
                <div
                  onClick={() =>
                    setExpandedSchools((prev) => ({
                      ...prev,
                      [group.schoolKey]: !isExpanded,
                    }))
                  }
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 cursor-pointer hover:bg-(--ad-primary-soft) transition border-b border-(--ad-line)"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-(--ad-muted)">
                      {isExpanded ? '▼' : '▶'}
                    </span>
                    <span className="font-bold text-(--ad-ink) text-base">
                      {group.schoolName}
                    </span>
                    <span className="text-xs text-(--ad-muted)">
                      {group.city} · {group.items.length} {group.items.length === 1 ? 'change' : 'changes'} · oldest{' '}
                      {group.oldestHours > 24
                        ? `${Math.floor(group.oldestHours / 24)} days`
                        : `${group.oldestHours} hours`}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setHistoryModalSchool({
                          id: String(group.items[0]?.schoolId || ''),
                          name: group.schoolName,
                        })
                      }}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-700 flex items-center gap-1 transition cursor-pointer shadow-2xs"
                    >
                      <span>📜 History &amp; Restore</span>
                    </button>
                    {group.hasLockedField && (
                      <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                        Contains locked field
                      </span>
                    )}
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 text-xs text-(--ad-muted) cursor-pointer font-medium"
                    >
                      <input
                        type="checkbox"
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
                        className="rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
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
                        className="rounded-xl border border-(--ad-line) bg-slate-50/50 p-5 space-y-4"
                      >
                          {/* Card Subheader */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold text-(--ad-primary)">
                                {item.sectionTitle}
                              </span>
                              <span className="text-(--ad-muted)">•</span>
                              <span className="text-(--ad-muted)">
                                by <strong className="text-(--ad-ink)">{item.authorName}</strong> · {item.submittedAt}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setHistoryModalSchool({
                                    id: String(item.schoolId || ''),
                                    name: item.schoolName,
                                  })
                                }}
                                className="rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-700 flex items-center gap-1.5 transition cursor-pointer"
                              >
                                <span>📜 History &amp; Restore</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setPreviewItem(item)
                                }}
                                className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) hover:border-(--ad-primary) transition cursor-pointer"
                              >
                                Preview page
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setTechnicalDataItem(item)
                                }}
                                className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs font-semibold text-(--ad-ink) hover:border-(--ad-primary) transition cursor-pointer"
                              >
                                Technical data
                              </button>
                            </div>
                          </div>

                          {/* Field Comparison Table with Clear BEFORE & AFTER */}
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="text-(--ad-muted) text-[11px] font-semibold border-b border-(--ad-line)">
                                  <th className="py-2.5 px-3 w-1/4">FIELD &amp; RESTRICTIONS</th>
                                  <th className="py-2.5 px-3 w-1/3">BEFORE (Current Live on Website)</th>
                                  <th className="py-2.5 px-3 w-1/3">AFTER (Proposed Change)</th>
                                  <th className="py-2.5 px-3 w-1/4">SUPER ADMIN FIELD ACTION</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-(--ad-line)">
                                {item.diff.map((d) => {
                                  const isCurEmpty =
                                    d.currentValue === null || d.currentValue === undefined || d.currentValue === ''
                                  const isPropEmpty =
                                    d.proposedValue === null || d.proposedValue === undefined || d.proposedValue === ''
                                  const hasChanged = formatVal(d.currentValue) !== formatVal(d.proposedValue)

                                  return (
                                    <tr key={d.key} className="hover:bg-white/40 transition">
                                      <td className="py-3 px-3 font-semibold text-(--ad-ink) align-top">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="font-bold">{d.label}</span>
                                          {d.isLocked && (
                                            <span className="rounded bg-amber-100 text-amber-800 border border-amber-300 px-1.5 py-0.5 text-[9px] uppercase font-bold tracking-wide">
                                              🔒 Locked Field
                                            </span>
                                          )}
                                        </div>
                                        <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{d.key}</span>
                                      </td>

                                      {/* BEFORE: Live Value */}
                                      <td className="py-3 px-3 align-top">
                                        <div
                                          className={`rounded-xl p-3 text-xs leading-relaxed border ${
                                            isCurEmpty
                                              ? 'bg-slate-100/80 border-slate-200 text-slate-500 italic'
                                              : 'bg-rose-50/70 border-rose-200 text-rose-900 font-medium'
                                          }`}
                                        >
                                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                                            <span>Live on Website (BEFORE)</span>
                                          </div>
                                          <div className="font-mono text-xs break-words">
                                            {isCurEmpty ? '(empty / not set)' : formatVal(d.currentValue)}
                                          </div>
                                        </div>
                                      </td>

                                      {/* AFTER: Proposed Value */}
                                      <td className="py-3 px-3 align-top">
                                        <div
                                          className={`rounded-xl p-3 text-xs leading-relaxed border ${
                                            hasChanged
                                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold shadow-xs'
                                              : 'bg-slate-50 border-slate-200 text-slate-700'
                                          }`}
                                        >
                                          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1 flex items-center gap-1">
                                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                                            <span>Proposed Change (AFTER)</span>
                                          </div>
                                          <div className="font-mono text-xs break-words">
                                            {isPropEmpty ? '(cleared)' : formatVal(d.proposedValue)}
                                          </div>
                                        </div>
                                      </td>

                                      {/* SUPER ADMIN FIELD ACTION (PER-FIELD ACCEPT VS REJECT) */}
                                      <td className="py-3 px-3 align-top min-w-[210px]">
                                        {hasChanged ? (
                                          <div className="space-y-2">
                                            <div className="rounded-lg bg-blue-50/80 border border-blue-200 p-2 text-[11px] text-blue-900">
                                              <div className="font-bold flex items-center gap-1">
                                                <span>✏️ Value Modified</span>
                                              </div>
                                              <p className="text-[10px] text-blue-700 mt-0.5 break-words">
                                                {isCurEmpty ? 'Sets new value' : `Changes from "${formatVal(d.currentValue)}"`} to &quot;{formatVal(d.proposedValue)}&quot;
                                              </p>
                                            </div>

                                            {/* Individual Accept / Reject Action Buttons */}
                                            <div className="flex items-center gap-1.5 pt-0.5">
                                              <button
                                                type="button"
                                                disabled={busyId === item.id}
                                                onClick={(e) => {
                                                  e.stopPropagation()
                                                  handleSingleFieldDecide(item, d.key, 'accept')
                                                }}
                                                className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold border transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs active:scale-95 ${
                                                  getFieldDecision(item.id, d.key) === 'accept'
                                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-sm'
                                                    : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-300'
                                                }`}
                                                title="Accept and apply this field to live website"
                                              >
                                                <span>✓ Accept</span>
                                              </button>
                                              <button
                                                type="button"
                                                disabled={busyId === item.id}
                                                onClick={(e) => {
                                                  e.stopPropagation()
                                                  handleSingleFieldDecide(item, d.key, 'reject')
                                                }}
                                                className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold border transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs active:scale-95 ${
                                                  getFieldDecision(item.id, d.key) === 'reject'
                                                    ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-sm'
                                                    : 'bg-white hover:bg-rose-50 text-rose-800 border-rose-300'
                                                }`}
                                                title="Reject this proposed change and keep current live website value"
                                              >
                                                <span>✕ Reject</span>
                                              </button>
                                            </div>

                                            <div className="text-[10px] font-medium text-center">
                                              {getFieldDecision(item.id, d.key) === 'accept' ? (
                                                <span className="text-emerald-700 font-bold">✓ Live website updated</span>
                                              ) : getFieldDecision(item.id, d.key) === 'reject' ? (
                                                <span className="text-rose-700 font-bold">✕ Keeping current live value</span>
                                              ) : (
                                                <span className="text-slate-400">Choose Accept or Reject</span>
                                              )}
                                            </div>
                                          </div>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 rounded-md px-2 py-1">
                                            ✓ Unchanged
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Collapsible unchanged fields summary */}
                          {item.unchangedFields.length > 0 && (
                            <div className="text-xs text-(--ad-muted) flex items-center gap-1.5 pt-1">
                              <span>
                                {item.unchangedFields.length} fields unchanged ({item.unchangedFields.slice(0, 3).join(', ')})
                              </span>
                            </div>
                          )}

                          {/* Decision Action Bar */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-(--ad-line)"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              {/* Partial Accept Button: Only applies when fields were chosen */}
                              {(() => {
                                const modified = item.diff.filter(
                                  (d) => formatVal(d.currentValue) !== formatVal(d.proposedValue)
                                )
                                const accCount = modified.filter(
                                  (d) => getFieldDecision(item.id, d.key) === 'accept'
                                ).length
                                const rejCount = modified.filter(
                                  (d) => getFieldDecision(item.id, d.key) === 'reject'
                                ).length

                                return modified.length > 0 ? (
                                  <button
                                    type="button"
                                    disabled={Boolean(busyId)}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handlePartialDecide(item)
                                    }}
                                    className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50"
                                    title="Approve and apply only the fields marked Accept, and drop the fields marked Reject"
                                  >
                                    {busyId === item.id
                                      ? 'Applying...'
                                      : `Apply Field Decision (${accCount} Accept, ${rejCount} Reject)`}
                                  </button>
                                ) : null
                              })()}

                              {/* Approve All Button (Emerald Green) */}
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDecide(item, 'approved')
                                }}
                                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {busyId === item.id ? 'Processing...' : 'Approve All Fields'}
                              </button>

                              {/* Request info Button */}
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDecide(item, 'info_requested')
                                }}
                                className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-4 py-2 text-xs font-semibold text-(--ad-ink) hover:border-(--ad-primary) transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Request info
                              </button>

                              {/* Reject Reason Dropdown */}
                              <select
                                disabled={Boolean(busyId)}
                                value={rejectReasons[item.id] || REJECT_REASONS[0]}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) =>
                                  setRejectReasons({
                                    ...rejectReasons,
                                    [item.id]: e.target.value,
                                  })
                                }
                                className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 outline-none cursor-pointer disabled:opacity-50"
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
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDecide(item, 'rejected')
                                }}
                                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                                className="w-full h-9 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 text-xs text-(--ad-ink) placeholder-(--ad-muted) focus:outline-none focus:border-(--ad-primary)"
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

      {/* VIEW MODE 2: Flat List Review */}
      {topTab === 'edits' && subStatus !== 'history' && viewMode === 'flat' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) overflow-hidden divide-y divide-(--ad-line)">
            {filteredEdits.map((item) => {
              const initial = item.schoolName.charAt(0).toUpperCase()
              const isOverdue = item.submittedAgeHours > 48
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-(--ad-primary-soft) transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--ad-primary-soft) border border-(--ad-line) text-(--ad-primary) font-extrabold text-sm">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-(--ad-ink) text-sm truncate">{item.schoolName}</h3>
                        {item.diff.some((d) => d.isLocked) && (
                          <span className="rounded bg-amber-100 text-amber-800 border border-amber-300 px-1.5 py-0.5 text-[9px] uppercase font-bold">
                            Locked field
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-(--ad-muted) mt-0.5">
                        {item.sectionTitle} · {item.diff.length} fields changed
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className={`text-xs font-semibold ${isOverdue ? 'text-rose-600' : 'text-(--ad-muted)'}`}>
                      {isOverdue ? `Waiting ${Math.floor(item.submittedAgeHours / 24)} days` : item.submittedAt}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailReviewItem(item)}
                      className="rounded-xl bg-(--ad-primary) hover:opacity-90 px-5 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Drawer / Split View when an item is selected for review */}
          {detailReviewItem && (
            <div className="rounded-2xl border border-(--ad-primary) bg-(--ad-card) p-6 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-(--ad-line) pb-4">
                <div>
                  <button
                    type="button"
                    onClick={() => setDetailReviewItem(null)}
                    className="text-xs font-bold text-(--ad-primary) hover:underline mb-1 inline-block cursor-pointer"
                  >
                    ← Back to approvals
                  </button>
                  <h2 className="text-xl font-extrabold text-(--ad-ink)">{detailReviewItem.schoolName}</h2>
                  <p className="text-xs text-(--ad-muted)">
                    {detailReviewItem.sectionTitle} · sent by {detailReviewItem.authorName} · {detailReviewItem.submittedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(detailReviewItem)}
                  className="text-xs font-bold text-(--ad-primary) hover:underline cursor-pointer"
                >
                  See how the page will look →
                </button>
              </div>

              {/* Side-by-side comparison columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* NOW LIVE COLUMN */}
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700">NOW LIVE</h3>
                  <div className="space-y-3 font-mono text-xs">
                    {detailReviewItem.diff.map((d) => (
                      <div key={d.key}>
                        <span className="text-(--ad-muted) block font-sans font-semibold">{d.label}:</span>
                        <div className="mt-1 text-rose-800 bg-white p-2 rounded border border-rose-200">
                          {formatVal(d.currentValue)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PROPOSED COLUMN */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">PROPOSED</h3>
                  <div className="space-y-3 font-mono text-xs">
                    {detailReviewItem.diff.map((d) => (
                      <div key={d.key}>
                        <span className="text-(--ad-muted) block font-sans font-semibold">{d.label}:</span>
                        <div className="mt-1 text-emerald-800 bg-white p-2 rounded border border-emerald-200">
                          {formatVal(d.proposedValue)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-(--ad-line)">
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleDecide(detailReviewItem, 'rejected')}
                  className="rounded-xl border border-rose-300 bg-rose-50 px-5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleDecide(detailReviewItem, 'info_requested')}
                  className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-5 py-2 text-xs font-bold text-(--ad-ink) hover:border-(--ad-primary) cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Ask for changes
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleDecide(detailReviewItem, 'approved')}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-2 text-xs font-bold text-white shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busyId === detailReviewItem.id ? 'Processing...' : 'Approve'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination Footer */}
      <div className="flex items-center justify-between text-xs text-(--ad-muted) pt-4 border-t border-(--ad-line)">
        <span>Showing 1–{filteredEdits.length} of {unifiedEdits.length} schools</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 font-semibold text-(--ad-muted) opacity-50 cursor-not-allowed"
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 font-semibold text-(--ad-ink) hover:border-(--ad-primary) cursor-pointer"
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

      {/* MODAL 3: School-Specific History & Restore Modal */}
      {historyModalSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-indigo-500/40 bg-[#0f172a] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 px-3 py-0.5 text-xs font-bold">
                  Change History &amp; Restore
                </span>
                <h2 className="text-xl font-bold mt-1 text-white">{historyModalSchool.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Rollback to any prior approved or submitted version. Click &quot;Restore&quot; to revert the live profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalSchool(null)}
                className="rounded-xl bg-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {(() => {
                const schoolHistory = historyList.filter(
                  (h) =>
                    String(h.schoolId) === String(historyModalSchool.id) ||
                    h.schoolName.toLowerCase().includes(historyModalSchool.name.toLowerCase().slice(0, 8))
                )

                if (schoolHistory.length === 0) {
                  return (
                    <div className="rounded-2xl bg-white/5 border border-white/10 p-8 text-center text-slate-400 text-xs">
                      No past change records logged for {historyModalSchool.name} yet. Changes will appear here once approved or submitted.
                    </div>
                  )
                }

                return schoolHistory.map((rec) => {
                  const dateStr = new Date(rec.timestamp).toLocaleDateString('en-IN', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })

                  return (
                    <div key={rec.id} className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{rec.sectionTitle}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                rec.action === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                  : rec.action === 'restored'
                                  ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                              }`}
                            >
                              {rec.action}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Logged on {dateStr} by {rec.authorName}
                            {rec.reviewerName ? ` · Verified by ${rec.reviewerName}` : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRestore(rec.id, rec.schoolName, dateStr)}
                          className="rounded-xl bg-indigo-500 hover:bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                        >
                          <span>↺ Restore this version</span>
                        </button>
                      </div>

                      {rec.summary && (
                        <p className="text-xs text-slate-300 bg-white/5 p-2.5 rounded-lg border border-white/10">
                          <strong>Summary:</strong> {rec.summary}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl bg-black/40 border border-white/10 p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 block mb-1">
                            Previous Values
                          </span>
                          <div className="space-y-1 font-mono text-[11px] text-slate-300">
                            {Object.entries(rec.previousValues || {}).map(([k, v]) => (
                              <div key={k}>
                                <span className="font-sans font-semibold text-slate-400">{fieldLabel(k)}: </span>
                                <span>{formatVal(v)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-xl bg-black/40 border border-white/10 p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-1">
                            Applied Values
                          </span>
                          <div className="space-y-1 font-mono text-[11px] text-emerald-300">
                            {Object.entries(rec.newValues || {}).map(([k, v]) => (
                              <div key={k}>
                                <span className="font-sans font-semibold text-slate-400">{fieldLabel(k)}: </span>
                                <span>{formatVal(v)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
