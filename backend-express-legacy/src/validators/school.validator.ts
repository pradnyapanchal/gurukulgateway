import { z } from 'zod'
import { GENDERS, SCHOOL_TYPES } from '../models/School'

const bool = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')])

/** Body for POST /api/schools. Only the first group is required; everything else has a default. */
export const createSchoolSchema = z.object({
  name: z.string().trim().min(2).max(200),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  type: z.enum(SCHOOL_TYPES),
  classes: z.string().trim().min(1).max(40),

  area: z.string().trim().max(150).optional(),
  boards: z.array(z.string().trim().min(1)).max(10).optional(),
  gender: z.enum(GENDERS).optional(),
  session: z.string().trim().max(20).optional(),
  description: z.string().trim().max(3000).optional(),
  hostel: z.boolean().optional(),
  rating: z.number().min(0).max(5).optional(),
  reviews: z.number().int().min(0).optional(),
  feeMin: z.number().min(0).optional(),
  feeMax: z.number().min(0).optional(),
  admissionsOpen: z.boolean().optional(),
  international: z.boolean().optional(),
  partner: z.boolean().optional(),
  categories: z.array(z.string().trim().min(1)).max(20).optional(),
  facilities: z.array(z.string().trim().min(1)).max(30).optional(),
  image: z.string().trim().max(500).optional(),
  sourceUrl: z.url().optional(),
  slug: z.string().trim().min(2).max(250).optional(),

  views: z.number().int().min(0).optional(),
  parentRating: z.number().min(0).max(5).optional(),
  address: z.string().trim().max(400).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  founded: z.number().int().min(1500).max(2100).optional(),
  highlights: z.array(z.string().trim().min(1)).max(20).optional(),
  gallery: z.array(z.string().trim().min(1)).max(40).optional(),
  videos: z.array(z.object({ title: z.string().trim().min(1), youtubeId: z.string().trim().length(11).optional() })).max(10).optional(),
  alumni: z.array(z.object({ name: z.string().trim().min(1), batch: z.string().optional(), rank: z.string().optional(), wentTo: z.string().trim().min(1), photo: z.string().optional() })).max(20).optional(),
  studentTeacherRatio: z.string().trim().max(20).optional(),
  campusSize: z.string().trim().max(40).optional(),
  boardingType: z.string().trim().max(40).optional(),
  medium: z.string().trim().max(60).optional(),
  academicSession: z.string().trim().max(40).optional(),
  languages: z.array(z.string().trim().min(1)).max(15).optional(),
  applicationFee: z.number().min(0).optional(),
  email: z.string().trim().max(120).optional(),
  website: z.string().trim().max(250).optional(),
  phone: z.string().trim().max(40).optional(),
  awards: z.array(z.string().trim().min(1)).max(20).optional(),
  ratingParameters: z.record(z.string(), z.number().min(0).max(5)).optional(),
  results: z.array(z.object({ year: z.number().int(), board: z.string(), level: z.string(), passPercent: z.number().min(0).max(100), distinction: z.number().min(0).max(100).optional(), topScore: z.string().optional() })).max(20).optional(),
})

/** PATCH: any subset of the create fields, but at least one. */
export const updateSchoolSchema = createSchoolSchema.partial().refine((v) => Object.keys(v).length > 0, {
  message: 'Send at least one field to update',
})

/** Query string for GET /api/schools. */
export const listQuerySchema = z.object({
  q: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  type: z.enum(SCHOOL_TYPES).optional(),
  board: z.string().trim().optional(),
  gender: z.enum(GENDERS).optional(),
  minFee: z.coerce.number().min(0).optional(),
  maxFee: z.coerce.number().min(0).optional(),
  admissionsOpen: bool.optional(),
  hostel: bool.optional(),
  sort: z.enum(['rating', '-rating', 'fee', '-fee', 'name', '-name', 'newest']).default('-rating'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
export type ListQuery = z.infer<typeof listQuerySchema>
