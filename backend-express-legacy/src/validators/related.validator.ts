import { z } from 'zod'
import { FACILITY_GROUPS } from '../models/Facility'
import { PHOTO_CATEGORIES } from '../models/Photo'
import { RATING_KEYS } from '../models/Review'

const score = z.number().min(1).max(5)

export const createReviewSchema = z.object({
  schoolId: z.number().int().min(1).optional(), // optional on /schools/:id/reviews (taken from the URL)
  author: z.string().trim().min(1).max(120),
  role: z.string().trim().max(40).optional(),
  rating: score,
  title: z.string().trim().max(200).optional(),
  text: z.string().trim().max(3000).optional(),
  ratings: z.object(Object.fromEntries(RATING_KEYS.map((k) => [k, score.optional()]))).optional(),
  verified: z.boolean().optional(),
  helpful: z.number().int().min(0).optional(),
  reviewedOn: z.coerce.date().optional(),
  source: z.string().trim().max(80).optional(),
  status: z.enum(['published', 'pending', 'hidden']).optional(),
})
export const updateReviewSchema = createReviewSchema.partial().refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field to update' })

export const createFacilitySchema = z.object({
  schoolId: z.number().int().min(1).optional(),
  group: z.enum(FACILITY_GROUPS).optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1500).optional(),
  available: z.boolean().optional(),
  icon: z.string().trim().max(500).optional(),
  sortOrder: z.number().int().optional(),
})
export const updateFacilitySchema = createFacilitySchema.partial().refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field to update' })

export const createPhotoSchema = z.object({
  schoolId: z.number().int().min(1).optional(),
  url: z.string().trim().min(1).max(1000),
  caption: z.string().trim().max(200).optional(),
  category: z.enum(PHOTO_CATEGORIES).optional(),
  isCover: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
})
export const updatePhotoSchema = createPhotoSchema.partial().refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field to update' })

export const relatedListQuery = z.object({
  schoolId: z.coerce.number().int().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  // reviews
  status: z.enum(['published', 'pending', 'hidden']).optional(),
  minRating: z.coerce.number().min(1).max(5).optional(),
  sort: z.enum(['newest', 'oldest', 'helpful', 'rating', '-rating']).default('newest'),
  // facilities
  group: z.enum(FACILITY_GROUPS).optional(),
  // photos
  category: z.enum(PHOTO_CATEGORIES).optional(),
})
