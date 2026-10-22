import { Router } from 'express'
import { Types } from 'mongoose'
import { authenticate } from '../middleware/auth'
import { Notification } from '../models/Notification'

const router = Router()
router.use(authenticate)

/** The signed-in user's latest notifications plus the unread count. Used by the bell and the pop-up. */
router.get('/', async (req, res) => {
  const [data, unread] = await Promise.all([
    Notification.find({ userId: req.user!._id }).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ userId: req.user!._id, readAt: { $exists: false } }),
  ])
  res.json({ success: true, data, unread })
})
router.post('/read-all', async (req, res) => {
  await Notification.updateMany({ userId: req.user!._id, readAt: { $exists: false } }, { readAt: new Date() })
  res.json({ success: true })
})
router.post('/:id/read', async (req, res) => {
  if (Types.ObjectId.isValid(String(req.params['id']))) await Notification.updateOne({ _id: req.params['id'], userId: req.user!._id }, { readAt: new Date() })
  res.json({ success: true })
})
export default router
