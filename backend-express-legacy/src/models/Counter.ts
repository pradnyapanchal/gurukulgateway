import { Schema, model } from 'mongoose'

interface CounterDoc { _id: string; seq: number }
const counterSchema = new Schema<CounterDoc>({ _id: { type: String }, seq: { type: Number, default: 0 } })
const CounterModel = model<CounterDoc>('Counter', counterSchema)

/** Atomic auto-increment, used to give every school a small numeric id. */
export const Counter = {
  async next(key: string): Promise<number> {
    const doc = await CounterModel.findByIdAndUpdate(key, { $inc: { seq: 1 } }, { returnDocument: 'after', upsert: true })
    if (!doc) throw new Error(`Could not generate id for ${key}`)
    return doc.seq
  },
  async reset(key: string): Promise<void> {
    await CounterModel.deleteOne({ _id: key })
  },
  /** Make sure the next id is above the highest existing one (used after seeding/imports). */
  async ensureAtLeast(key: string, value: number): Promise<void> {
    await CounterModel.updateOne({ _id: key }, { $max: { seq: value } }, { upsert: true })
  },
}
