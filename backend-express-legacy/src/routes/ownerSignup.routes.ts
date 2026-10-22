import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { env } from '../config/env'
import { validateBody } from '../middleware/validate'
import { User } from '../models/User'
import { AppError } from '../utils/AppError'
import { issueCaptcha } from '../utils/captcha'
import { checkEmailDomain } from '../utils/emailCheck'
import { sendMail } from '../utils/mailer'
import { CODE_TTL_SECONDS, RESEND_AFTER_SECONDS, issueSignupCode, verifySignupCode } from '../utils/signupCodes'
import { emailField } from '../validators/auth.validator'

const router = Router()
const limit = (windowMinutes: number, max: number) => rateLimit({
  windowMs: windowMinutes * 60_000, limit: max, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again.' },
})
const code6 = z.string().regex(/^\d{6}$/, 'Enter the 6-digit code')

/** A new random captcha image. The answer stays on the server. */
router.get('/captcha', limit(10, 40), async (_req, res) => {
  const { id, image, expiresInSeconds } = await issueCaptcha()
  res.set('Cache-Control', 'no-store').json({ success: true, data: { id, image, expiresInSeconds } })
})

async function assertEmailUsable(email: string) {
  if (await User.exists({ email })) throw new AppError(409, 'An account with this email already exists. Please sign in instead.')
  const d = await checkEmailDomain(email)
  if (!d.ok) throw new AppError(422, d.reason)
}

/** Live check while the person types: right format, not registered yet, and the domain can receive mail. */
router.post('/check-email', limit(10, 40), validateBody(z.object({ email: emailField })), async (req, res) => {
  await assertEmailUsable(req.body.email)
  res.json({ success: true, message: 'This email can be used' })
})

router.post('/email/send', limit(15, 10), validateBody(z.object({ email: emailField })), async (req, res) => {
  const { email } = req.body
  if (env.isProd && !env.mailConfigured) throw new AppError(503, 'Email delivery is not set up on the server yet.')
  await assertEmailUsable(email)
  const code = await issueSignupCode('email', email, req.ip)
  try { await sendMail(email, 'Your GurukulGateway verification code', `Your verification code is ${code}.\n\nIt is valid for 10 minutes. If you did not ask for it, you can ignore this email. Never share this code with anyone.`) } catch (e) {
    console.error('Signup email failed:', e); throw new AppError(502, 'We could not send the email right now. Please try again in a moment.')
  }
  res.json({ success: true, message: `We sent a 6-digit code to ${email}`, data: { expiresInSeconds: CODE_TTL_SECONDS, resendAfterSeconds: RESEND_AFTER_SECONDS, delivery: env.mailConfigured ? 'sent' : 'console' } })
})

router.post('/email/verify', limit(15, 20), validateBody(z.object({ email: emailField, code: code6 })), async (req, res) => {
  const proof = await verifySignupCode('email', req.body.email, req.body.code)
  res.json({ success: true, message: 'Email verified', data: { proof } })
})

export default router
