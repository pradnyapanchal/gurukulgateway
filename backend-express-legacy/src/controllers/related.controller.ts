import type { Request, RequestHandler, Response } from 'express'
import type { Model } from 'mongoose'
import { Facility } from '../models/Facility'
import { Photo } from '../models/Photo'
import { RATING_KEYS, Review } from '../models/Review'
import { School } from '../models/School'
import { AppError } from '../utils/AppError'
import { relatedListQuery } from '../validators/related.validator'

/** School lookup used by the nested routes: numeric id or slug. */
async function schoolIdOf(idOrSlug: string): Promise<number> {
  const school = await School.findOne(/^\d+$/.test(idOrSlug) ? { id: Number(idOrSlug) } : { slug: idOrSlug }).select('id')
  if (!school) throw new AppError(404, 'School not found')
  return school.id
}

const byId = (key: string) => {
  if (!/^\d+$/.test(key)) throw new AppError(400, 'id must be a number')
  return { id: Number(key) }
}

/** Builds list/get/create/update/delete handlers for one model. Used for reviews, facilities and photos. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function crud(Model: Model<any>, label: string, build: (q: ReturnType<typeof relatedListQuery.parse>) => Record<string, unknown>, sorts: (q: ReturnType<typeof relatedListQuery.parse>) => Record<string, 1 | -1>) {
  const list = async (req: Request, schoolId?: number) => {
    const q = relatedListQuery.parse(req.query)
    const filter = { ...build(q), ...(schoolId ?? q.schoolId ? { schoolId: schoolId ?? q.schoolId } : {}) }
    const [items, total] = await Promise.all([
      Model.find(filter).sort(sorts(q)).skip((q.page - 1) * q.limit).limit(q.limit),
      Model.countDocuments(filter),
    ])
    return { items, meta: { total, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil(total / q.limit)) } }
  }

  const handlers = {
    list: (async (req: Request, res: Response) => {
      const { items, meta } = await list(req)
      res.json({ success: true, data: items, meta })
    }) as RequestHandler,

    listForSchool: (async (req: Request, res: Response) => {
      const { items, meta } = await list(req, await schoolIdOf(String(req.params['idOrSlug'])))
      res.json({ success: true, data: items, meta })
    }) as RequestHandler,

    get: (async (req: Request, res: Response) => {
      const doc = await Model.findOne(byId(String(req.params['id'])))
      if (!doc) throw new AppError(404, `${label} not found`)
      res.json({ success: true, data: doc })
    }) as RequestHandler,

    create: (async (req: Request, res: Response) => {
      if (req.body.schoolId == null) throw new AppError(400, 'schoolId is required')
      if (!(await School.exists({ id: req.body.schoolId }))) throw new AppError(404, 'School not found')
      res.status(201).json({ success: true, data: await Model.create(req.body) })
    }) as RequestHandler,

    createForSchool: (async (req: Request, res: Response) => {
      const schoolId = await schoolIdOf(String(req.params['idOrSlug']))
      res.status(201).json({ success: true, data: await Model.create({ ...req.body, schoolId }) })
    }) as RequestHandler,

    update: (async (req: Request, res: Response) => {
      const doc = await Model.findOne(byId(String(req.params['id'])))
      if (!doc) throw new AppError(404, `${label} not found`)
      if (req.body.schoolId != null && !(await School.exists({ id: req.body.schoolId }))) throw new AppError(404, 'School not found')
      doc.set(req.body)
      await doc.save()
      res.json({ success: true, data: doc })
    }) as RequestHandler,

    remove: (async (req: Request, res: Response) => {
      const doc = await Model.findOneAndDelete(byId(String(req.params['id'])))
      if (!doc) throw new AppError(404, `${label} not found`)
      res.json({ success: true, data: doc })
    }) as RequestHandler,
  }
  return handlers
}

export const reviews = crud(
  Review, 'Review',
  (q) => ({ ...(q.status ? { status: q.status } : { status: 'published' }), ...(q.minRating ? { rating: { $gte: q.minRating } } : {}) }),
  (q) => q.sort === 'oldest' ? { reviewedOn: 1 } : q.sort === 'helpful' ? { helpful: -1, reviewedOn: -1 } : q.sort === 'rating' ? { rating: 1, reviewedOn: -1 } : q.sort === '-rating' ? { rating: -1, reviewedOn: -1 } : { reviewedOn: -1 },
)
export const facilities = crud(
  Facility, 'Facility',
  (q) => (q.group ? { group: q.group } : {}),
  () => ({ group: 1, sortOrder: 1, name: 1 }),
)
export const photos = crud(
  Photo, 'Photo',
  (q) => ({ status: { $nin: ['pending', 'rejected'] }, ...(q.category ? { category: q.category } : {}) }), // public: approved photos only
  () => ({ isCover: -1, sortOrder: 1, id: 1 }),
)

const PARAMS = RATING_KEYS

/** Average rating, 1-5 star counts and per-parameter averages from the published reviews of a school. */
export async function reviewSummary(schoolId: number) {
  const docs = await Review.find({ schoolId, status: 'published' }).select('rating ratings')
  const count = docs.length
  const stars: Record<'1' | '2' | '3' | '4' | '5', number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 }
  const sums: Record<string, { sum: number; n: number }> = {}
  let total = 0
  for (const d of docs) {
    total += d.rating
    stars[String(Math.round(d.rating)) as keyof typeof stars]++
    for (const p of PARAMS) {
      const v = d.ratings?.[p]
      if (typeof v === 'number') {
        const acc = sums[p] ?? { sum: 0, n: 0 }
        acc.sum += v
        acc.n += 1
        sums[p] = acc
      }
    }
  }
  const round1 = (n: number) => Math.round(n * 10) / 10
  return {
    count,
    average: count ? round1(total / count) : 0,
    stars,
    parameters: Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, round1(v.sum / v.n)])),
  }
}

/** GET /api/schools/:idOrSlug/profile -> the school plus its reviews, facilities, photos and review summary in one call. */
export const schoolProfile: RequestHandler = async (req: Request, res: Response) => {
  const key = String(req.params['idOrSlug'])
  const school = await School.findOne(/^\d+$/.test(key) ? { id: Number(key) } : { slug: key })
  if (!school) throw new AppError(404, 'School not found')
  const [rv, fc, ph, summary] = await Promise.all([
    Review.find({ schoolId: school.id, status: 'published' }).sort({ reviewedOn: -1 }).limit(100),
    Facility.find({ schoolId: school.id }).sort({ group: 1, sortOrder: 1, name: 1 }),
    Photo.find({ schoolId: school.id }).sort({ isCover: -1, sortOrder: 1, id: 1 }),
    reviewSummary(school.id),
  ])
  res.json({ success: true, data: { school, reviews: rv, facilities: fc, photos: ph, reviewSummary: summary } })
}
