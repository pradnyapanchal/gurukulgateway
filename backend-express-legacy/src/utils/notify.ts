import type { Types } from 'mongoose'
import { Notification } from '../models/Notification'
import { User } from '../models/User'

/** Creates an in-app notification. Never throws: a failure here must not undo the real action. */
export async function notify(userId: Types.ObjectId | string | undefined | null, type: string, title: string, body = '', link?: string) {
  if (!userId) return
  try { await Notification.create({ userId, type, title, body, ...(link ? { link } : {}) }) } catch (e) { console.error('notify failed:', e) }
}

/** One notification for every active admin. */
export async function notifyAdmins(type: string, title: string, body = '', link?: string) {
  const admins = await User.find({ role: 'admin', status: 'active' }).select('_id')
  await Promise.all(admins.map((a) => notify(a._id, type, title, body, link)))
}
