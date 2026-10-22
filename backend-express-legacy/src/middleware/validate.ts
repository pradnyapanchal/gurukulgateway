import type { RequestHandler } from 'express'
import type { ZodType } from 'zod'

/** validate(schema) parses req.body and replaces it with the cleaned result. */
export const validateBody = (schema: ZodType): RequestHandler => (req, _res, next) => {
  const result = schema.safeParse(req.body)
  if (!result.success) return next(result.error)
  req.body = result.data
  next()
}
