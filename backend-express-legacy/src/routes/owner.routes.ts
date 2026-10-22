import { Router, type Request } from 'express'
import { authenticate, requireRole } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { School } from '../models/School'
import { SchoolRegistration } from '../models/SchoolRegistration'
import { AppError } from '../utils/AppError'
import { audit } from '../utils/audit'
import { z } from 'zod'
import { Counter } from '../models/Counter'
import { env } from '../config/env'
import { Institution } from '../models/Institution'
import { Photo } from '../models/Photo'
import { addPhoto, removePhoto } from '../utils/photoService'
import { notifyPhotoSubmitted, notifyProfileSubmitted, notifySchoolBuilt, notifyVerified, sendVerifyCode } from '../utils/ownerMail'
import { slugFor } from '../utils/schoolHelpers'
import { createSchoolSchema } from '../validators/school.validator'

const router = Router()
router.use(authenticate, requireRole('school_owner'))

/** Fields an owner may change. Name, city, state, type, slug, status, verified, rating and ownerId are NOT here: they need an admin. */
const ownerPatch = createSchoolSchema
  .pick({ description: true, area: true, address: true, boards: true, classes: true, gender: true, medium: true, hostel: true, feeMin: true, feeMax: true, facilities: true, highlights: true, languages: true, email: true, website: true, phone: true, admissionsOpen: true })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field' })
  .refine((v) => v.feeMin === undefined || v.feeMax === undefined || v.feeMax >= v.feeMin, { path: ['feeMax'], message: 'Maximum fee cannot be lower than the minimum fee' })

/** The owner's registrations and, once approved, their published school. An owner only ever reaches the school whose ownerId is their own id. */
router.get('/school', async (req, res) => {
  const registrations = await SchoolRegistration.find({ ownerId: req.user!._id }).sort({ createdAt: -1 })
  const school = await School.findOne({ ownerId: req.user!._id })
  res.json({ success: true, data: { registrations, school } })
})

router.patch('/school', validateBody(ownerPatch), async (req, res) => {
  const school = await School.findOne({ ownerId: req.user!._id })
  if (!school) throw new AppError(404, 'Your school is not approved yet. You can edit its profile once it is approved.')
  school.set(req.body)
  await school.save()
  await audit(req, 'owner.school.update', 'School', school.id, { fields: Object.keys(req.body) })
  res.json({ success: true, data: school })
})

/* ---------------- institution: the brand that groups all of an owner's schools ---------------- */
async function myInstitution(req: Request) {
  let inst = await Institution.findOne({ ownerId: req.user!._id })
  if (!inst) {
    const reg = await SchoolRegistration.findOne({ ownerId: req.user!._id }).sort({ createdAt: -1 })
    inst = await Institution.create({ ownerId: req.user!._id, name: reg?.schoolName ?? `${req.user!.firstName} ${req.user!.lastName}`.trim() })
  }
  return inst
}
const institutionBody = z.object({ name: z.string().trim().min(2).max(200), trustName: z.string().trim().max(200).optional(), website: z.string().trim().max(200).optional(), description: z.string().trim().max(2000).optional(), foundedYear: z.number().int().min(1500).max(2100).optional() })
router.get('/institution', async (req, res) => res.json({ success: true, data: await myInstitution(req) }))
router.put('/institution', validateBody(institutionBody), async (req, res) => {
  const inst = await myInstitution(req); inst.set(req.body); await inst.save()
  await audit(req, 'owner.institution.update', 'Institution', inst.id)
  res.json({ success: true, data: inst })
})

/* ---------------- owner school CRUD: one owner, many schools / branches ---------------- */
const EDITABLE_STATES = ['draft', 'rejected', 'info_requested']
const udise = z.string().trim().regex(/^\d{11}$/, 'UDISE code must be 11 digits')
const ownerCreate = createSchoolSchema
  .pick({ name: true, city: true, state: true, type: true, classes: true, area: true, address: true, boards: true, gender: true, medium: true, hostel: true, feeMin: true, feeMax: true, applicationFee: true, facilities: true, highlights: true, languages: true, email: true, website: true, phone: true, description: true, admissionsOpen: true, founded: true })
  .extend({ branchName: z.string().trim().max(100).optional(), isMainCampus: z.boolean().optional(), udiseCode: udise.optional() })
