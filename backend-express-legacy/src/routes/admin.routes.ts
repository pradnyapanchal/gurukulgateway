import { Router, type Request } from 'express'
import { Types } from 'mongoose'
import { requireAdmin } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { AuditLog } from '../models/AuditLog'
import { Counter } from '../models/Counter'
import { REGISTRATION_STATUSES, SchoolRegistration } from '../models/SchoolRegistration'
import { School } from '../models/School'
import { ROLES, User } from '../models/User'
import { AppError } from '../utils/AppError'
import { audit } from '../utils/audit'
import { notifyListingDecision, notifyOwnerDecision } from '../utils/ownerMail'
import { revokeAllSessions } from '../utils/auth'
import { slugFor } from '../utils/schoolHelpers'
import { adminUserPatch, listingReviewBody, photoReviewBody, optionalReasonBody, reasonBody, schoolStatusBody } from '../validators/auth.validator'

import { z } from 'zod'
import { Institution } from '../models/Institution'
import { Photo } from '../models/Photo'
import { addPhoto, applyApproved, removePhoto } from '../utils/photoService'
import { notifyPhotoDecision } from '../utils/ownerMail'
import { createSchoolSchema } from '../validators/school.validator'
const router = Router()
router.use(...requireAdmin) // every admin API needs a signed-in admin, checked on the server

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const page = (req: Request) => ({ page: Math.max(1, Number(req.query['page']) || 1), limit: Math.min(100, Math.max(1, Number(req.query['limit']) || 20)) })
const oid = (v: unknown) => { if (!Types.ObjectId.isValid(String(v))) throw new AppError(400, 'Invalid id'); return String(v) }
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined)

/** Counts per day for the last 7 days (UTC), zero-filled, from real createdAt dates. */
async function last7Days(model: typeof User | typeof SchoolRegistration) {
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86_400_000).toISOString().slice(0, 10))
  const since = new Date(`${days[0]}T00:00:00.000Z`)
  const rows = await (model as typeof User).aggregate<{ _id: string; n: number }>([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } }, n: { $sum: 1 } } },
  ])
  const byDay = new Map(rows.map((r) => [r._id, r.n]))
  return { days, counts: days.map((d) => byDay.get(d) ?? 0) }
}

router.get('/stats', async (_req, res) => {
  const [users, schools, pending, approved, rejected, suspended, recentUsers, recentRegistrations, userTrend, regTrend, approvedRegs] = await Promise.all([
    User.countDocuments({ status: { $ne: 'deleted' } }),
    School.countDocuments(),
    SchoolRegistration.countDocuments({ status: 'pending' }),
    School.countDocuments({ status: 'approved' }),
    SchoolRegistration.countDocuments({ status: 'rejected' }),
    SchoolRegistration.countDocuments({ status: 'suspended' }),
    User.find({ status: { $ne: 'deleted' } }).sort({ createdAt: -1 }).limit(5),
    SchoolRegistration.find().sort({ createdAt: -1 }).limit(5),
    last7Days(User),
    last7Days(SchoolRegistration),
    SchoolRegistration.countDocuments({ status: 'approved' }),
  ])
  res.json({ success: true, data: { users, schools, pendingRegistrations: pending, approvedSchools: approved, rejectedRegistrations: rejected, suspendedRegistrations: suspended, approvedRegistrations: approvedRegs, recentUsers, recentRegistrations, trend: { days: userTrend.days, users: userTrend.counts, registrations: regTrend.counts } } })
})

/* ---------------- users ---------------- */
router.get('/users', async (req, res) => {
  const { page: p, limit } = page(req)
  const filter: Record<string, unknown> = {}
  const q = str(req.query['q']); if (q) { const rx = new RegExp(esc(q), 'i'); filter['$or'] = [{ firstName: rx }, { lastName: rx }, { email: rx }] }
  const role = str(req.query['role']); if (role && (ROLES as readonly string[]).includes(role)) filter['role'] = role
  const status = str(req.query['status']); if (status) filter['status'] = status
  const [items, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip((p - 1) * limit).limit(limit), User.countDocuments(filter)])
  res.json({ success: true, data: items, meta: { total, page: p, limit, pages: Math.max(1, Math.ceil(total / limit)) } })
})

