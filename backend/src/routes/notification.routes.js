import { Router } from 'express'
import { Notification } from '../models/Notification.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = Router()
router.use(authMiddleware)

router.get('/mine', asyncHandler(async (req, res) => {
  const { unread } = req.query
  const filter = { userId: req.user._id }
  if (unread === 'true') filter.isRead = false
  const items = await Notification.find(filter).sort({ createdAt: -1 }).limit(100).lean()
  const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false })
  res.json({ success: true, data: { notifications: items, unreadCount } })
}))

router.post('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true })
  res.json({ success: true, message: 'All notifications marked as read' })
}))

router.post('/:id/read', asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true },
  )
  if (!n) throw new ApiError(404, 'Notification not found')
  res.json({ success: true, data: { notification: n } })
}))

export default router
