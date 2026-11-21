'use client'

export interface PendingEditItem {
  id: string
  schoolId: string
  schoolName: string
  city?: string
  state?: string
  entityType:
    | 'Media & Photos'
    | 'Profile Details'
    | 'Board Results'
    | 'Fee Structure'
    | 'School Registration'
    | 'Space Customization'
    | 'Admission Important Dates'
  title: string
  summary: string
  payload: Record<string, any>
  currentValues?: Record<string, any>
  authorName?: string
  authorEmail?: string
  submittedAt: string
  status: 'pending' | 'approved' | 'rejected'
  reviewerNote?: string
}

export interface ChangeHistoryRecord {
  id: string
  schoolId: string
  schoolName: string
  city: string
  state: string
  sectionTitle: string
  action: 'approved' | 'rejected' | 'restored' | 'submitted'
  authorName: string
  reviewerName?: string
  reviewerNote?: string
  timestamp: string
  previousValues: Record<string, any>
  newValues: Record<string, any>
  summary: string
}

const PENDING_EDITS_KEY = 'gurukul_pending_edits'
const HISTORY_KEY = 'gurukul_approval_history'
const APPROVAL_EVENT = 'gurukul_approval_updated'

export function formatSubmittedAt(isoOrText: string): string {
  if (!isoOrText) return 'Recently'
  const parsed = Date.parse(isoOrText)
  if (isNaN(parsed)) return isoOrText
  return new Date(parsed).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getPendingEdits(): PendingEditItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(PENDING_EDITS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {}

  const defaults: PendingEditItem[] = [
    {
      id: 'edit-1',
      schoolId: '255',
      schoolName: 'Dhruv Global School',
      city: 'Pune',
      state: 'Maharashtra',
      entityType: 'Media & Photos',
      title: 'Updated Campus Gallery & YouTube Walkthrough',
      summary: 'Added 3 high-res laboratory photos and 1 campus drone video walkthrough.',
      payload: {
        photosCount: 11,
        videosCount: 1,
      },
      currentValues: {
        photosCount: 8,
        videosCount: 0,
      },
      authorName: 'Sanjana Prajapati',
      authorEmail: 'sanjana@gurukulgateway.com',
      submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      status: 'pending',
    },
    {
      id: 'edit-2',
      schoolId: 'welham-girls-school-dehradun',
      schoolName: "Welham Girls' School",
      city: 'Dehradun',
      state: 'Uttarakhand',
      entityType: 'Admission Important Dates',
      title: 'Basic Info & Address Update',
      summary: 'Updated Application Deadline to 30 Nov 2026 and Entrance Assessment to 15 Dec 2026 for session 2027-28.',
      payload: {
        name: "Welham Girls' School",
        city: 'Dehradun',
        state: 'Uttarakhand',
        session: '2027-28',
        applicationDeadline: '30 Nov 2026',
        entranceAssessmentDate: '15 Dec 2026',
        interviewSchedule: '20 Dec 2026',
        meritListDate: '05 Jan 2027',
      },
      currentValues: {
        name: "Welham Girls' School",
        city: 'Dehradun',
        state: 'Uttarakhand',
        session: '2026-27',
        applicationDeadline: '15 Nov 2026',
        entranceAssessmentDate: '01 Dec 2026',
        interviewSchedule: '10 Dec 2026',
        meritListDate: '20 Dec 2026',
      },
      authorName: 'Sanjana Prajapati',
      authorEmail: 'sanjana@gurukulgateway.com',
      submittedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      status: 'pending',
    },
  ]

  try {
    localStorage.setItem(PENDING_EDITS_KEY, JSON.stringify(defaults))
  } catch {}

  return defaults
}

export function submitOwnerEdit(
  schoolId: string | number,
  schoolName: string,
  entityType: PendingEditItem['entityType'],
  title: string,
  summary: string,
  payload: Record<string, any>,
  currentValues?: Record<string, any>,
  city?: string,
  state?: string,
  authorName?: string,
  authorEmail?: string
): PendingEditItem {
  const sid = String(schoolId || 'default')

  // Detect location if not provided
  let detectedCity = city || ''
  let detectedState = state || ''
  const lowerName = (schoolName || '').toLowerCase()
  if (!detectedCity) {
    if (lowerName.includes('welham') || lowerName.includes('doon') || lowerName.includes('woodstock')) {
      detectedCity = 'Dehradun'
      detectedState = 'Uttarakhand'
    } else if (lowerName.includes('dhruv')) {
      detectedCity = 'Pune'
      detectedState = 'Maharashtra'
    } else if (lowerName.includes('scindia')) {
      detectedCity = 'Gwalior'
      detectedState = 'Madhya Pradesh'
    } else if (lowerName.includes('mayo')) {
      detectedCity = 'Ajmer'
      detectedState = 'Rajasthan'
    } else {
      detectedCity = payload.city || 'Dehradun'
      detectedState = payload.state || 'Uttarakhand'
    }
  }

  const newEdit: PendingEditItem = {
    id: `edit-${Date.now()}`,
    schoolId: sid,
    schoolName: schoolName || 'Your School',
    city: detectedCity,
    state: detectedState,
    entityType,
    title,
    summary,
    payload,
    currentValues: currentValues || {},
    authorName: authorName || 'School Administrator',
    authorEmail: authorEmail || '',
    submittedAt: new Date().toISOString(),
    status: 'pending',
  }

  if (typeof window !== 'undefined') {
    try {
      const current = getPendingEdits()
      const updated = [newEdit, ...current]
      localStorage.setItem(PENDING_EDITS_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent(APPROVAL_EVENT, { detail: newEdit }))
    } catch {}
  }

  return newEdit
}

export function decidePendingEdit(
  editId: string,
  decision: 'approved' | 'rejected',
  reviewerNote = '',
  reviewerName = 'Super Admin'
) {
  if (typeof window === 'undefined') return
  try {
    const list = getPendingEdits()
    const target = list.find((e) => e.id === editId)
    if (!target) return

    target.status = decision
    if (reviewerNote) target.reviewerNote = reviewerNote

    // Add record to permanent Change History Audit Log
    addChangeHistoryRecord({
      schoolId: target.schoolId,
      schoolName: target.schoolName,
      city: target.city || 'Dehradun',
      state: target.state || 'Uttarakhand',
      sectionTitle: target.title || target.entityType,
      action: decision,
      authorName: target.authorName || 'School Administrator',
      reviewerName,
      reviewerNote,
      previousValues: target.currentValues || {},
      newValues: target.payload || {},
      summary: target.summary || `${decision.toUpperCase()} - ${target.title}`,
    })

    // If approved, apply changes to active school cache
    if (decision === 'approved') {
      try {
        if (target.entityType === 'Admission Important Dates' || target.payload.applicationDeadline) {
          localStorage.setItem(`school_admission_dates_${target.schoolId}`, JSON.stringify(target.payload))
          window.dispatchEvent(new CustomEvent('school_admission_dates_approved', { detail: { schoolId: target.schoolId, dates: target.payload } }))
        }
        if (target.entityType === 'Fee Structure' || target.payload.classFees) {
          if (target.payload.classFees && Array.isArray(target.payload.classFees)) {
            localStorage.setItem(`school_class_fees_${target.schoolId}`, JSON.stringify(target.payload.classFees))
            localStorage.setItem(`school_fees_status_${target.schoolId}`, 'approved')
            window.dispatchEvent(new CustomEvent('gurukul_school_fees_changed', { detail: { schoolId: target.schoolId, classFees: target.payload.classFees } }))
          }
        }
        const draftKey = `school_profile_draft_${target.schoolId}`
        const existing = JSON.parse(localStorage.getItem(draftKey) || '{}')
        localStorage.setItem(draftKey, JSON.stringify({ ...existing, ...target.payload }))
      } catch {}
    } else if (decision === 'rejected') {
      try {
        if (target.entityType === 'Fee Structure') {
          localStorage.setItem(`school_fees_status_${target.schoolId}`, 'rejected')
          window.dispatchEvent(new CustomEvent('gurukul_school_fees_changed', { detail: { schoolId: target.schoolId, status: 'rejected' } }))
        }
      } catch {}
    }

    localStorage.setItem(PENDING_EDITS_KEY, JSON.stringify(list))
    window.dispatchEvent(new CustomEvent(APPROVAL_EVENT, { detail: target }))
  } catch {}
}

export function getChangeHistory(schoolIdFilter?: string): ChangeHistoryRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (raw) {
      const parsed: ChangeHistoryRecord[] = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return schoolIdFilter ? parsed.filter((r) => String(r.schoolId) === String(schoolIdFilter)) : parsed
      }
    }
  } catch {}

  const defaults: ChangeHistoryRecord[] = [
    {
      id: 'hist-1',
      schoolId: 'welham-girls-school-dehradun',
      schoolName: "Welham Girls' School",
      city: 'Dehradun',
      state: 'Uttarakhand',
      sectionTitle: 'Annual Fee & Hostels Structure',
      action: 'approved',
      authorName: 'Sanjana Prajapati',
      reviewerName: 'Pradnya Panchal (Super Admin)',
      reviewerNote: 'Verified with official 2026 fee circular. Approved.',
      timestamp: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
      previousValues: {
        feeMin: 780000,
        feeMax: 890000,
        boardingType: 'Full Boarding',
      },
      newValues: {
        feeMin: 850000,
        feeMax: 980000,
        boardingType: 'Full Boarding (Residential)',
      },
      summary: 'Updated annual fee bracket from ₹7,80,000–₹8,90,000 to ₹8,50,000–₹9,80,000 for upcoming session.',
    },
    {
      id: 'hist-2',
      schoolId: '255',
      schoolName: 'Dhruv Global School',
      city: 'Pune',
      state: 'Maharashtra',
      sectionTitle: 'Principal Leadership & Bio',
      action: 'approved',
      authorName: 'Sanjana Prajapati',
      reviewerName: 'Super Admin',
      timestamp: new Date(Date.now() - 3600000 * 24 * 7).toISOString(),
      previousValues: {
        fullName: 'Mrs. Ritu Sharma',
        designation: 'Acting Principal',
      },
      newValues: {
        fullName: 'Sanjana Prajapati',
        designation: 'Principal & Academic Director',
      },
      summary: 'Updated school head of institution profile and credentials.',
    },
  ]

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(defaults))
  } catch {}

  return schoolIdFilter ? defaults.filter((r) => String(r.schoolId) === String(schoolIdFilter)) : defaults
}

