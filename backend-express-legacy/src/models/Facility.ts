import { Schema, model, type InferSchemaType } from 'mongoose'
import { Counter } from './Counter'

/** Groups used on the profile page (same groups as the Ezyschooling school pages). */
export const FACILITY_GROUPS = [
  'Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
  'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other',
] as const

/** One facility of one school, e.g. "Swimming Pool" in "Sports and Fitness". */
const facilitySchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    schoolId: { type: Number, required: true, index: true },
    group: { type: String, enum: FACILITY_GROUPS, default: 'Other', index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', trim: true, maxlength: 1500 },
    available: { type: Boolean, default: true }, // false = shown as "No Gym"
    icon: { type: String, trim: true }, // emoji or image URL
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    id: false,
    toJSON: { versionKey: false, transform: (_d, ret: Record<string, unknown>) => { delete ret._id; return ret } },
  },
)

facilitySchema.index({ schoolId: 1, group: 1, name: 1 }, { unique: true })

facilitySchema.pre('validate', async function () {
  if (this.isNew && this.id == null) this.id = await Counter.next('facility')
})

export type FacilityDoc = InferSchemaType<typeof facilitySchema>
export const Facility = model('Facility', facilitySchema)
