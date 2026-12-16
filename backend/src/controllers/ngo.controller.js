import { NGO } from '../models/NGO.js'
import { User } from '../models/User.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { PickupAssignment } from '../models/PickupAssignment.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { ACTIVE_TASK_STATUSES } from '../services/volunteerService.js'
import { findAvailableDonationsForNgo } from '../services/matchingService.js'

const EDITABLE_FIELDS = [
  'organizationName',
  'registrationNumber',
  'address',
  'mapsLink',
  'serviceRadius',
  'receivingCapacity',
  'foodRequirements',
  'availabilityStatus',
]

const findMyNgo = async (userId) => {
  const ngo = await NGO.findOne({ userId }).lean()
  if (!ngo) throw new ApiError(404, 'No NGO profile found for this account')
  return ngo
}

/** Public directory of verified NGOs — used by the donor-facing directory page. */
export const listDirectory = asyncHandler(async (req, res) => {
  const ngos = await NGO.find({ verificationStatus: 'verified' })
    .select(
      'organizationName address mapsLink serviceRadius receivingCapacity foodRequirements availabilityStatus verificationStatus location createdAt',
    )
    .sort({ organizationName: 1 })
    .lean()
  res.json({ success: true, data: ngos })
})

export const getMyProfile = asyncHandler(async (req, res) => {
  const ngo = await findMyNgo(req.user._id)
  const user = await User.findById(req.user._id).select('name email phone isVerified').lean()
  res.json({ success: true, data: { ngo, user } })
})

export const updateMyProfile = asyncHandler(async (req, res) => {
  const updates = {}
  for (const key of EDITABLE_FIELDS) {
    if (req.body[key] !== undefined) updates[key] = req.body[key]
  }
  if (typeof updates.mapsLink === 'string') {
    updates.mapsLink = updates.mapsLink.trim().slice(0, 500) || undefined
  }
  if (updates.serviceRadius !== undefined) updates.serviceRadius = Number(updates.serviceRadius)
  if (updates.receivingCapacity !== undefined) updates.receivingCapacity = Number(updates.receivingCapacity)
  if (updates.foodRequirements !== undefined && !Array.isArray(updates.foodRequirements)) {
    throw new ApiError(400, 'foodRequirements must be an array')
  }
  if (updates.availabilityStatus !== undefined &&
      !['available', 'busy', 'offline'].includes(updates.availabilityStatus)) {
    throw new ApiError(400, 'Invalid availabilityStatus')
  }
  if (!Object.keys(updates).length) throw new ApiError(400, 'No valid fields to update')

  const ngo = await NGO.findOneAndUpdate({ userId: req.user._id }, updates, {
    new: true,
    runValidators: true,
  }).lean()
  if (!ngo) throw new ApiError(404, 'No NGO profile found for this account')
  res.json({ success: true, data: { ngo } })
})

/** Rough kg-equivalent for weight-like units; null for countable units. */
const toKg = (quantity, unit) => {
  const q = Number(quantity) || 0
  const u = String(unit ?? '').toLowerCase()
  if (u === 'grams' || u === 'g') return q / 1000
  if (u === 'kg') return q
  if (u === 'litres' || u === 'liters' || u === 'l') return q
  return null
}

/**
 * Real-time stats for the NGO dashboard: request counts, food received
 * (kg this month + last-7-days series), active pickups, and the number of
 * available donations this NGO is eligible for.
 */
export const getMyStats = asyncHandler(async (req, res) => {
  const ngo = await findMyNgo(req.user._id)

  const [requests, activePickups, available] = await Promise.all([
    DonationRequest.find({ ngoId: ngo._id })
      .populate({ path: 'donationId', select: 'quantity unit foodName status' })
      .lean(),
    PickupAssignment.countDocuments({
      ngoId: ngo._id,
      assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
    }),
    findAvailableDonationsForNgo(ngo, { limit: 100 }),
  ])

  const pendingRequests = requests.filter((r) => r.status === 'pending').length
  const acceptedRequests = requests.filter((r) => r.status === 'accepted')

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  let receivedKgThisMonth = 0
  let receivedItemsThisMonth = 0
  for (const r of acceptedRequests) {
    const d = r.donationId
    if (!d) continue
    const kg = toKg(d.quantity, d.unit)
    const when = r.respondedAt ?? r.createdAt
    if (kg != null && when && new Date(when) >= monthStart) receivedKgThisMonth += kg
    if (kg == null && when && new Date(when) >= monthStart) receivedItemsThisMonth += Number(d.quantity) || 0
  }
  receivedKgThisMonth = Math.round(receivedKgThisMonth * 100) / 100

  // Last 7 days (oldest → today) of accepted-request quantities, grouped by
  // the donation's own unit (kg, pieces, boxes, ...) so nothing is dropped.
  const localKey = (dt) => {
    const d = new Date(dt)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const days = []
  for (let i = 6; i >= 0; i--) {
    const day = new Date()
    day.setHours(0, 0, 0, 0)
    day.setDate(day.getDate() - i)
    days.push({ date: localKey(day), label: day.toLocaleDateString('en-US', { weekday: 'short' }), units: {} })
  }
  const dayIndex = new Map(days.map((d, i) => [d.date, i]))
  for (const r of acceptedRequests) {
    const d = r.donationId
    const when = r.respondedAt ?? r.createdAt
    if (!d || !when) continue
    const idx = dayIndex.get(localKey(when))
    if (idx == null) continue
    const unit = String(d.unit || 'items')
    days[idx].units[unit] = Math.round(((days[idx].units[unit] ?? 0) + (Number(d.quantity) || 0)) * 100) / 100
  }

  res.json({
    success: true,
    data: {
      pendingRequests,
      acceptedRequests: acceptedRequests.length,
      receivedKgThisMonth,
      receivedItemsThisMonth,
      activePickups,
      availableMatches: available.length,
      weeklyDistribution: days.map(({ label, units }) => ({ day: label, units })),
    },
  })
})