export function addChangeHistoryRecord(
  item: Omit<ChangeHistoryRecord, 'id' | 'timestamp'>
): ChangeHistoryRecord {
  const record: ChangeHistoryRecord = {
    ...item,
    id: `hist-${Date.now()}`,
    timestamp: new Date().toISOString(),
  }

  if (typeof window !== 'undefined') {
    try {
      const current = getChangeHistory()
      const updated = [record, ...current]
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('gurukul_history_updated', { detail: record }))
    } catch {}
  }

  return record
}

export function restoreSchoolVersion(historyId: string): {
  success: boolean
  message: string
  restoredRecord?: ChangeHistoryRecord
} {
  if (typeof window === 'undefined') return { success: false, message: 'Window not available' }
  try {
    const list = getChangeHistory()
    const target = list.find((h) => h.id === historyId)
    if (!target) return { success: false, message: 'Historical record not found' }

    // Rollback the values in local drafts
    const draftKey = `school_profile_draft_${target.schoolId}`
    const existing = JSON.parse(localStorage.getItem(draftKey) || '{}')
    const restoredData = { ...existing, ...target.previousValues }
    localStorage.setItem(draftKey, JSON.stringify(restoredData))

    if (target.previousValues.applicationDeadline) {
      localStorage.setItem(`school_admission_dates_${target.schoolId}`, JSON.stringify(target.previousValues))
      window.dispatchEvent(new CustomEvent('school_admission_dates_approved', { detail: { schoolId: target.schoolId, dates: target.previousValues } }))
    }

    // Add restore event to history
    const restoreEntry = addChangeHistoryRecord({
      schoolId: target.schoolId,
      schoolName: target.schoolName,
      city: target.city,
      state: target.state,
      sectionTitle: `Restored: ${target.sectionTitle}`,
      action: 'restored',
      authorName: 'Super Admin',
      reviewerName: 'Pradnya Panchal',
      reviewerNote: `Restored to state prior to ${new Date(target.timestamp).toLocaleDateString('en-IN')}`,
      previousValues: target.newValues,
      newValues: target.previousValues,
      summary: `Restored previous values for ${target.sectionTitle}. Live profile updated.`,
    })

    window.dispatchEvent(new Event('gurukul_approval_updated'))
    return {
      success: true,
      message: `Successfully restored "${target.schoolName}" to version prior to ${new Date(target.timestamp).toLocaleDateString('en-IN')}`,
      restoredRecord: restoreEntry,
    }
  } catch (e) {
    return { success: false, message: e instanceof Error ? e.message : 'Restore operation failed' }
  }
}
