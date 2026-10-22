import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { authenticate } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { User } from '../models/User'
import { AppError } from '../utils/AppError'
import { ownerAccessBlock } from '../utils/ownerAccess'
import { clearSession, hashPassword, refreshCookieOf, revokeAllSessions, revokeByToken, rotateSession, startSession, verifyPassword } from '../utils/auth'
import { loginSchema, registerSchema } from '../validators/auth.validator'

const router = Router()
/** Parent registration. The role is always "parent": public sign-up can never create an admin. */
router.post('/register', validateBody(registerSchema), async (req, res) => {
  const { firstName, lastName, classApplying, email, phone, password } = req.body
  if (await User.exists({ email })) throw new AppError(409, 'An account with this email already exists')
  const user = await User.create({ firstName, lastName, classApplying, email, phone, role: 'parent', passwordHash: await hashPassword(password) })
  await startSession(req, res, user)
  res.status(201).json({ success: true, data: user })
})

/** Failed sign-ins only count toward the limit, so normal use is never slowed down. */
const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 15, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.' } })

router.post('/login', loginLimit, validateBody(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash')
  // Same message for unknown email and wrong password, so accounts cannot be guessed.
  const ok = user?.passwordHash ? await verifyPassword(user.passwordHash, req.body.password) : false
  if (!user || !ok) throw new AppError(401, 'Incorrect email or password')
  if (user.status !== 'active') throw new AppError(403, 'This account is not active')
  if (req.body.portal === 'owner' && user.role !== 'school_owner') throw new AppError(403, 'This sign in is only for school owners. Please use the main sign in page.')
  if (user.role === 'school_owner') { const blocked = await ownerAccessBlock(user._id); if (blocked) throw new AppError(403, blocked) } // pending / rejected / suspended owners cannot enter
  user.lastLoginAt = new Date()
  await user.save()
  await startSession(req, res, user)
  res.json({ success: true, data: user })
})

router.post('/refresh', async (req, res) => {
  const token = refreshCookieOf(req)
  const old = token ? await rotateSession(token) : null
  const user = old ? await User.findById(old.userId) : null
  if (!old || !user || user.status !== 'active' || (user.role === 'school_owner' && (await ownerAccessBlock(user._id)))) { clearSession(res); throw new AppError(401, 'Session expired') }
  await startSession(req, res, user, old.familyId)
  res.json({ success: true, data: user })
})

router.post('/logout', async (req, res) => {
  const token = refreshCookieOf(req)
  if (token) await revokeByToken(token)
  clearSession(res)
  res.json({ success: true })
})
router.post('/logout-all', authenticate, async (req, res) => {
  await revokeAllSessions(req.user?._id)
  clearSession(res)
  res.json({ success: true })
})
router.get('/me', authenticate, (req, res) => { res.json({ success: true, data: req.user }) })

export default router
