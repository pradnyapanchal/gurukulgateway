import { Schema, model } from 'mongoose'

/** A 6-digit code sent to an email address or mobile number while someone fills in the school sign-up form.
 *  Only a keyed hash of the code is stored. verifiedAt = the person proved they own the address/number.
 *  consumedAt = the code (or the proof it produced) can never be used again. */
const schema = new Schema(
  {
    channel: { type: String, enum: ['email', 'phone'], required: true },
    target: { type: String, required: true, index: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    verifiedAt: { type: Date },
    consumedAt: { type: Date },
    ip: { type: String },
  },
  { timestamps: true },
)
schema.index({ createdAt: 1 }, { expireAfterSeconds: 86_400 }) // cleaned up after a day
export const SignupVerification = model('SignupVerification', schema)
