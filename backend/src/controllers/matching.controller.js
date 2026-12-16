import { FoodDonation } from '../models/FoodDonation.js'
import { NGO } from '../models/NGO.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { Notification } from '../models/Notification.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { emitNotification } from '../socket.js'
import { findMatchingNGOs, findAvailableDonationsForNgo, MATCHING_WEIGHTS } from '../services/matchingService.js'

const loadDonationForMatching = async (req) => {
  const donation = await FoodDonation.findById(req.params.id)
  if (!donation) throw new ApiError(404, 'Donation not found')
  const isOwner = donation.donorId.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the donor or an admin can match this donation')
  }
  return donation
}

export const suggestNGOs = asyncHandler(async (req, res) => {
  const donation = await loadDonationForMatching(req)
  if (donation.status !== 'available') {
    throw new ApiError(409, `Matching is only available for "available" donations (current: ${donation.status})`)
  }
  const matches = await findMatchingNGOs(donation)
  res.json({
    success: true,
    data: {
      donation: {
        _id: donation._id,
        foodName: donation.foodName,
        foodCategory: donation.foodCategory,
        quantity: donation.quantity,
        unit: donation.unit,
        urgencyLevel: donation.urgencyLevel,
        freshnessScore: donation.freshnessScore,
      },
      weights: MATCHING_WEIGHTS,
      matches,
    },
  })
})

/**
 * NGO-side browse: 'available' donations this NGO is eligible for, scored
 * with the same matching weights — shown before any donor formally matches.
 */
export const listAvailableForNgo = asyncHandler(async (req, res) => {
  if (req.user.role !== 'ngo' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only NGOs can browse available donations')
  }
  const ngo = await NGO.findOne({ userId: req.user._id }).lean()
  if (!ngo) throw new ApiError(404, 'No NGO profile found for this account')

  const items = await findAvailableDonationsForNgo(ngo)
  res.json({
    success: true,
    data: items.map((i) => ({
      donation: i.donation,
      matchScore: i.matchScore,
      distanceKm: i.distanceKm,
      breakdown: i.breakdown,
    })),
  })
})

export const confirmMatch = asyncHandler(async (req, res) => {
  const donation = await loadDonationForMatching(req)
  if (donation.status !== 'available') {
    throw new ApiError(409, `Donation cannot be matched while status is "${donation.status}"`)
  }

  const { ngoId, message } = req.body
  if (!ngoId) throw new ApiError(400, 'ngoId is required')

  const ngo = await NGO.findById(ngoId).lean()
  if (!ngo) throw new ApiError(404, 'NGO not found')

  // Re-validate eligibility at confirm time (state may have changed).
  const matches = await findMatchingNGOs(donation, { limit: 50 })
  const eligible = matches.some((m) => m.ngo._id.toString() === ngo._id.toString())
  if (!eligible) {
    throw new ApiError(409, 'This NGO is no longer eligible for matching')
  }

  const existing = await DonationRequest.findOne({
    donationId: donation._id,
    ngoId: ngo._id,
    status: { $in: ['pending', 'accepted'] },
  })
  if (existing) throw new ApiError(409, 'A pending or accepted request already exists for this NGO')

  const request = await DonationRequest.create({
    donationId: donation._id,
    ngoId: ngo._id,
    status: 'pending',
    message,
  })

  donation.status = 'matched'
  await donation.save()

  if (ngo.userId) {
    const notif = await Notification.create({
      userId: ngo.userId,
      type: 'match',
      title: 'New donation match',
      message: `You have been matched with a ${donation.foodName} donation (${donation.quantity} ${donation.unit}).`,
      relatedId: donation._id,
      relatedModel: 'FoodDonation',
    }).catch(() => null)
    if (notif) emitNotification(ngo.userId, notif)
  }
  await ActivityLog.create({
    actorId: req.user._id,
    action: 'donation.matched',
    entity: 'FoodDonation',
    entityId: donation._id,
    details: { ngoId: ngo._id, requestId: request._id },
  }).catch(() => {})

  res.status(201).json({
    success: true,
    message: 'Match request sent to NGO',
    data: { request, donation },
  })
})
