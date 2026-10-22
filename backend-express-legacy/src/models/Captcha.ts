import { Schema, model } from 'mongoose'

/** One captcha challenge. Only a keyed hash of the answer is stored, never the answer itself. Single use, 5 minutes. */
const schema = new Schema(
  {
    cid: { type: String, required: true, unique: true },
    answerHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
  },
  { timestamps: true },
)
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 60 }) // MongoDB removes the row a minute after it expires
export const Captcha = model('Captcha', schema)
