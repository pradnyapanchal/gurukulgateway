import { Schema, model, type InferSchemaType } from 'mongoose'
import { Counter } from './Counter'

export const PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium', 'Safety', 'Activities', 'Other'] as const

/** One photo of one school (full URL, or a path under frontend/public/schools/). */
const photoSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    schoolId: { type: Number, required: true, index: true },
    url: { type: String, required: true, trim: true },
    caption: { type: String, default: '', trim: true, maxlength: 200 },
    category: { type: String, enum: PHOTO_CATEGORIES, default: 'Other' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    role: { type: String, enum: ['logo', 'cover', 'gallery'], default: 'gallery' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved', index: true }, // older photos stay public
    reviewNote: { type: String, trim: true },
    reviewedAt: { type: Date },
    fileId: { type: String }, // ImageKit file id, needed to delete the file
    isCover: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    id: false,
    toJSON: { versionKey: false, transform: (_d, ret: Record<string, unknown>) => { delete ret._id; return ret } },
  },
)

photoSchema.index({ schoolId: 1, url: 1 }, { unique: true })

photoSchema.pre('validate', async function () {
  if (this.isNew && this.id == null) this.id = await Counter.next('photo')
})

export type PhotoDoc = InferSchemaType<typeof photoSchema>
export const Photo = model('Photo', photoSchema)
