import { connectDb, disconnectDb } from '../config/db'
import { User } from '../models/User'
import { hashPassword } from '../utils/auth'

/** Usage: npm run create-admin -- you@example.com "StrongPassword123" "First" "Last" */
async function main() {
  const [email, password, firstName = 'Admin', lastName = 'User'] = process.argv.slice(2)
  if (!email || !password || password.length < 12) { console.error('Usage: npm run create-admin -- <email> <password (12+ chars)> [first] [last]'); process.exit(1) }
  await connectDb()
  await User.updateOne({ email: email.toLowerCase() }, { $set: { firstName, lastName, role: 'admin', status: 'active', emailVerified: true, passwordHash: await hashPassword(password) } }, { upsert: true })
  console.log(`Admin ready: ${email}`)
  await disconnectDb()
}
main().catch((e) => { console.error(e); process.exit(1) })
