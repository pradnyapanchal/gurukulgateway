'use client'

export interface PendingEditItem {
  id: string
  schoolId: string
  schoolName: string
  entityType: 'Media & Photos' | 'Profile Details' | 'Board Results' | 'Fee Structure' | 'School Registration' | 'Space Customization'
  title: string
  summary: string
  payload: Record<string, any>
  submittedAt: string
  status: 'pending' | 'approved' | 'rejected'
  reviewerNote?: string
}

const PENDING_EDITS_KEY = 'gurukul_pending_edits'
const APPROVAL_EVENT = 'gurukul_approval_updated'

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
      submittedAt: 'Today at ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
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
    submittedAt: 'Today at ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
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
    target.reviewerNote = reviewerNote

    // If approved, apply the payload to live school storage
    if (decision === 'approved' && target.payload) {
      if (target.entityType === 'Media & Photos') {
        localStorage.setItem(`school_media_${target.schoolId}`, JSON.stringify(target.payload))
      } else if (target.entityType === 'Board Results') {
        localStorage.setItem(`school_results_config_${target.schoolId}`, JSON.stringify(target.payload))
      } else {
        localStorage.setItem(`school_profile_edits_${target.schoolId}`, JSON.stringify(target.payload))
      }
    }

    localStorage.setItem(PENDING_EDITS_KEY, JSON.stringify(list))
    window.dispatchEvent(new CustomEvent(APPROVAL_EVENT, { detail: { editId, decision, reviewerNote } }))
  } catch {}
}
