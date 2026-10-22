import type { Request, RequestHandler, Response } from 'express'
import type { FilterQuery, SortOrder } from 'mongoose'
import { Facility } from '../models/Facility'
import { Photo } from '../models/Photo'
import { Review } from '../models/Review'
import { School, type SchoolDoc } from '../models/School'
import { AppError } from '../utils/AppError'
import { listQuerySchema, type ListQuery } from '../validators/school.validator'

// Express 5 forwards errors from async handlers to the error middleware, so no try/catch is needed here.

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const exact = (s: string) => new RegExp(`^${escapeRegex(s)}$`, 'i')

const SORTS: Record<ListQuery['sort'], Record<string, SortOrder>> = {
  rating: { rating: 1, reviews: -1, id: 1 },
  '-rating': { rating: -1, reviews: -1, id: 1 },
  fee: { feeMax: 1, id: 1 },
  '-fee': { feeMax: -1, id: 1 },
  name: { name: 1, id: 1 },
  '-name': { name: -1, id: 1 },
  newest: { createdAt: -1, id: 1 },
}

/** Turns the validated query string into a MongoDB filter. Add new filters here. */
function buildFilter(q: ListQuery): FilterQuery<SchoolDoc> {
  const f: FilterQuery<SchoolDoc> = { status: { $nin: ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived'] } } // only published schools
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    f.$or = [{ name: rx }, { city: rx }, { area: rx }, { state: rx }]
  }
  if (q.city) f.city = exact(q.city)
  if (q.state) f.state = exact(q.state)
  if (q.type) f.type = q.type
  if (q.board) f.boards = exact(q.board)
  if (q.gender) f.gender = q.gender
  if (q.admissionsOpen !== undefined) f.admissionsOpen = q.admissionsOpen
  if (q.hostel !== undefined) f.hostel = q.hostel
  // Fee range overlap: school's [feeMin, feeMax] intersects [minFee, maxFee]. Undisclosed (0) fees are excluded.
  if (q.minFee !== undefined) f.feeMax = { $gte: q.minFee, $gt: 0 }
  if (q.maxFee !== undefined) f.feeMin = { $lte: q.maxFee }
  return f
}

/** Accepts a numeric id (12) or a slug ("the-doon-school-dehradun"). */
const byIdOrSlug = (key: string) => (/^\d+$/.test(key) ? { id: Number(key) } : { slug: key })

export const listSchools: RequestHandler = async (req: Request, res: Response) => {
  const q = listQuerySchema.parse(req.query)
  const filter = buildFilter(q)
  const [items, total] = await Promise.all([
    School.find(filter).sort(SORTS[q.sort]).skip((q.page - 1) * q.limit).limit(q.limit),
    School.countDocuments(filter),
  ])
  res.json({
    success: true,
    data: items,
    meta: { total, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil(total / q.limit)) },
  })
}

export const getSchool: RequestHandler = async (req: Request, res: Response) => {
  const school = await School.findOne({ ...byIdOrSlug(String(req.params['idOrSlug'])), status: { $nin: ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived'] } })
  if (!school) throw new AppError(404, 'School not found')
  res.json({ success: true, data: school })
}

export const createSchool: RequestHandler = async (req: Request, res: Response) => {
  const school = await School.create(req.body)
  res.status(201).json({ success: true, data: school })
}

/** PATCH: change only the fields you send. Uses save() so derived fields (feeLabel, classLevels) refresh. */
export const updateSchool: RequestHandler = async (req: Request, res: Response) => {
  const school = await School.findOne(byIdOrSlug(String(req.params['idOrSlug'])))
  if (!school) throw new AppError(404, 'School not found')
  school.set(req.body)
  await school.save()
  res.json({ success: true, data: school })
}

export const deleteSchool: RequestHandler = async (req: Request, res: Response) => {
  const school = await School.findOneAndDelete(byIdOrSlug(String(req.params['idOrSlug'])))
  if (!school) throw new AppError(404, 'School not found')
  // A deleted school takes its reviews, facilities and photos with it.
  await Promise.all([Review.deleteMany({ schoolId: school.id }), Facility.deleteMany({ schoolId: school.id }), Photo.deleteMany({ schoolId: school.id })])
  res.json({ success: true, data: school })
}
