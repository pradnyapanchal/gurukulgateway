import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError, z } from 'zod'
import mongoose from 'mongoose'
import { AppError } from '../utils/AppError'
import { env } from '../config/env'

export const notFound: RequestHandler = (req, _res, next) => next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`))

/** One place that turns every error into the same JSON shape: { success:false, message, details? } */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) return void res.status(err.status).json({ success: false, message: err.message, details: err.details })
  if (err instanceof ZodError) return void res.status(400).json({ success: false, message: 'Validation failed', details: z.flattenError(err).fieldErrors })
  if (err instanceof mongoose.Error.ValidationError) return void res.status(400).json({ success: false, message: err.message })
  if (err?.code === 11000) return void res.status(409).json({ success: false, message: 'Duplicate value: this record already exists', details: err.keyValue })
  if (err?.type === 'entity.parse.failed') return void res.status(400).json({ success: false, message: 'Invalid JSON body' })
  console.error(err)
  res.status(500).json({ success: false, message: env.isProd ? 'Internal server error' : String(err?.message ?? err) })
}
