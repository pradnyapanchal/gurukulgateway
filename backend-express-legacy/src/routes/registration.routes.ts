import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { authenticate, requireRole } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { SchoolRegistration } from '../models/SchoolRegistration'
import { User } from '../models/User'
import { AppError } from '../utils/AppError'
import { hashPassword } from '../utils/auth'
import { consumeCaptcha } from '../utils/captcha'
import { notifyRegistrationReceived } from '../utils/ownerMail'
import { consumeProof, readProof } from '../utils/signupCodes'
import { ownerSignupSchema } from '../validators/auth.validator'

const router = Router()
const fail = (message: string, field: string) => new AppError(400, message, { [field]: [message] })

/** School owner sign-up. Needs a solved captcha and proof that the email and the mobile number were verified with one-time codes.
 *  It creates a dormant owner account and a PENDING registration. NO session is started: the owner can sign in only after an admin approves. */
router.post('/', rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many registrations from this network. Please try again later.' } }), validateBody(ownerSignupSchema), async (req, res) => {
  const b = req.body
  if (!(await consumeCaptcha(b.captchaId, b.captchaText))) throw fail('The captcha is wrong or expired. Please try the new image.', 'captchaText')
  const emailId = readProof(b.emailProof, 'email', b.ownerEmail)
  if (!emailId) throw fail('Please verify this email address with the code we send you.', 'ownerEmail')
  if (await User.exists({ email: b.ownerEmail })) throw new AppError(409, 'An account with this email already exists. Please sign in instead.', { ownerEmail: ['An account with this email already exists'] })
  if (await User.exists({ phone: b.ownerPhone, role: 'school_owner' })) throw new AppError(409, 'This mobile number is already registered with a school owner account.', { ownerPhone: ['Already registered'] })
  // Burn both proofs first: one verification can never create two accounts.
  if (!(await consumeProof(emailId, 'email', b.ownerEmail))) {
    throw new AppError(400, 'Your verification expired or was already used. Please verify your email again.')
  }
  const ownerName = `${b.firstName} ${b.lastName}`
  const owner = await User.create({
    firstName: b.firstName, lastName: b.lastName, email: b.ownerEmail, phone: b.ownerPhone, role: 'school_owner',
    emailVerified: true, passwordHash: await hashPassword(b.password),
  })
  const reg = await SchoolRegistration.create({
    schoolName: b.schoolName, schoolType: b.schoolType, schoolEmail: b.ownerEmail, schoolPhone: b.ownerPhone,
    ownerName, ownerEmail: b.ownerEmail, ownerPhone: b.ownerPhone, emailVerified: true, consentAt: new Date(), signupIp: req.ip,
    ownerId: owner._id, state: b.state, city: b.city, locality: '', address: b.address || `${b.city}, ${b.state}`,
  }).catch(async (e: unknown) => { await User.deleteOne({ _id: owner._id }); throw e }) // never leave an owner without a registration
  void notifyRegistrationReceived(reg, b.ownerEmail)
  res.status(201).json({ success: true, message: 'Your registration request is pending. We will email you once the admin approves it.', data: { id: reg.id, status: reg.status } })
})

/** The owner checks the status of their own registrations. */
router.get('/mine', authenticate, requireRole('school_owner'), async (req, res) => {
  res.json({ success: true, data: await SchoolRegistration.find({ ownerId: req.user?._id }).sort({ createdAt: -1 }) })
})

export default router
