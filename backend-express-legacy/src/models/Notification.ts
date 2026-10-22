import { Schema, model } from 'mongoose'

/** In-app message for the bell and pop-up. Deleted automatically after 90 days. */
const schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true }, // school.built | school.submitted | school.verified | school.approved | school.rejected ...
    title: { type: String, required: true },
    body: { type: String, default: '' },
    link: { type: String },
    readAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)
schema.index({ userId: 1, readAt: 1, createdAt: -1 })
schema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 86_400 })
export const Notification = model('Notification', schema)