router.get('/users/:id', async (req, res) => {
  const user = await User.findById(oid(req.params['id']))
  if (!user) throw new AppError(404, 'User not found')
  res.json({ success: true, data: user })
})

/** Never lets the last active admin be suspended or removed. */
async function guardLastAdmin(target: InstanceType<typeof User>) {
  if (target.role === 'admin' && target.status === 'active' && (await User.countDocuments({ role: 'admin', status: 'active' })) <= 1) {
    throw new AppError(409, 'You cannot remove or suspend the last active administrator')
  }
}

router.patch('/users/:id', validateBody(adminUserPatch), async (req, res) => {
  const user = await User.findById(oid(req.params['id']))
  if (!user) throw new AppError(404, 'User not found')
  if (req.body.status === 'suspended') {
    if (String(user._id) === String(req.user?._id)) throw new AppError(409, 'You cannot suspend your own account')
    await guardLastAdmin(user)
  }
  user.set(req.body)
  await user.save()
  if (user.status !== 'active') await revokeAllSessions(user._id)
  await audit(req, 'user.update', 'User', user._id, { fields: Object.keys(req.body) })
  res.json({ success: true, data: user })
})

/** Soft delete: the record stays for audit; the account can no longer sign in. */
router.delete('/users/:id', async (req, res) => {
  const user = await User.findById(oid(req.params['id']))
  if (!user) throw new AppError(404, 'User not found')
  if (String(user._id) === String(req.user?._id)) throw new AppError(409, 'You cannot delete your own account')
  await guardLastAdmin(user)
  user.status = 'deleted'
  await user.save()
  await revokeAllSessions(user._id)
  await audit(req, 'user.delete', 'User', user._id)
  res.json({ success: true, data: user })
})

router.post('/users/:id/revoke-sessions', async (req, res) => {
  const id = oid(req.params['id'])
  await revokeAllSessions(id)
  await audit(req, 'user.revoke_sessions', 'User', id)
  res.json({ success: true })
})

/* ---------------- schools ---------------- */
router.get('/schools', async (req, res) => {
  const { page: p, limit } = page(req)
  const filter: Record<string, unknown> = {}
  const q = str(req.query['q']); if (q) { const rx = new RegExp(esc(q), 'i'); filter['$or'] = [{ name: rx }, { city: rx }] }
  const status = str(req.query['status']); if (status) filter['status'] = status
  const [items, total] = await Promise.all([
    School.find(filter).select('id slug name city state type status verified ownerId createdAt partner pinRecommended admissionsOpen image feeMin feeMax branchName').sort({ createdAt: -1, id: 1 }).skip((p - 1) * limit).limit(limit),
    School.countDocuments(filter),
  ])
  res.json({ success: true, data: items, meta: { total, page: p, limit, pages: Math.max(1, Math.ceil(total / limit)) } })
})

router.patch('/schools/:id/status', validateBody(schoolStatusBody), async (req, res) => {
  const school = await School.findOne({ id: Number(req.params['id']) })
  if (!school) throw new AppError(404, 'School not found')
  school.status = req.body.status
  await school.save()
  await audit(req, 'school.status', 'School', school.id, { status: school.status })
  res.json({ success: true, data: school })
})

/* ---------------- school listings submitted by owners ---------------- */
router.get('/submissions', async (_req, res) => {
  const items = await School.find({ status: 'pending' }).sort({ submittedAt: 1 })
  res.json({ success: true, data: items })
})

router.post('/schools/:id/review', validateBody(listingReviewBody), async (req, res) => {
  const school = await School.findOne({ id: Number(req.params['id']), status: 'pending' })
  if (!school) throw new AppError(404, 'No pending submission for this school')
  school.status = req.body.decision; school.reviewNote = req.body.note ?? ''
  if (req.body.decision === 'approved' && school.verification?.emailVerifiedAt) school.verified = true // verified badge once the contact check passed and the admin approves
  await school.save()
  await audit(req, `school.review.${req.body.decision}`, 'School', school.id, { note: req.body.note })
  const emailSent = await notifyListingDecision(school, req.body.decision)
  res.json({ success: true, data: school, emailSent })
})

