import argon2 from 'argon2'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { RefreshSession } from '../models/RefreshSession'
import type { User } from '../models/User'

export const hashPassword = (plain: string) => argon2.hash(plain, { type: argon2.argon2id })
export const verifyPassword = (hash: string, plain: string) => argon2.verify(hash, plain).catch(() => false)

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const ACCESS_COOKIE = 'gg_at'
const REFRESH_COOKIE = 'gg_rt'

type UserLike = InstanceType<typeof User>

export function signAccessToken(user: UserLike): string {
  return jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: `${env.ACCESS_TOKEN_MINUTES}m` })
}
export function verifyAccessToken(token: string): { sub: string; role: string } | null {
  try {
    const p = jwt.verify(token, env.JWT_ACCESS_SECRET)
    return typeof p === 'object' && typeof p.sub === 'string' ? { sub: p.sub, role: String(p['role']) } : null
  } catch { return null }
}

/** Tiny cookie reader, so no extra package is needed. */
export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=')
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim())
  }
  return undefined
}
export const accessCookieOf = (req: Request) => readCookie(req, ACCESS_COOKIE)
export const refreshCookieOf = (req: Request) => readCookie(req, REFRESH_COOKIE)

const base = { httpOnly: true, secure: env.isProd, sameSite: 'lax' as const }

/** Starts a refresh-token session and sets both cookies. */
export async function startSession(req: Request, res: Response, user: UserLike, familyId: string = randomUUID()) {
  const refresh = randomBytes(48).toString('base64url')
  const maxAge = env.REFRESH_TOKEN_DAYS * 86_400_000
  await RefreshSession.create({
    userId: user._id, familyId, tokenHash: sha256(refresh), expiresAt: new Date(Date.now() + maxAge),
    userAgent: req.get('user-agent')?.slice(0, 200), ip: req.ip,
  })
  res.cookie(ACCESS_COOKIE, signAccessToken(user), { ...base, path: '/', maxAge: env.ACCESS_TOKEN_MINUTES * 60_000 })
  res.cookie(REFRESH_COOKIE, refresh, { ...base, path: '/api/auth', maxAge })
}

export function clearSession(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { ...base, path: '/' })
  res.clearCookie(REFRESH_COOKIE, { ...base, path: '/api/auth' })
}

/** Rotates a refresh token. A token that was already used revokes the whole family (theft detection). */
export async function rotateSession(refresh: string) {
  const row = await RefreshSession.findOne({ tokenHash: sha256(refresh) })
  if (!row) return null
  if (row.revokedAt || row.expiresAt < new Date()) {
    await RefreshSession.updateMany({ familyId: row.familyId, revokedAt: { $exists: false } }, { revokedAt: new Date() })
    return null
  }
  row.revokedAt = new Date()
  await row.save()
  return row
}

export const revokeAllSessions = (userId: unknown) => RefreshSession.updateMany({ userId, revokedAt: { $exists: false } }, { revokedAt: new Date() })
export const revokeByToken = (refresh: string) => RefreshSession.updateMany({ tokenHash: sha256(refresh) }, { revokedAt: new Date() })
