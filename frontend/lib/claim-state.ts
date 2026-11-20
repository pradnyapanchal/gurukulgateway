export type SchoolClaimStatus = 'unclaimed' | 'claim_pending' | 'claimed'

export interface SectionVerificationState {
  header: boolean
  about: boolean
  fees: boolean
  admissions: boolean
  facilities: boolean
  contact: boolean
}

const DEFAULT_VERIFIED_SECTIONS: SectionVerificationState = {
  header: true,
  about: true,
  fees: true,
  admissions: true,
  facilities: true,
  contact: true,
}

const DEFAULT_UNVERIFIED_SECTIONS: SectionVerificationState = {
  header: false,
  about: false,
  fees: false,
  admissions: false,
  facilities: false,
  contact: false,
}

export function getSchoolClaimState(school: {
  id?: string | number
  slug?: string
  claimed?: boolean
  claimStatus?: string
  verified?: boolean
  name?: string
}): SchoolClaimStatus {
  if (typeof window === 'undefined') {
    if (school.claimed || school.claimStatus === 'claimed') return 'claimed'
    if (school.claimStatus === 'pending' || school.claimStatus === 'claim_pending') return 'claim_pending'
    if (school.verified) return 'claimed'
    return 'unclaimed'
  }

  const keys = [
    school.slug,
    school.id ? String(school.id) : null,
    school.name ? school.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : null,
  ].filter(Boolean) as string[]

  for (const k of keys) {
    const localClaim = localStorage.getItem(`gg_school_claim_status_${k}`)
    if (localClaim === 'claimed' || localClaim === 'claim_pending' || localClaim === 'unclaimed') {
      return localClaim as SchoolClaimStatus
    }
  }

  // Check manual verification toggle
  for (const k of keys) {
    const localVer = localStorage.getItem(`gg_school_verified_${k}`)
    if (localVer === 'true') return 'claimed'
  }

  if (school.claimed || school.claimStatus === 'claimed') return 'claimed'
  if (school.claimStatus === 'pending' || school.claimStatus === 'claim_pending') return 'claim_pending'
  if (school.verified) return 'claimed'

  return 'unclaimed'
}

export function getSchoolSectionVerifications(school: {
  id?: string | number
  slug?: string
  name?: string
  claimed?: boolean
  verified?: boolean
}): SectionVerificationState {
  const claimState = getSchoolClaimState(school)
  if (claimState !== 'claimed') {
    return { ...DEFAULT_UNVERIFIED_SECTIONS }
  }

  if (typeof window === 'undefined') {
    return { ...DEFAULT_VERIFIED_SECTIONS }
  }

  const key = school.slug || String(school.id || '')
  try {
    const raw = localStorage.getItem(`gg_school_sections_verified_${key}`)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        header: parsed.header !== false,
        about: parsed.about !== false,
        fees: parsed.fees !== false,
        admissions: parsed.admissions !== false,
        facilities: parsed.facilities !== false,
        contact: parsed.contact !== false,
      }
    }
  } catch {}

  return { ...DEFAULT_VERIFIED_SECTIONS }
}

export function setSchoolSectionVerification(
  schoolIdOrSlug: string | number,
  section: keyof SectionVerificationState,
  isVerified: boolean,
  updatedBy: string = 'Super Admin'
) {
  if (typeof window === 'undefined') return
  const key = String(schoolIdOrSlug)
  const current = getSchoolSectionVerifications({ id: key })
  const next = { ...current, [section]: isVerified }

  localStorage.setItem(`gg_school_sections_verified_${key}`, JSON.stringify(next))

  // Record audit log entry
  try {
    const auditLogs = JSON.parse(localStorage.getItem('gurukul_audit_history_v2') || '[]')
    auditLogs.unshift({
      id: `audit-${Date.now()}`,
      action: isVerified ? 'SECTION_VERIFIED' : 'SECTION_UNVERIFIED',
      schoolId: key,
      details: `${updatedBy} toggled section "${section}" to ${isVerified ? 'Verified' : 'Unverified'}.`,
      actor: updatedBy,
      timestamp: new Date().toISOString(),
    })
    localStorage.setItem('gurukul_audit_history_v2', JSON.stringify(auditLogs.slice(0, 100)))
  } catch {}

  window.dispatchEvent(new CustomEvent('gg_school_verification_changed', { detail: { key, sections: next } }))
}

export function setSchoolClaimState(
  schoolIdOrSlug: string | number,
  status: SchoolClaimStatus,
  schoolName: string = '',
  actor: string = 'Super Admin'
) {
  if (typeof window === 'undefined') return
  const key = String(schoolIdOrSlug)
  localStorage.setItem(`gg_school_claim_status_${key}`, status)

  if (status === 'claimed') {
    localStorage.setItem(`gg_school_verified_${key}`, 'true')
    localStorage.setItem(`gg_school_sections_verified_${key}`, JSON.stringify(DEFAULT_VERIFIED_SECTIONS))
  } else if (status === 'unclaimed') {
    localStorage.setItem(`gg_school_verified_${key}`, 'false')
    localStorage.setItem(`gg_school_sections_verified_${key}`, JSON.stringify(DEFAULT_UNVERIFIED_SECTIONS))
  }

  // Audit log
  try {
    const auditLogs = JSON.parse(localStorage.getItem('gurukul_audit_history_v2') || '[]')
    auditLogs.unshift({
      id: `audit-${Date.now()}`,
      action: `CLAIM_STATE_${status.toUpperCase()}`,
      schoolId: key,
      schoolName: schoolName || key,
      details: `${actor} updated institution claim state to "${status}". ${
        status === 'claimed'
          ? 'Dashboard access granted and all 6 profile sections (header, about, fees, admissions, facilities, contact) marked Verified.'
          : ''
      }`,
      actor,
      timestamp: new Date().toISOString(),
    })
    localStorage.setItem('gurukul_audit_history_v2', JSON.stringify(auditLogs.slice(0, 100)))
  } catch {}

  window.dispatchEvent(new CustomEvent('gg_school_verification_changed', { detail: { key, status } }))
}