/* ---------------- full school CRUD (admin can create, edit and delete any school) ---------------- */
const STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived'] as const
const adminExtras = { status: z.enum(STATUSES).optional(), verified: z.boolean().optional(), partner: z.boolean().optional(), pinRecommended: z.boolean().optional(), ownerId: z.string().optional(), branchName: z.string().trim().max(100).optional(), isMainCampus: z.boolean().optional(), logo: z.string().trim().max(500).optional(), reviewNote: z.string().trim().max(500).optional(), udiseCode: z.string().trim().regex(/^\d{11}$/, 'UDISE code must be 11 digits').optional(), verificationLevel: z.enum(['none', 'contact', 'official']).optional() }
const adminCreate = createSchoolSchema.extend(adminExtras)
const adminPatch = createSchoolSchema.partial().extend(adminExtras).refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field' })
const sch = async (id: unknown) => { const x = await School.findOne({ id: Number(id) }); if (!x) throw new AppError(404, 'School not found'); return x }

function applyAdmin(school: InstanceType<typeof School>, body: Record<string, unknown>) {
  const { udiseCode, verificationLevel, ownerId, ...rest } = body as Record<string, any>
  if (ownerId) school.set('ownerId', oid(ownerId))
  if (udiseCode !== undefined) school.set('verification.udiseCode', udiseCode)
  if (verificationLevel) school.set('verification.level', verificationLevel)
  school.set(rest)
}

router.get('/schools/:id', async (req, res) => {
  const school = await sch(req.params['id'])
  const owner = school.ownerId ? await User.findById(school.ownerId).select('firstName lastName email phone') : null
  res.json({ success: true, data: school, owner })
})
router.post('/schools', validateBody(adminCreate), async (req, res) => {
  const id = await Counter.next('school')
  const b = req.body as Record<string, any>
  const school = new School({ name: b['name'], city: b['city'], state: b['state'], type: b['type'], classes: b['classes'], id, status: b['status'] ?? 'approved', slug: b['slug'] ?? await uniqueSlug(b['name'], b['area'] ?? '', b['city']) })
  applyAdmin(school, b)
  await school.save()
  await audit(req, 'admin.school.create', 'School', school.id, { name: school.name })
  res.status(201).json({ success: true, data: school })
})
router.put('/schools/:id', validateBody(adminPatch), async (req, res) => {
  const school = await sch(req.params['id'])
  const before = school.status
  applyAdmin(school, req.body)
  await school.save()
  await audit(req, 'admin.school.update', 'School', school.id, { fields: Object.keys(req.body), statusFrom: before })
  res.json({ success: true, data: school })
})
router.delete('/schools/:id', async (req, res) => {
  const school = await sch(req.params['id'])
  for (const p of await Photo.find({ schoolId: school.id })) await removePhoto(p)
  await school.deleteOne()
  await audit(req, 'admin.school.delete', 'School', school.id, { name: school.name })
  res.json({ success: true })
})

/* ---------------- home page sections (placement): Featured uses `partner`, Recommended pins first ---------------- */
router.patch('/schools/:id/placement', validateBody(z.object({ featured: z.boolean().optional(), recommended: z.boolean().optional() })), async (req, res) => {
  const school = await sch(req.params['id'])
  if (req.body.featured !== undefined) school.partner = req.body.featured
  if (req.body.recommended !== undefined) school.pinRecommended = req.body.recommended
  await school.save()
  await audit(req, 'admin.school.placement', 'School', school.id, req.body)
  res.json({ success: true, data: { partner: school.partner, pinRecommended: school.pinRecommended } })
})

