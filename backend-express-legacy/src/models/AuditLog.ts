import { Schema, model } from 'mongoose'

/** Who did what to which record. Never put secrets in `meta`. */
const schema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    action: { type: String, required: true, index: true }, // e.g. "user.suspend"
    targetType: { type: String, required: true },
    targetId: { type: String, required: true },
    meta: { type: Schema.Types.Mixed },
    ip: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)
export const AuditLog = model('AuditLog', schema)
