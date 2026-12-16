import { Volunteer } from '../models/Volunteer.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

/**
 * Volunteer directory for donors — all volunteers joined with their user
 * profile (name/phone), availability, vehicle and completed-task count.
 * Mounted at /api/v1/volunteers BEFORE the generic resource router, so this
 * GET / takes precedence for listings.
 */
export const listVolunteers = asyncHandler(async (req, res) => {
  const volunteers = await Volunteer.find({})
    .populate({ path: 'userId', select: 'name email phone isActive isVerified' })
    .sort({ createdAt: -1 })
    .lean()

  const data = volunteers
    .filter((v) => v.userId && v.userId.isActive !== false)
    .map((v) => ({
      _id: v._id,
      userId: v.userId?._id,
      name: v.userId?.name ?? 'Volunteer',
      phone: v.userId?.phone,
      email: v.userId?.email,
      isVerified: v.userId?.isVerified === true,
      vehicleType: v.vehicleType,
      availabilityStatus: v.availabilityStatus,
      completedTasks: Array.isArray(v.completedTasks) ? v.completedTasks.length : 0,
      activeTasks: Array.isArray(v.assignedTasks) ? v.assignedTasks.length : 0,
      currentLocation: v.currentLocation,
      createdAt: v.createdAt,
    }))

  res.json({ success: true, data })
})

const findMyVolunteer = async (userId) => {
  const volunteer = await Volunteer.findOne({ userId }).lean()
  if (!volunteer) throw new ApiError(404, 'No volunteer profile found for this account')
  return volunteer
}

export const getMyVolunteer = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only volunteers can access this endpoint')
  }
  const volunteer = await findMyVolunteer(req.user._id)
  const user = await User.findById(req.user._id).select('name email phone isVerified').lean()
  res.json({ success: true, data: { volunteer, user } })
})

export const updateMyVolunteer = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only volunteers can update this profile')
  }
  const { vehicleType, availabilityStatus } = req.body
  const updates = {}
  if (vehicleType !== undefined) {
    if (!['bike', 'bicycle', 'car', 'van', 'on-foot'].includes(vehicleType)) {
      throw new ApiError(400, 'Invalid vehicleType')
    }
    updates.vehicleType = vehicleType
  }
  if (availabilityStatus !== undefined) {
    if (!['available', 'busy', 'offline'].includes(availabilityStatus)) {
      throw new ApiError(400, 'Invalid availabilityStatus')
    }
    updates.availabilityStatus = availabilityStatus
  }
  if (!Object.keys(updates).length) throw new ApiError(400, 'No valid fields to update')

  const volunteer = await Volunteer.findOneAndUpdate(
    { userId: req.user._id },
    updates,
    { new: true, runValidators: true },
  ).lean()
  if (!volunteer) throw new ApiError(404, 'No volunteer profile found for this account')
  res.json({ success: true, data: { volunteer } })
})
