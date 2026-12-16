import { DonationRequest } from '../models/DonationRequest.js'
import { FoodDonation } from '../models/FoodDonation.js'
import { NGO } from '../models/NGO.js'
import { Notification } from '../models/Notification.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { emitNotification } from '../socket.js'

const DONATION_FIELDS =
  'foodName foodCategory quantity unit foodType preparationDate preparationTime storageCondition pickupAddress location freshnessScore urgencyLevel status image createdAt'

export const listMyRequests = asyncHandler(async (req, res) => {
  const { status } = req.query
  let filter = {}

  if (req.user.role === 'ngo') {
    const ngo = await NGO.findOne({ userId: req.user._id }).select('_id').lean()
    if (!ngo) return res.json({ success: true, data: [], pagination: { page: 1, limit: 50, total: 0 } })
    filter.ngoId = ngo._id
  } else if (req.user.role === 'donor') {
    const mine = await FoodDonation.find({ donorId: req.user._id }).select('_id').lean()
    filter.donationId = { $in: mine.map((d) => d._id) }
  } else if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Not allowed')
  }
  if (status) filter.status = status

  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50))

  const [items, total] = await Promise.all([
    DonationRequest.find(filter)
      .populate({
        path: 'donationId',
        select: DONATION_FIELDS,
        populate: { path: 'donorId', select: 'name' },
      })
      .populate({ path: 'ngoId', select: 'organizationName address location availabilityStatus verificationStatus' })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    DonationRequest.countDocuments(filter),
  ])

  res.json({ success: true, data: items, pagination: { page, limit, total } })
})

export const respondToRequest = asyncHandler(async (req, res) => {
  const { action, message } = req.body
  if (!['accept', 'reject'].includes(action)) {
    throw new ApiError(400, "action must be 'accept' or 'reject'")
  }

  const request = await DonationRequest.findById(req.params.id)
  if (!request) throw new ApiError(404, 'Request not found')
  if (request.status !== 'pending') {
    throw new ApiError(409, `Request already ${request.status}`)
  }

  const [donation, ngo] = await Promise.all([
    FoodDonation.findById(request.donationId),
    NGO.findById(request.ngoId),
  ])
  if (!donation || !ngo) throw new ApiError(404, 'Linked donation or NGO not found')

  const isNgoOwner = ngo.userId && ngo.userId.toString() === req.user._id.toString()
  const isDonor = donation.donorId.toString() === req.user._id.toString()
  const canRespond = isNgoOwner || req.user.role === 'admin' || (isDonor && action === 'reject')
  if (!canRespond) {
    throw new ApiError(403, 'Only the matched NGO (or admin) can respond to this request')
  }

  if (action === 'accept') {
    if (donation.status !== 'matched') {
      throw new ApiError(409, `Donation is no longer available for acceptance (status: ${donation.status})`)
    }
    request.status = 'accepted'
    donation.status = 'accepted'
  } else {
    request.status = 'rejected'
    // If this was the confirmed match and no other pending requests exist,
    // release the donation back to the pool.
    if (donation.status === 'matched') {
      const otherPending = await DonationRequest.countDocuments({
        donationId: donation._id,
        status: 'pending',
      })
      if (otherPending === 0) donation.status = 'available'
    }
  }
  if (message) request.message = message
  request.respondedAt = new Date()

  await Promise.all([request.save(), donation.save()])

  const notifyUserId = action === 'accept' ? donation.donorId : ngo.userId
  const title = action === 'accept' ? 'Donation request accepted' : 'Donation request declined'
  const notif = await Notification.create({
    userId: notifyUserId,
    type: action === 'accept' ? 'acceptance' : 'system',
    title,
    message:
      action === 'accept'
        ? `${ngo.organizationName} accepted your ${donation.foodName} donation.`
        : `${donation.foodName} request was declined${ngo.organizationName ? ` by ${ngo.organizationName}` : ''}.`,
    relatedId: donation._id,
    relatedModel: 'FoodDonation',
  }).catch(() => null)
  if (notif) emitNotification(notifyUserId, notif)

  await ActivityLog.create({
    actorId: req.user._id,
    action: `donationRequest.${action}ed`,
    entity: 'DonationRequest',
    entityId: request._id,
    details: { donationId: donation._id, ngoId: ngo._id },
  }).catch(() => {})

  res.json({ success: true, data: { request, donation } })
})
