import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from './asyncHandler.js'

export const authMiddleware = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    throw new ApiError(401, 'Authentication required')
  }

  let payload
  try {
    payload = jwt.verify(token, env.jwtSecret)
  } catch {
    throw new ApiError(401, 'Invalid or expired token')
  }

  const user = await User.findById(payload.userId ?? payload.id).select('-password')
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account not found or inactive')
  }

  req.user = user
  next()
})
