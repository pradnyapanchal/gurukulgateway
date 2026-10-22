import { Schema, model, type InferSchemaType } from 'mongoose'
import { Counter } from './Counter'

/** Facilities a parent can rate one by one (1-5). Add a key here and it works everywhere: API, summary and the profile page. */
export const RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports', 'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney'] as const

/** One parent review of a school. Linked to a school by its numeric `schoolId`. */
const reviewSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    schoolId: { type: Number, required: true, index: true },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, default: 'Parent', trim: true }, // Parent / Student / Alumnus / Teacher
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 200 },
    text: { type: String, default: '', trim: true, maxlength: 3000 },
    // Optional breakdown shown as the "Rating by parameter" bars.
    ratings: Object.fromEntries(RATING_KEYS.map((k) => [k, { type: Number, min: 1, max: 5 }])),
    verified: { type: Boolean, default: false },
    helpful: { type: Number, min: 0, default: 0 },
    reviewedOn: { type: Date, default: Date.now },
    source: { type: String, trim: true }, // e.g. "Ezyschooling"
    status: { type: String, enum: ['published', 'pending', 'hidden'], default: 'published', index: true },
  },
  {
    timestamps: true,
    id: false,
    toJSON: { versionKey: false, transform: (_d, ret: Record<string, unknown>) => { delete ret._id; return ret } },
  },
)

reviewSchema.index({ schoolId: 1, reviewedOn: -1 })

reviewSchema.pre('validate', async function () {
  if (this.isNew && this.id == null) this.id = await Counter.next('review')
})

export type ReviewDoc = InferSchemaType<typeof reviewSchema>
export const Review = model('Review', reviewSchema)
