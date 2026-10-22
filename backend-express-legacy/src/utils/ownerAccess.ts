import type { Types } from 'mongoose'
import { SchoolRegistration } from '../models/SchoolRegistration'

/** A school owner may sign in only once an admin has approved their registration.
 *  Returns the message to show when they may not, or null when they may. Owners with no registration at all (older accounts) are not blocked. */
export async function ownerAccessBlock(ownerId: Types.ObjectId | string): Promise<string | null> {
  const regs = await SchoolRegistration.find({ ownerId }).sort({ createdAt: -1 }).select('status reviewNote')
  if (regs.length === 0 || regs.some((r) => r.status === 'approved')) return null
  const latest = regs[0]
  const note = latest?.reviewNote ? ` Reason: ${latest.reviewNote}` : ''
  switch (latest?.status) {
    case 'rejected': return `Your school registration was not approved.${note} Please contact support if you think this is a mistake.`
    case 'suspended': return `Your school account has been suspended.${note} Please contact support.`
    case 'info_requested': return `The admin needs more information about your registration.${note} Check your email, or contact support.`
    default: return 'Your registration is pending admin approval. We will email you as soon as it is approved, then you can sign in here.'
  }
}
