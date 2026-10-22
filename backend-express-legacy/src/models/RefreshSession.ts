import { Schema, Types, model } from 'mongoose'

/** One row per refresh token. Only the SHA-256 hash is stored, never the token itself. */
const schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    familyId: { type: String, required: true, index: true }, // all tokens from one login share a family
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
    userAgent: { type: String },
    ip: { type: String },
  },
  { timestamps: true },
)
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }) // MongoDB deletes expired rows itself
export type SessionId = Types.ObjectId
export const RefreshSession = model('RefreshSession', schema)