const ownerUpdate = ownerCreate.partial().refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field' })
const IDENTITY = ['name', 'city', 'state', 'type', 'branchName', 'isMainCampus', 'udiseCode'] // locked once a school is live

/** Object-level rule: an owner only ever reaches their own schools. Another owner's id answers 404, never 403. */
async function owned(req: Request) {
  const school = await School.findOne({ id: Number(req.params['id']), ownerId: req.user!._id })
  if (!school) throw new AppError(404, 'School not found')
  return school
}
const slugOf = (name: string, branch: string | undefined, area: string | undefined, city: string, id: number) => `${slugFor(`${name} ${branch ?? ''}`.trim(), area ?? '', city)}-${id}`

router.get('/schools', async (req, res) => {
  res.json({ success: true, data: await School.find({ ownerId: req.user!._id }).sort({ isMainCampus: -1, createdAt: 1 }) })
})

router.post('/schools', validateBody(ownerCreate), async (req, res) => {
  const inst = await myInstitution(req)
  const id = await Counter.next('school')
  const { udiseCode, ...b } = req.body as z.infer<typeof ownerCreate>
  const first = (await School.countDocuments({ ownerId: req.user!._id })) === 0
  const school = await School.create({ ...b, isMainCampus: b.isMainCampus ?? first, id, institutionId: inst._id, ownerId: req.user!._id, status: 'draft', verified: false, ...(udiseCode ? { verification: { udiseCode } } : {}), slug: slugOf(b.name, b.branchName, b.area, b.city, id) })
  await audit(req, 'owner.school.create', 'School', school.id, { name: school.name })
  void notifySchoolBuilt(school)
  res.status(201).json({ success: true, data: school })
})

/** Copies an existing school into a new draft branch (new city, own photos, fees and verification). */
router.post('/schools/:id/branch', validateBody(z.object({ branchName: z.string().trim().min(2).max(100), city: z.string().trim().min(1).max(100), state: z.string().trim().min(1).max(100), area: z.string().trim().max(150).optional(), address: z.string().trim().max(400).optional() })), async (req, res) => {
  const src = await owned(req)
  const id = await Counter.next('school')
  const o = src.toObject() as Record<string, any>
  const branch = await School.create({
    name: o['name'], type: o['type'], classes: o['classes'], boards: o['boards'], gender: o['gender'], medium: o['medium'], hostel: o['hostel'], description: o['description'], facilities: o['facilities'], highlights: o['highlights'], languages: o['languages'], website: o['website'], feeMin: o['feeMin'], feeMax: o['feeMax'],
    ...req.body, isMainCampus: false, id, institutionId: o['institutionId'], ownerId: req.user!._id, status: 'draft', verified: false, slug: slugOf(o['name'], req.body.branchName, req.body.area, req.body.city, id),
  })
  await audit(req, 'owner.school.branch', 'School', branch.id, { from: src.id })
  void notifySchoolBuilt(branch)
  res.status(201).json({ success: true, data: branch })
})

router.patch('/schools/:id', validateBody(ownerUpdate), async (req, res) => {
  const school = await owned(req)
  const { udiseCode, ...body } = req.body as Record<string, unknown> & { udiseCode?: string }
  const live = !EDITABLE_STATES.includes(school.status ?? '')
  if (live) for (const k of IDENTITY) if (k in req.body) throw new AppError(403, 'Name, type, city, state and UDISE code are locked on a live school. Ask the admin to change them.')
  if (udiseCode !== undefined) school.set('verification.udiseCode', udiseCode)
  if (typeof body['email'] === 'string' && body['email'] !== school.email) school.set('verification.emailVerifiedAt', undefined)
  school.set(body)
  await school.save()
  await audit(req, 'owner.school.update', 'School', school.id, { fields: Object.keys(req.body) })
  res.json({ success: true, data: school })
})

