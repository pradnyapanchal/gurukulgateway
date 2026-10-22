import { Schema, model } from 'mongoose'

/** The brand / trust an owner manages. Its schools and branches are School records with the same institutionId. One per owner. */
const schema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    trustName: { type: String, trim: true, maxlength: 200 },
    website: { type: String, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    foundedYear: { type: Number, min: 1500, max: 2100 },
  },
  { timestamps: true },
)
export const Institution = model('Institution', schema)
