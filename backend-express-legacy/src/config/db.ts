import mongoose from 'mongoose'
import { env } from './env'

export async function connectDb(): Promise<void> {
  mongoose.set('strictQuery', true)
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  console.log(`MongoDB connected: ${mongoose.connection.name}`)
}

export const disconnectDb = (): Promise<void> => mongoose.disconnect()