/* ---------------- photos: upload for any school, review queue ---------------- */
const adminPhotoBody = z.object({ role: z.enum(['logo', 'cover', 'gallery']), fileName: z.string().trim().min(1).max(120), data: z.string().min(20), caption: z.string().trim().max(200).optional(), category: z.enum(['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium', 'Safety', 'Activities', 'Other']).optional() })
router.get('/schools/:id/photos', async (req, res) => res.json({ success: true, data: await Photo.find({ schoolId: Number(req.params['id']) }).sort({ createdAt: -1 }) }))
router.post('/schools/:id/photos', validateBody(adminPhotoBody), async (req, res) => {
  const school = await sch(req.params['id'])
  const photo = await addPhoto(school.id, req.user!._id, req.body, true) // admin uploads go live at once
  await audit(req, 'admin.photo.upload', 'Photo', photo.id, { schoolId: school.id })
  res.status(201).json({ success: true, data: photo })
})
router.get('/photos', async (req, res) => {
  const status = str(req.query['status']) ?? 'pending'
  const items = await Photo.find({ status }).sort({ createdAt: 1 }).limit(100)
  const schools = await School.find({ id: { $in: items.map((p) => p.schoolId) } }).select('id name branchName city')
  const by = new Map(schools.map((x) => [x.id, x]))
  res.json({ success: true, data: items.map((p) => ({ ...p.toJSON(), school: by.get(p.schoolId) ? { name: by.get(p.schoolId)!.name, branchName: by.get(p.schoolId)!.branchName, city: by.get(p.schoolId)!.city } : null })) })
})
router.post('/photos/:id/review', validateBody(photoReviewBody), async (req, res) => {
  const photo = await Photo.findOne({ id: Number(req.params['id']) })
  if (!photo) throw new AppError(404, 'Photo not found')
  const school = await School.findOne({ id: photo.schoolId })
  photo.status = req.body.decision; photo.reviewNote = req.body.note ?? ''; photo.reviewedAt = new Date()
  await photo.save()
  if (req.body.decision === 'approved') await applyApproved(photo.id)
  await audit(req, `photo.${req.body.decision}`, 'Photo', photo.id, { note: req.body.note })
  if (school && photo.ownerId) void notifyPhotoDecision(school, photo.role ?? 'gallery', req.body.decision, req.body.note)
  res.json({ success: true, data: photo })
})
router.delete('/photos/:id', async (req, res) => {
  const photo = await Photo.findOne({ id: Number(req.params['id']) })
  if (!photo) throw new AppError(404, 'Photo not found')
  await removePhoto(photo); await audit(req, 'admin.photo.delete', 'Photo', photo.id)
  res.json({ success: true })
})

/* ---------------- full owner records ---------------- */
router.get('/owners', async (req, res) => {
  const { page: p, limit } = page(req)
  const filter: Record<string, unknown> = { role: 'school_owner', status: { $ne: 'deleted' } }
  const q = str(req.query['q']); if (q) { const rx = new RegExp(esc(q), 'i'); filter['$or'] = [{ firstName: rx }, { lastName: rx }, { email: rx }] }
  const [items, total] = await Promise.all([User.find(filter).select('firstName lastName email phone status createdAt lastLoginAt').sort({ createdAt: -1 }).skip((p - 1) * limit).limit(limit), User.countDocuments(filter)])
  const counts = await School.aggregate<{ _id: unknown; n: number; live: number }>([{ $match: { ownerId: { $in: items.map((u) => u._id) } } }, { $group: { _id: '$ownerId', n: { $sum: 1 }, live: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } } } }])
  const by = new Map(counts.map((c) => [String(c._id), c]))
  res.json({ success: true, data: items.map((u) => ({ ...u.toJSON(), schools: by.get(String(u._id))?.n ?? 0, live: by.get(String(u._id))?.live ?? 0 })), meta: { total, page: p, limit, pages: Math.max(1, Math.ceil(total / limit)) } })
})
router.get('/owners/:id', async (req, res) => {
  const id = oid(req.params['id'])
  const user = await User.findOne({ _id: id, role: 'school_owner' }).select('firstName lastName email phone status emailVerified createdAt lastLoginAt')
  if (!user) throw new AppError(404, 'Owner not found')
  const [registrations, institution, schools, photos, logs] = await Promise.all([
    SchoolRegistration.find({ ownerId: id }).sort({ createdAt: -1 }),
    Institution.findOne({ ownerId: id }),
    School.find({ ownerId: id }).sort({ isMainCampus: -1, createdAt: 1 }),
    Photo.find({ ownerId: id }).sort({ createdAt: -1 }).limit(60),
    AuditLog.find({ actorId: id }).sort({ createdAt: -1 }).limit(40),
  ])
  res.json({ success: true, data: { user, registrations, institution, schools, photos, logs } })
})

