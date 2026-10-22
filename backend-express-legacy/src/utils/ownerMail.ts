import { env } from '../config/env'
import { User } from '../models/User'
import { sendMail } from './mailer'
import { notify, notifyAdmins } from './notify'

interface RegLike { schoolName: string; ownerName: string; city: string; state: string; schoolType: string; ownerId: unknown; reviewNote?: string | null | undefined }

/** Sends one email and reports whether it worked. Never throws: a mail outage must not undo a registration or an admin decision. */
async function trySend(to: string, subject: string, text: string): Promise<boolean> {
  try { await sendMail(to, subject, text); return true } catch (e) { console.error(`Email to ${to} failed:`, e); return false }
}

/** After sign-up: tells the owner the request is pending, and tells the admin(s) there is something to review. */
export async function notifyRegistrationReceived(reg: RegLike, ownerEmail: string) {
  await trySend(ownerEmail, 'We received your school registration',
    `Hello ${reg.ownerName},\n\nThank you for registering ${reg.schoolName} on GurukulGateway.\n\nYour request is PENDING. Our team will review it, and we will email you at this address as soon as it is approved. After approval you can sign in to your owner panel with this email and the password you chose.\n\nYou do not need to do anything else.\n\n- GurukulGateway`)
  const admins = env.ADMIN_NOTIFY_EMAIL
    ? env.ADMIN_NOTIFY_EMAIL.split(',').map((e) => e.trim()).filter(Boolean)
    : (await User.find({ role: 'admin', status: 'active' }).select('email')).map((u) => u.email)
  await Promise.all(admins.map((to) => trySend(to, `New school registration: ${reg.schoolName}`,
    `${reg.ownerName} registered "${reg.schoolName}" (${reg.schoolType}, ${reg.city}, ${reg.state}).\nThe email address was verified with a one-time code.\n\nReview it (approve, reject or keep pending):\n${env.FRONTEND_URL}/admin/school-registrations`)))
}

export type Decision = 'approved' | 'rejected' | 'suspended' | 'info_requested' | 'pending'

/** Emails the owner about the admin's decision. Returns true when the email was handed to the mail provider. */
export async function notifyOwnerDecision(reg: RegLike, decision: Decision): Promise<boolean> {
  const owner = await User.findById(reg.ownerId).select('email')
  if (!owner) return false
  const note = reg.reviewNote ? `\n\nNote from the admin: ${reg.reviewNote}` : ''
  const bodies: Record<Decision, [string, string]> = {
    approved: [`Your school ${reg.schoolName} is approved`,
      `Good news, ${reg.ownerName}!\n\n${reg.schoolName} has been approved on GurukulGateway.\n\nYou can now sign in to your owner panel with your registered email (${owner.email}) and the password you chose while registering:\n${env.FRONTEND_URL}/owner/login\n\nFrom the panel you can follow your registration and update your school profile.\n\n- GurukulGateway`],
    rejected: [`Update on your school registration`, `Hello ${reg.ownerName},\n\nWe could not approve the registration of ${reg.schoolName}.${note}\n\nIf you think this is a mistake, please reply to this email or contact our support team.\n\n- GurukulGateway`],
    suspended: [`Your school account was suspended`, `Hello ${reg.ownerName},\n\nThe account for ${reg.schoolName} has been suspended and the school is no longer listed.${note}\n\nPlease contact our support team to resolve this.\n\n- GurukulGateway`],
    info_requested: [`We need more information about ${reg.schoolName}`, `Hello ${reg.ownerName},\n\nBefore we can approve ${reg.schoolName}, we need some more information.${note}\n\nPlease reply to this email with the details.\n\n- GurukulGateway`],
    pending: [`Your registration is pending`, `Hello ${reg.ownerName},\n\nThe registration of ${reg.schoolName} is still pending review.${note}\n\nWe will email you as soon as there is a decision.\n\n- GurukulGateway`],
  }
  const [subject, text] = bodies[decision]
  return trySend(owner.email, subject, text)
}

/* ---------------- school listings (owner panel) ---------------- */
interface ListingLike { name: string; branchName?: string | null | undefined; city: string; state: string; type: string; id: number; ownerId?: unknown; email?: string | null | undefined; reviewNote?: string | null | undefined }
const label = (s: ListingLike) => `${s.name}${s.branchName ? ` (${s.branchName})` : ''}, ${s.city}`

/** Admin addresses: ADMIN_NOTIFY_EMAIL (comma separated) or every active admin account. */
async function adminEmails(): Promise<string[]> {
  if (env.ADMIN_NOTIFY_EMAIL) return env.ADMIN_NOTIFY_EMAIL.split(',').map((e) => e.trim()).filter(Boolean)
  return (await User.find({ role: 'admin', status: 'active' }).select('email')).map((u) => u.email)
}
/** Owner account email plus the school's own registered email (deduplicated). */
async function ownerRecipients(s: ListingLike): Promise<string[]> {
  const owner = await User.findById(s.ownerId).select('email')
  return [...new Set([owner?.email, s.email].filter((e): e is string => Boolean(e && /^\S+@\S+\.\S+$/.test(e))).map((e) => e.toLowerCase()))]
}
const sendAll = (to: string[], subject: string, text: string) => Promise.all(to.map((a) => trySend(a, subject, text)))

