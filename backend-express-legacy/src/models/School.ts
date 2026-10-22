import { Schema, model, type InferSchemaType } from 'mongoose'
import { Counter } from './Counter'
import { classLevelsFor, feeLabelFor, initialsFor, slugFor } from '../utils/schoolHelpers'

export const SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School'] as const
export const GENDERS = ['Co-ed', 'Boys', 'Girls'] as const

/**
 * Field names match `ListedSchool` in the frontend (components/schools/types.ts),
 * so the JSON from this API can be dropped straight into the listing + profile pages.
 */
const alumnusSchema = new Schema({ name: String, batch: String, rank: String, wentTo: String, photo: String }, { _id: false })
const videoSchema = new Schema({ title: String, youtubeId: String }, { _id: false })
const resultSchema = new Schema({ year: Number, board: String, level: String, passPercent: Number, distinction: Number, topScore: String }, { _id: false })

const schoolSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true }, // numeric id used by the frontend, auto-assigned
    slug: { type: String, unique: true, index: true }, // url-friendly, derived from name + area + city
    name: { type: String, required: true, trim: true, index: true },
    initials: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true, index: true },
    area: { type: String, default: '', trim: true },
    type: { type: String, enum: SCHOOL_TYPES, required: true, index: true },
    boards: { type: [String], default: [], index: true },
    classes: { type: String, required: true, trim: true }, // e.g. "Nursery - 12"
    classLevels: { type: [String], default: [] },
    gender: { type: String, enum: GENDERS, default: 'Co-ed' },
    session: { type: String, default: '2027-28' },
    description: { type: String, default: '' },
    hostel: { type: Boolean, default: false },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviews: { type: Number, min: 0, default: 0 },
    feeMin: { type: Number, min: 0, default: 0 }, // yearly, rupees (0 = not disclosed)
    feeMax: { type: Number, min: 0, default: 0 },
    feeLabel: { type: String },
    // Moderation. Existing schools default to "approved"; new registrations start "pending".
    status: { type: String, enum: ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived'], default: 'approved', index: true },
    institutionId: { type: Schema.Types.ObjectId, ref: 'Institution', index: true },
    verification: { // demo-grade checks; the plan (file 05) replaces the one-time codes with real providers
      level: { type: String, enum: ['none', 'contact', 'official'], default: 'none' },
      udiseCode: { type: String, trim: true },
      emailVerifiedAt: { type: Date },
      phoneVerifiedAt: { type: Date },
    },
    logo: { type: String },
    pinRecommended: { type: Boolean, default: false }, // admin pin: shown first in Recommended
    branchName: { type: String, trim: true }, // set when the owner has several campuses
    isMainCampus: { type: Boolean, default: true },
    reviewNote: { type: String, trim: true }, // last admin decision note, shown to the owner
    submittedAt: { type: Date },
    verified: { type: Boolean, default: false },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    admissionsOpen: { type: Boolean, default: true },
    international: { type: Boolean, default: false },
    partner: { type: Boolean, default: false },
    categories: { type: [String], default: [] },
    facilities: { type: [String], default: [] },
    image: { type: String }, // path in the frontend /public/schools/ or a full URL
    sourceUrl: { type: String }, // where the data was collected from
    views: { type: Number, min: 0 }, // profile views shown on cards and the profile page
    parentRating: { type: Number, min: 0, max: 5 }, // average of parent reviews (the headline `rating` is the listing-site rating)
    address: { type: String, trim: true },
    lat: { type: Number },
    lng: { type: Number },
    founded: { type: Number },
    highlights: { type: [String], default: [] },
    gallery: { type: [String], default: [] }, // real photo URLs: campus, classrooms, labs, sports
    videos: { type: [videoSchema], default: [] }, // YouTube ids
    alumni: { type: [alumnusSchema], default: [] }, // top achievers and where they went next
    results: { type: [resultSchema], default: [] }, // board exam results by year
    // Quick facts / contact (shown in Overview and Address & Contact)
    studentTeacherRatio: { type: String, trim: true }, // "7:1"
    campusSize: { type: String, trim: true }, // "350 Acres"
    boardingType: { type: String, trim: true }, // Full Boarding / Day Cum Boarding / Day
    medium: { type: String, trim: true },
    academicSession: { type: String, trim: true }, // "June to April"
    languages: { type: [String], default: [] },
    applicationFee: { type: Number, min: 0 },
    email: { type: String, trim: true },
    website: { type: String, trim: true },
    phone: { type: String, trim: true },
    awards: { type: [String], default: [] },
    ratingParameters: { type: Map, of: Number, default: undefined }, // e.g. { sports: 5, extracurriculars: 4.9, valueForMoney: 4.2 }
  },
  {
    timestamps: true,
    id: false, // we define our own numeric `id` field, so skip mongoose's built-in string id virtual
    toJSON: {
      flattenMaps: true, // ratingParameters is a Map; send it as a plain object
      versionKey: false,
      transform: (_doc, ret: Record<string, unknown>) => { delete ret._id; return ret },
    },
  },
)

schoolSchema.index({ name: 'text', city: 'text', area: 'text', state: 'text' })
schoolSchema.index({ feeMin: 1, feeMax: 1 })

/** Fills id / slug / derived display fields before every save, so callers only send the essentials. */
schoolSchema.pre('validate', async function () {
  if (this.isNew && this.id == null) this.id = await Counter.next('school')
  if (!this.slug) this.slug = slugFor(this.name, this.area, this.city)
  if (!this.initials) this.initials = initialsFor(this.name)
  if (this.isModified('classes') || this.classLevels.length === 0) this.classLevels = classLevelsFor(this.classes)
  if (this.isModified('feeMin') || this.isModified('feeMax') || !this.feeLabel) this.feeLabel = feeLabelFor(this.feeMin, this.feeMax)
  if (this.feeMax < this.feeMin) this.feeMax = this.feeMin
})

export type SchoolDoc = InferSchemaType<typeof schoolSchema>
export const School = model('School', schoolSchema)
