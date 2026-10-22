import { Schema, model } from 'mongoose'
import { SCHOOL_TYPES } from './School'

export const REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended'] as const

const schema = new Schema(
  {
    schoolName: { type: String, required: true, trim: true, maxlength: 160 },
    schoolType: { type: String, enum: SCHOOL_TYPES, required: true },
    schoolEmail: { type: String, required: true, lowercase: true, trim: true },
    schoolPhone: { type: String, required: true, trim: true },
    website: { type: String, trim: true },
    ownerName: { type: String, required: true, trim: true },
    ownerEmail: { type: String, lowercase: true, trim: true }, // the admin's login email, shown to the reviewer
    ownerPhone: { type: String, trim: true },
    emailVerified: { type: Boolean, default: false }, // proven with a one-time code during sign-up
    phoneVerified: { type: Boolean, default: false },
    consentAt: { type: Date }, // when the terms and conditions were accepted
    signupIp: { type: String },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    state: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    locality: { type: String, default: '', trim: true },
    address: { type: String, required: true, trim: true },
    status: { type: String, enum: REGISTRATION_STATUSES, default: 'pending', index: true },
    verified: { type: Boolean, default: false }, // approval does NOT imply verification
    reviewNote: { type: String },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    schoolId: { type: Number }, // numeric School.id, set when approved
  },
  { timestamps: true, toJSON: { versionKey: false, transform: (_d, ret: Record<string, unknown>) => { ret['id'] = String(ret['_id']); delete ret['_id']; return ret } } },
)
export const SchoolRegistration = model('SchoolRegistration', schema)
