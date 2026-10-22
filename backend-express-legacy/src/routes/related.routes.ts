import { Router, type RequestHandler } from 'express'
import { facilities, photos, reviews } from '../controllers/related.controller'
import { requireAdmin } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import {
  createFacilitySchema, createPhotoSchema, createReviewSchema,
  updateFacilitySchema, updatePhotoSchema, updateReviewSchema,
} from '../validators/related.validator'

type H = typeof reviews

/** /api/<name>: list (?schoolId=), get, create, update, delete. */
function mount(h: H, create: Parameters<typeof validateBody>[0], update: Parameters<typeof validateBody>[0]) {
  const r = Router()
  r.get('/', h.list)
  r.post('/', ...requireAdmin, validateBody(create), h.create)
  r.get('/:id', h.get)
  r.patch('/:id', ...requireAdmin, validateBody(update), h.update)
  r.put('/:id', ...requireAdmin, validateBody(update), h.update)
  r.delete('/:id', ...requireAdmin, h.remove)
  return r
}

export const reviewRoutes = mount(reviews, createReviewSchema, updateReviewSchema)
export const facilityRoutes = mount(facilities, createFacilitySchema, updateFacilitySchema)
export const photoRoutes = mount(photos, createPhotoSchema, updatePhotoSchema)

/** Mounted under /api/schools so `/api/schools/:idOrSlug/reviews` etc. work. */
export const nestedRoutes = Router({ mergeParams: true })
nestedRoutes.get('/:idOrSlug/reviews', reviews.listForSchool)
// Parents may post reviews; they are held as "pending" until an admin publishes them.
const publicReview: RequestHandler = (req, _res, next) => {
  const { author, rating, text, title, role } = req.body
  req.body = { author, rating, text, title, role, status: 'pending', verified: false, helpful: 0 }
  next()
}
nestedRoutes.post('/:idOrSlug/reviews', validateBody(createReviewSchema), publicReview, reviews.createForSchool)
nestedRoutes.get('/:idOrSlug/facilities', facilities.listForSchool)
nestedRoutes.post('/:idOrSlug/facilities', ...requireAdmin, validateBody(createFacilitySchema), facilities.createForSchool)
nestedRoutes.get('/:idOrSlug/photos', photos.listForSchool)
nestedRoutes.post('/:idOrSlug/photos', ...requireAdmin, validateBody(createPhotoSchema), photos.createForSchool)
