import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { User } from '../models/User'
import { AppError } from '../utils/AppError'
import { accessCookieOf, verifyAccessToken } from '../utils/auth'

declare module 'express-serve-static-core' {
  interface Request { user?: InstanceType<typeof User> }
}

/** Loads the user from the access cookie. Checks the database each time, so suspending an account works immediately. */
export const authenticate: RequestHandler = async (req: Request, _res: Response, next: NextFunction) => {
  const token = accessCookieOf(req)
  const payload = token ? verifyAccessToken(token) : null
  if (!payload) throw new AppError(401, 'Please sign in')
  const user = await User.findById(payload.sub)
  if (!user || user.status !== 'active') throw new AppError(401, 'Please sign in')
  req.user = user
  next()
}

export const requireRole = (...roles: string[]): RequestHandler => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) throw new AppError(403, 'You do not have access to this')
  next()
}

export const requireAdmin: RequestHandler[] = [authenticate, requireRole('admin')]

/** CSRF: cookie-based requests that change data must carry a custom header. Browsers only allow that
 *  header cross-site after a CORS preflight, and our CORS list only allows the real frontend. */
export const csrfGuard: RequestHandler = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (req.get('x-requested-with') !== 'gurukul') throw new AppError(403, 'Missing CSRF header')
  next()
}