/* ---- verification (every school and branch): one-time code emailed to the owner's registered address ---- */
const codes = new Map<number, { code: string; exp: number }>()
router.post('/schools/:id/verify/request', async (req, res) => {
  const school = await owned(req)
  if (!school.email) throw new AppError(422, 'Save the school email first')
  const code = String(Math.floor(100000 + Math.random() * 900000))
  codes.set(school.id, { code, exp: Date.now() + 10 * 60_000 })
  void sendVerifyCode(school, 'email', code)
  // DEMO: outside production the code is returned (and 123456 always works), so a demo works without a mail server.
  res.json({ success: true, message: 'Code sent to your registered email.', ...(env.isProd ? {} : { demoCode: code }) })
})
router.post('/schools/:id/verify/confirm', validateBody(z.object({ code: z.string().trim().length(6) })), async (req, res) => {
  const school = await owned(req)
  const saved = codes.get(school.id)
  const ok = (saved && saved.exp > Date.now() && saved.code === req.body.code) || (!env.isProd && req.body.code === '123456')
  if (!ok) throw new AppError(400, 'That code is wrong or expired. Request a new one.')
  codes.delete(school.id)
  school.set('verification.emailVerifiedAt', new Date()); school.set('verification.level', 'contact')
  await school.save()
  await audit(req, 'owner.school.verify', 'School', school.id, { channel: 'email' })
  void notifyVerified(school, 'Email')
  res.json({ success: true, data: school })
})

router.post('/schools/:id/submit', async (req, res) => {
  const school = await owned(req)
  if (!EDITABLE_STATES.includes(school.status ?? '')) throw new AppError(409, 'This school is already submitted or live')
  const v = school.verification
  const missing = ([['description', school.description], ['address', school.address], ['phone', school.phone], ['email', school.email], ['website', school.website], ['UDISE code', v?.udiseCode]] as const).filter(([, x]) => !x).map(([k]) => k)
  if (missing.length) throw new AppError(422, `Complete these before submitting: ${missing.join(', ')}`)
  if (!v?.emailVerifiedAt) throw new AppError(422, 'Verify the school email before submitting')
  school.status = 'pending'; school.submittedAt = new Date(); school.reviewNote = ''
  await school.save()
  await audit(req, 'owner.school.submit', 'School', school.id)
  void notifyProfileSubmitted(school)
  res.json({ success: true, data: school })
})

/* ---------------- photos (ImageKit). Owner uploads wait for admin approval ---------------- */
const photoBody = z.object({ role: z.enum(['logo', 'cover', 'gallery']), fileName: z.string().trim().min(1).max(120), data: z.string().min(20), caption: z.string().trim().max(200).optional(), category: z.enum(['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium', 'Safety', 'Activities', 'Other']).optional() })
router.get('/schools/:id/photos', async (req, res) => {
  const school = await owned(req)
  res.json({ success: true, data: await Photo.find({ schoolId: school.id }).sort({ createdAt: -1 }) })
})
router.post('/schools/:id/photos', validateBody(photoBody), async (req, res) => {
  const school = await owned(req)
  const photo = await addPhoto(school.id, req.user!._id, req.body, false)
  await audit(req, 'owner.photo.upload', 'Photo', photo.id, { schoolId: school.id, role: photo.role })
  void notifyPhotoSubmitted(school, photo.role ?? 'gallery')
  res.status(201).json({ success: true, data: photo })
})
router.delete('/photos/:photoId', async (req, res) => {
  const photo = await Photo.findOne({ id: Number(req.params['photoId']), ownerId: req.user!._id })
  if (!photo) throw new AppError(404, 'Photo not found')
  await removePhoto(photo); await audit(req, 'owner.photo.delete', 'Photo', photo.id)
  res.json({ success: true })
})

router.delete('/schools/:id', async (req, res) => {
  const school = await owned(req)
  if (school.status === 'approved') { school.status = 'archived'; await school.save() } else await school.deleteOne() // live schools are hidden, never hard-deleted
  await audit(req, 'owner.school.delete', 'School', school.id)
  res.json({ success: true })
})

export default router
