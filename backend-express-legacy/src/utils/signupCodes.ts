import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { Types } from 'mongoose'
import { env } from '../config/env'
import { SignupVerification } from '../models/SignupVerification'
import { AppError } from './AppError'

type Channel = 'email' | 'phone'
const CODE_MINUTES = 10
const RESEND_SECONDS = 60
const MAX_SENDS_PER_HOUR = 5
const MAX_TRIES = 5
const PROOF_MINUTES = 30

/** Separate keys, derived from the one secret, so a code hash or a sign-up proof can never be mistaken for a login token. */
const codeKey = createHmac('sha256', env.JWT_ACCESS_SECRET).update('signup-code').digest()
const proofKey = createHmac('sha256', env.JWT_ACCESS_SECRET).update('signup-proof').digest()
const hashCode = (id: string, code: string) => createHmac('sha256', codeKey).update(`${id}:${code}`).digest('hex')
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export const CODE_TTL_SECONDS = CODE_MINUTES * 60
export const RESEND_AFTER_SECONDS = RESEND_SECONDS

/** Creates a fresh code. Older unused codes for the same address stop working. Throws 429 when asked too often. */
export async function issueSignupCode(channel: Channel, target: string, ip: string | undefined): Promise<string> {
  const last = await SignupVerification.findOne({ channel, target }).sort({ createdAt: -1 })
  if (last) {
    const wait = RESEND_SECONDS - Math.floor((Date.now() - +last.createdAt) / 1000)
    if (wait > 0) throw new AppError(429, `Please wait ${wait} seconds before asking for another code`)
  }
  if ((await SignupVerification.countDocuments({ channel, target, createdAt: { $gt: new Date(Date.now() - 3_600_000) } })) >= MAX_SENDS_PER_HOUR) {
    throw new AppError(429, 'Too many codes requested for this address. Please try again in an hour.')
  }
  await SignupVerification.updateMany({ channel, target, consumedAt: { $exists: false } }, { consumedAt: new Date() })
  const _id = new Types.ObjectId()
  const code = String(randomInt(100000, 1000000))
  await SignupVerification.create({ _id, channel, target, codeHash: hashCode(String(_id), code), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000), ...(ip ? { ip } : {}) })
  return code
}

/** Checks the code the person typed. On success returns a signed proof (a JWT) that the form must send back when it is submitted. */
export async function verifySignupCode(channel: Channel, target: string, code: string): Promise<string> {
  const row = await SignupVerification.findOne({ channel, target, consumedAt: { $exists: false }, verifiedAt: { $exists: false } }).sort({ createdAt: -1 })
  if (!row || row.expiresAt < new Date() || row.attempts >= MAX_TRIES) throw new AppError(400, 'This code has expired. Please ask for a new one.')
  if (!same(row.codeHash, hashCode(String(row._id), code))) {
    row.attempts += 1; await row.save()
    const left = MAX_TRIES - row.attempts
    throw new AppError(400, left > 0 ? `Incorrect code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong tries. Please ask for a new code.')
  }
  row.verifiedAt = new Date(); await row.save()
  return jwt.sign({ kind: channel, target }, proofKey, { audience: 'gg-signup', jwtid: String(row._id), expiresIn: `${PROOF_MINUTES}m` })
}

/** Returns the verification id inside a valid proof, or null if the proof is forged, expired, or for a different address/number. */
export function readProof(token: unknown, channel: Channel, target: string): string | null {
  if (typeof token !== 'string') return null
  try {
    const p = jwt.verify(token, proofKey, { audience: 'gg-signup' })
    return typeof p === 'object' && p['kind'] === channel && p['target'] === target && typeof p.jti === 'string' ? p.jti : null
  } catch { return null }
}

/** Uses up a proof. Returns false if it was already used, so one verification can create only one account. */
export async function consumeProof(id: string, channel: Channel, target: string): Promise<boolean> {
  if (!Types.ObjectId.isValid(id)) return false
  const row = await SignupVerification.findOneAndUpdate({ _id: id, channel, target, verifiedAt: { $exists: true }, consumedAt: { $exists: false } }, { consumedAt: new Date() })
  return row !== null
}