/** Owner built a new school or branch (draft): admin inbox, owner and school email, plus in-app messages. */
export async function notifySchoolBuilt(s: ListingLike) {
  await Promise.all([
    adminEmails().then((to) => sendAll(to, `School building started: ${label(s)}`, `An owner created a new ${s.type} listing.\n\nSchool: ${label(s)}, ${s.state}\nStatus: DRAFT (not public yet).\n\nYou will get another email when it is submitted.`)),
    ownerRecipients(s).then((to) => sendAll(to, `${label(s)} was created as a draft`, `Your school ${label(s)} was created on GurukulGateway.\n\nNext: verify your email and phone, complete the profile, then submit it for review:\n${env.FRONTEND_URL}/owner/dashboard\n\n- GurukulGateway`)),
    notify(s.ownerId as string, 'school.built', 'School created', `${label(s)} is saved as a draft. Verify it, then submit for review.`, '/owner/dashboard'),
    notifyAdmins('school.built', 'New school being built', label(s), '/admin/submissions'),
  ])
}

/** Owner verified email or phone with a one-time code. */
export async function notifyVerified(s: ListingLike, what: string) {
  await Promise.all([
    notify(s.ownerId as string, 'school.verified', `${what} verified`, label(s), '/owner/dashboard'),
    ownerRecipients(s).then((to) => sendAll(to, `${what} verified for ${label(s)}`, `${what} was verified for ${label(s)}. Once email and phone are both verified and the profile is complete you can submit it for review.\n\n- GurukulGateway`)),
  ])
}

/** Owner submitted the profile for approval. */
export async function notifyProfileSubmitted(s: ListingLike) {
  await Promise.all([
    adminEmails().then((to) => sendAll(to, `Profile submitted for review: ${label(s)}`, `A school profile was submitted for approval.\n\nSchool: ${label(s)}, ${s.state}\nType: ${s.type}\nContact verification: email and phone verified.\n\nReview it:\n${env.FRONTEND_URL}/admin/submissions`)),
    ownerRecipients(s).then((to) => sendAll(to, `We received ${s.name} for review`, `Your school profile ${label(s)} was submitted. It stays hidden from parents until an admin approves it. We will email you with the decision.\n\n- GurukulGateway`)),
    notify(s.ownerId as string, 'school.submitted', 'Submitted for review', `${label(s)} is waiting for the admin.`, '/owner/dashboard'),
    notifyAdmins('school.submitted', 'Profile waiting for review', label(s), '/admin/submissions'),
  ])
}

/** Admin decision on a submitted listing: approved, rejected, or "needs more information". */
export async function notifyListingDecision(s: ListingLike, decision: 'approved' | 'rejected' | 'info_requested'): Promise<boolean> {
  const to = await ownerRecipients(s)
  const note = s.reviewNote ? `\n\nNote from the admin: ${s.reviewNote}` : ''
  const T = {
    approved: ['School approved', `${label(s)} is now live`, `Good news! ${label(s)} is approved and visible to parents.${note}\n\nManage it here: ${env.FRONTEND_URL}/owner/dashboard\n\n- GurukulGateway`],
    rejected: ['Changes needed', `Changes needed for ${label(s)}`, `We could not approve ${label(s)} yet.${note}\n\nEdit the profile and submit it again: ${env.FRONTEND_URL}/owner/dashboard\n\n- GurukulGateway`],
    info_requested: ['More information needed', `More information needed for ${label(s)}`, `Before we can approve ${label(s)} we need more information.${note}\n\nUpdate the profile and submit it again: ${env.FRONTEND_URL}/owner/dashboard\n\n- GurukulGateway`],
  }[decision]
  await Promise.all([
    sendAll(to, T[1], T[2]),
    notify(s.ownerId as string, `school.${decision}`, T[0], `${label(s)}${s.reviewNote ? `: ${s.reviewNote}` : ''}`, '/owner/dashboard'),
  ])
  return to.length > 0
}

/** Owner uploaded a photo: the admin has something in the photo queue. */
export async function notifyPhotoSubmitted(s: ListingLike, role: string) {
  await Promise.all([
    adminEmails().then((to) => sendAll(to, `Photo waiting for approval: ${label(s)}`, `A ${role} photo was uploaded for ${label(s)}.\n\nReview it:\n${env.FRONTEND_URL}/admin/photos`)),
    notifyAdmins('photo.submitted', 'Photo waiting for approval', `${role} · ${label(s)}`, '/admin/photos'),
  ])
}

/** Admin approved or rejected a photo. */
export async function notifyPhotoDecision(s: ListingLike, role: string, decision: 'approved' | 'rejected', note?: string) {
  const to = await ownerRecipients(s)
  const ok = decision === 'approved'
  await Promise.all([
    sendAll(to, `Your ${role} photo was ${decision}`, `The ${role} photo for ${label(s)} was ${decision}.${note ? `\n\nNote from the admin: ${note}` : ''}\n\n${env.FRONTEND_URL}/owner/dashboard\n\n- GurukulGateway`),
    notify(s.ownerId as string, ok ? 'photo.approved' : 'photo.rejected', `Photo ${decision}`, `${role} · ${label(s)}${note ? `: ${note}` : ''}`, '/owner/dashboard'),
  ])
}

/** One-time code for the demo contact check, emailed to the owner's registered address. */
export async function sendVerifyCode(s: ListingLike, channel: 'email', code: string) {
  const to = await ownerRecipients(s)
  await sendAll(to, `Your verification code for ${label(s)}`, `Your ${channel} verification code is ${code}. It is valid for 10 minutes.\n\n- GurukulGateway`)
}
