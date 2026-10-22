import { createApp } from './app'
import { connectDb, disconnectDb } from './config/db'
import { env } from './config/env'
import { Counter } from './models/Counter'
import { School } from './models/School'

/** Gives every school a numeric id (and slug) if it was inserted straight into MongoDB without them. */
async function backfillSchoolIds() {
  const top = await School.findOne({ id: { $type: 'number' } }).sort({ id: -1 }).select('id')
  await Counter.ensureAtLeast('school', top?.id ?? 0)
  const broken = await School.find({ $or: [{ id: { $exists: false } }, { id: null }, { slug: { $exists: false } }, { slug: null }] })
  for (const doc of broken) await doc.save() // the pre-validate hook fills id / slug / initials
  if (broken.length > 0) console.log(`Backfilled id/slug for ${broken.length} school(s)`)
}

async function main() {
  await connectDb()
  await backfillSchoolIds()
  const server = createApp().listen(env.PORT, () => console.log(`API running on http://localhost:${env.PORT}/api`))

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down`)
    server.close(() => disconnectDb().finally(() => process.exit(0)))
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

main().catch((err) => { console.error('Failed to start:', err); process.exit(1) })
