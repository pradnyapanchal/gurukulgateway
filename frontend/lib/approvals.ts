'use client'

export interface PendingEditItem {
  id: string
  schoolId: string
  schoolName: string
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
  submittedAt: string
  status: 'pending' | 'approved' | 'rejected'
  reviewerNote?: string
}

const PENDING_EDITS_KEY = 'gurukul_pending_edits'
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
      if (Array.isArray(parsed)) return parsed
    }
  } catch {}
  return [
    {
      id: 'edit-1',
      schoolId: '255',
      schoolName: 'Dhruv Global School',
      entityType: 'Media & Photos',
      title: 'Updated Campus Gallery & YouTube Walkthrough',
      summary: 'Added 3 high-res laboratory photos and 1 campus drone video walkthrough.',
      payload: {
        photosCount: 3,
        videosCount: 1,
      },
      submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      status: 'pending',
    },
    {
      id: 'edit-2',
      schoolId: 'welham-girls-school-dehradun',
      schoolName: 'Welham Girls School',
      entityType: 'Admission Important Dates',
      title: 'Admission Important Dates & Entrance Schedule Update',
      summary: 'Updated Application Deadline to 30 Nov 2026 and Entrance Assessment to 15 Dec 2026 for session 2027-28.',
      payload: {
        session: '2027-28',
        applicationDeadline: '30 Nov 2026',
        entranceAssessmentDate: '15 Dec 2026',
        interviewSchedule: '20 Dec 2026',
        meritListDate: '05 Jan 2027',
      },
      submittedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      status: 'pending',
    },
  ]
}

export function submitOwnerEdit(
  schoolId: string | number,
  schoolName: string,
  entityType: PendingEditItem['entityType'],
  title: string,
  summary: string,
  payload: Record<string, any>
): PendingEditItem {
  const sid = String(schoolId || 'default')
  const newEdit: PendingEditItem = {
    id: `edit-${Date.now()}`,
    schoolId: sid,
    schoolName: schoolName || 'Your School',
    entityType,
    title,
    summary,
    payload,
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
  reviewerNote = ''
) {
  if (typeof window === 'undefined') return
  try {
    const list = getPendingEdits()
    const target = list.find((e) => e.id === editId)
    if (!target) return

    target.status = decision
    if (reviewerNote) target.reviewerNote = reviewerNote

    // If it's an Admission Important Dates approval, apply to school_admission_dates_<schoolId>
    if (decision === 'approved' && target.entityType === 'Admission Important Dates') {
      try {
        localStorage.setItem(`school_admission_dates_${target.schoolId}`, JSON.stringify(target.payload))
        window.dispatchEvent(new CustomEvent('school_admission_dates_approved', { detail: { schoolId: target.schoolId, dates: target.payload } }))
      } catch {}
    }

    localStorage.setItem(PENDING_EDITS_KEY, JSON.stringify(list))
    window.dispatchEvent(new CustomEvent(APPROVAL_EVENT, { detail: target }))
  } catch {}
}
