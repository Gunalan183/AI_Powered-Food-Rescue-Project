import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'
import { env } from './config/env.js'
import { User } from './models/User.js'
import { NGO } from './models/NGO.js'
import { PickupAssignment } from './models/PickupAssignment.js'
import { Volunteer } from './models/Volunteer.js'

let io = null

export const emitToUser = (userId, event, payload) => {
  if (io && userId) io.to(`user:${userId.toString()}`).emit(event, payload)
}

export const emitNotification = (userId, notification) => {
  emitToUser(userId, 'notification', {
    id: notification._id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    relatedId: notification.relatedId,
    relatedModel: notification.relatedModel,
    createdAt: notification.createdAt,
  })
}

export const initSocket = (server) => {
  io = new Server(server, {
    cors: { origin: env.clientUrl, credentials: true },
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token
      if (!token) return next(new Error('Authentication required'))
      const decoded = jwt.verify(token, env.jwtSecret)
      const user = await User.findById(decoded.userId ?? decoded.id).select('_id role isActive').lean()
      if (!user || !user.isActive) return next(new Error('Invalid user'))
      socket.data.user = user
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    const user = socket.data.user
    socket.join(`user:${user._id.toString()}`)
    console.log(`Socket connected: ${socket.id} (user ${user._id})`)

    // Volunteer location updates — only accepted for active assignments and
    // only while the volunteer has explicitly chosen to share.
    socket.on('location:update', async ({ taskId, lat, lng }) => {
      try {
        if (typeof lat !== 'number' || typeof lng !== 'number') return
        const task = await PickupAssignment.findById(taskId).lean()
        if (!task || task.volunteerId?.toString() !== user._id.toString()) return
        if (!['accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo'].includes(task.assignmentStatus)) return

        await Volunteer.findOneAndUpdate(
          { userId: user._id },
          { currentLocation: { type: 'Point', coordinates: [lng, lat] } },
        )

        const payload = {
          taskId: task._id.toString(),
          volunteerId: user._id.toString(),
          lat,
          lng,
          at: new Date().toISOString(),
        }
        // Notify donor + NGO so their dashboards can reflect the position.
        emitToUser(task.donorId, 'task.location', payload)
        const ngoDoc = await NGO.findById(task.ngoId).select('userId').lean()
        if (ngoDoc?.userId) emitToUser(ngoDoc.userId, 'task.location', payload)
      } catch (err) {
        console.error('location:update failed', err.message)
      }
    })

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`)
    })
  })

  return io
}

export const getIO = () => io