/* ---------------- school registrations ---------------- */
router.get('/registrations', async (req, res) => {
  const { page: p, limit } = page(req)
  const status = str(req.query['status'])
  const filter = status && (REGISTRATION_STATUSES as readonly string[]).includes(status) ? { status } : {}
  const [items, total] = await Promise.all([
    SchoolRegistration.find(filter).sort({ createdAt: -1 }).skip((p - 1) * limit).limit(limit),
    SchoolRegistration.countDocuments(filter),
  ])
  res.json({ success: true, data: items, meta: { total, page: p, limit, pages: Math.max(1, Math.ceil(total / limit)) } })
})

async function findReg(id: unknown) {
  const reg = await SchoolRegistration.findById(oid(id))
  if (!reg) throw new AppError(404, 'Registration not found')
  return reg
}

/** A slug nobody uses yet: name-area-city, then -2, -3 ... */
async function uniqueSlug(name: string, area: string, city: string) {
  const base = slugFor(name, area, city)
  for (let n = 1; n < 200; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    if (!(await School.exists({ slug }))) return slug
  }
  throw new AppError(500, 'Could not generate a unique slug')
}

/** Approve: publishes a School record. It stays UNVERIFIED until verification is done separately. */
router.post('/registrations/:id/approve', async (req, res) => {
  const reg = await findReg(req.params['id'])
  if (reg.status === 'approved') throw new AppError(409, 'Already approved')
  let school = reg.schoolId ? await School.findOne({ id: reg.schoolId }) : null
  if (school) { school.status = 'approved'; await school.save() } else {
    school = await School.create({
      name: reg.schoolName, city: reg.city, state: reg.state, area: reg.locality, type: reg.schoolType, classes: 'Nursery - 12',
      address: reg.address, email: reg.schoolEmail, phone: reg.schoolPhone, website: reg.website, ownerId: reg.ownerId,
      status: 'approved', verified: false, slug: await uniqueSlug(reg.schoolName, reg.locality ?? '', reg.city), id: await Counter.next('school'),
    })
    reg.schoolId = school.id
  }
  reg.status = 'approved'; reg.reviewedBy = req.user?._id as never; reg.reviewedAt = new Date()
  await reg.save()
  await audit(req, 'registration.approve', 'SchoolRegistration', reg._id, { schoolId: school.id })
  const emailSent = await notifyOwnerDecision(reg, 'approved') // the owner can now sign in with their email and password
  res.json({ success: true, data: reg, emailSent })
})

for (const [path, status, action] of [['reject', 'rejected', 'registration.reject'], ['suspend', 'suspended', 'registration.suspend'], ['request-info', 'info_requested', 'registration.request_info']] as const) {
  router.post(`/registrations/:id/${path}`, validateBody(reasonBody), async (req, res) => {
    const reg = await findReg(req.params['id'])
    reg.status = status; reg.reviewNote = req.body.reason; reg.reviewedBy = req.user?._id as never; reg.reviewedAt = new Date()
    await reg.save()
    if (status === 'suspended' && reg.schoolId) await School.updateOne({ id: reg.schoolId }, { status: 'suspended' })
    if (status !== 'info_requested') await revokeAllSessions(reg.ownerId) // a rejected or suspended owner is signed out everywhere at once
    await audit(req, action, 'SchoolRegistration', reg._id, { reason: req.body.reason })
    const emailSent = await notifyOwnerDecision(reg, status)
    res.json({ success: true, data: reg, emailSent })
  })
}

/** Keep pending: puts a registration back to "pending" (for example after a rejection that needs a second look). The note is optional. */
router.post('/registrations/:id/pending', validateBody(optionalReasonBody), async (req, res) => {
  const reg = await findReg(req.params['id'])
  if (reg.status === 'approved') throw new AppError(409, 'An approved registration cannot go back to pending. Use Suspend instead.')
  reg.status = 'pending'; reg.reviewNote = req.body.reason ?? ''; reg.reviewedBy = req.user?._id as never; reg.reviewedAt = new Date()
  await reg.save()
  await audit(req, 'registration.pending', 'SchoolRegistration', reg._id, { reason: req.body.reason ?? '' })
  const emailSent = await notifyOwnerDecision(reg, 'pending')
  res.json({ success: true, data: reg, emailSent })
})

router.get('/audit-logs', async (req, res) => {
  const { page: p, limit } = page(req)
  res.json({ success: true, data: await AuditLog.find().sort({ createdAt: -1 }).skip((p - 1) * limit).limit(limit) })
})

export default router
