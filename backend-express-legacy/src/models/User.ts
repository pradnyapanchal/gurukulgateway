import { Schema, model, type InferSchemaType } from 'mongoose'

export const ROLES = ['parent', 'school_owner', 'admin'] as const
export const USER_STATUSES = ['active', 'suspended', 'deleted'] as const

const userSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    classApplying: { type: String, trim: true }, // parents only
    passwordHash: { type: String, select: false }, // never sent to clients
    role: { type: String, enum: ROLES, default: 'parent', index: true },
    status: { type: String, enum: USER_STATUSES, default: 'active', index: true },
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false, transform: (_d, ret: Record<string, unknown>) => { ret['id'] = String(ret['_id']); delete ret['_id']; delete ret['passwordHash']; return ret } },
  },
)
userSchema.index({ firstName: 'text', lastName: 'text', email: 'text' })

export type UserDoc = InferSchemaType<typeof userSchema>
export const User = model('User', userSchema)
