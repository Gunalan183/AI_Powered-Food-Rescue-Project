import crypto from 'node:crypto'
import { PickupAssignment } from '../models/PickupAssignment.js'
import { FoodDonation } from '../models/FoodDonation.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { NGO } from '../models/NGO.js'
import { Volunteer } from '../models/Volunteer.js'
import { Notification } from '../models/Notification.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { findMatchingVolunteers, estimateTrip, ACTIVE_TASK_STATUSES } from '../services/volunteerService.js'
import { getTrip } from '../services/routingService.js'
import { emitNotification } from '../socket.js'
import { coordsOf } from '../utils/geo.js'
import { saveImage } from '../utils/imageStorage.js'

const TASK_ORDER = [
  'assigned',
  'accepted',
  'going_to_pickup',
  'arrived_at_pickup',
  'food_collected',
  'going_to_ngo',
  'awaiting_proof',
  'delivered',
  'completed',
]
const TERMINAL_STATUSES = ['completed', 'cancelled', 'rejected']

const DONATION_FIELDS =
  'foodName foodCategory quantity unit foodType preparationDate preparationTime storageCondition pickupAddress mapsLink location freshnessScore urgencyLevel status image createdAt'

const notify = async (userId, type, title, message, relatedId) => {
  if (!userId) return
  const n = await Notification.create({
    userId, type, title, message, relatedId, relatedModel: 'PickupAssignment',
  }).catch(() => null)
  if (n) emitNotification(userId, n)
}

const logActivity = (actorId, action, entityId, details) =>
  ActivityLog.create({ actorId, action, entity: 'PickupAssignment', entityId, details }).catch(() => {})

const loadDonationContext = async (donationId) => {
  const donation = await FoodDonation.findById(donationId)
  if (!donation) throw new ApiError(404, 'Donation not found')
  const accepted = await DonationRequest.findOne({ donationId: donation._id, status: 'accepted' })
    .populate({ path: 'ngoId', select: 'organizationName address location userId' })
    .lean()
  if (!accepted?.ngoId) {
    throw new ApiError(409, 'Donation has no accepted NGO yet — volunteer assignment requires an accepted donation')
  }
  return { donation, ngo: accepted.ngoId }
}

const canManageAssignment = (donation, ngo, user) => {
  if (user.role === 'admin') return true
  if (donation.donorId.toString() === user._id.toString()) return true
  if (ngo.userId && ngo.userId.toString() === user._id.toString()) return true
  return false
}

export const suggestVolunteers = asyncHandler(async (req, res) => {
  const { donation } = await loadDonationContext(req.params.donationId)
  if (donation.status !== 'accepted' && donation.status !== 'volunteer_assigned') {
    throw new ApiError(409, `Assignment requires an accepted donation (current: ${donation.status})`)
  }
  const matches = await findMatchingVolunteers(donation)
  res.json({
    success: true,
    data: { donation: { _id: donation._id, foodName: donation.foodName }, matches },
  })
})

const buildAssignment = async (donation, ngo, volunteer) => {
  const trip = estimateTrip(donation, volunteer)

  // Try a real OSRM road route: volunteer → pickup → NGO.
  const stops = [volunteer.currentLocation, donation.location, ngo.location]
    .map(coordsOf)
    .filter(Boolean)
    .map((c) => [c.lng, c.lat])
  const route = stops.length >= 2 ? await getTrip(stops) : null

  return PickupAssignment.create({
    donationId: donation._id,
    donorId: donation.donorId,
    ngoId: ngo._id,
    volunteerId: volunteer.userId,
    pickupLocation: donation.location,
    deliveryLocation: ngo.location ?? undefined,
    pickupAddress: donation.pickupAddress,
    deliveryAddress: ngo.address,
    estimatedDistance: route?.roadDistanceKm ?? route?.straightLineKm ?? trip.estimatedDistance,
    estimatedDuration: route?.durationMin ?? trip.estimatedDuration,
    routeCoordinates: route?.coordinates ?? [],
    routeInfo: route
      ? {
          source: route.source,
          straightLineKm: route.straightLineKm,
          roadDistanceKm: route.roadDistanceKm ?? undefined,
          durationMin: route.durationMin ?? undefined,
        }
      : { source: 'none', straightLineKm: trip.estimatedDistance },
    assignmentStatus: 'assigned',
  })
}

export const assignVolunteer = asyncHandler(async (req, res) => {
  const { donationId, volunteerId, message } = req.body
  if (!donationId) throw new ApiError(400, 'donationId is required')

  const { donation, ngo } = await loadDonationContext(donationId)
  if (!canManageAssignment(donation, ngo, req.user)) {
    throw new ApiError(403, 'Only the donor, matched NGO, or admin can assign a volunteer')
  }
  if (donation.status !== 'accepted') {
    throw new ApiError(409, `Donation must be accepted before assignment (current: ${donation.status})`)
  }

  const matches = await findMatchingVolunteers(donation, { limit: 50 })
  let chosen = volunteerId
    ? matches.find((m) => m.volunteer.userId.toString() === volunteerId)
    : matches[0]
  if (!chosen) {
    throw new ApiError(
      409,
      volunteerId ? 'Volunteer is unavailable or already has an active task' : 'No available volunteers found',
    )
  }

  const volunteer = await Volunteer.findById(chosen.volunteer._id)
  const assignment = await buildAssignment(donation, ngo, volunteer)

  donation.status = 'volunteer_assigned'
  await Promise.all([
    donation.save(),
    Volunteer.findByIdAndUpdate(volunteer._id, { $addToSet: { assignedTasks: assignment._id } }),
  ])

  await notify(
    volunteer.userId,
    'assignment',
    'New pickup assignment',
    `Pick up ${donation.foodName} (${donation.quantity} ${donation.unit}) for ${ngo.organizationName}.`,
    assignment._id,
  )
  await logActivity(req.user._id, 'pickup.assigned', assignment._id, {
    donationId: donation._id,
    volunteerId: volunteer.userId,
  })

  res.status(201).json({
    success: true,
    message: 'Volunteer assigned',
    data: { assignment, volunteer: { userId: volunteer.userId, vehicleType: volunteer.vehicleType }, score: chosen.score },
  })
})

export const listTasks = asyncHandler(async (req, res) => {
  const { status } = req.query
  let filter = {}

  if (req.user.role === 'volunteer') {
    filter.volunteerId = req.user._id
  } else if (req.user.role === 'ngo') {
    const ngo = await NGO.findOne({ userId: req.user._id }).select('_id').lean()
    if (!ngo) return res.json({ success: true, data: [], pagination: { page: 1, limit: 50, total: 0 } })
    filter.ngoId = ngo._id
  } else if (req.user.role === 'donor') {
    const mine = await FoodDonation.find({ donorId: req.user._id }).select('_id').lean()
    filter.donationId = { $in: mine.map((d) => d._id) }
  } else if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Not allowed')
  }
  if (status) filter.assignmentStatus = status

  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50))

  const [items, total] = await Promise.all([
    PickupAssignment.find(filter)
      .populate({ path: 'donationId', select: DONATION_FIELDS })
      .populate({ path: 'ngoId', select: 'organizationName address mapsLink location' })
      .populate({ path: 'volunteerId', select: 'name email' })
      .populate({ path: 'donorId', select: 'name email' })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    PickupAssignment.countDocuments(filter),
  ])

  // Attach live volunteer location/vehicle (stored on the Volunteer doc,
  // not the User ref) so clients can render the volunteer marker.
  const volunteerUserIds = [...new Set(items.map((t) => t.volunteerId?._id?.toString()).filter(Boolean))]
  const volunteerDocs = volunteerUserIds.length
    ? await Volunteer.find({ userId: { $in: volunteerUserIds } })
        .select('userId currentLocation vehicleType')
        .lean()
    : []
  const volByUser = new Map(volunteerDocs.map((v) => [v.userId.toString(), v]))
  for (const t of items) {
    const v = t.volunteerId?._id ? volByUser.get(t.volunteerId._id.toString()) : null
    if (v) {
      t.volunteerLocation = v.currentLocation
      t.volunteerVehicle = v.vehicleType
    }
  }

  // The delivery OTP is only shown to the receiver side (donor/NGO/admin) —
  // the volunteer must obtain it from them to complete proof of delivery.
  if (req.user.role === 'volunteer') {
    for (const t of items) {
      if (t.deliveryProof?.otp) t.deliveryProof.otp = undefined
    }
  }

  res.json({ success: true, data: items, pagination: { page, limit, total } })
})

/**
 * Donations that are accepted by an NGO but not yet assigned to a volunteer —
 * the "available tasks" pool volunteers can browse and claim.
 */
export const listAvailableTasks = asyncHandler(async (req, res) => {
  if (!['volunteer', 'admin', 'ngo', 'donor'].includes(req.user.role)) {
    throw new ApiError(403, 'Not allowed')
  }

  const acceptedRequests = await DonationRequest.find({ status: 'accepted' })
    .populate({ path: 'ngoId', select: 'organizationName address mapsLink location' })
    .lean()

  const byDonation = new Map()
  for (const r of acceptedRequests) {
    if (r.donationId && r.ngoId) byDonation.set(r.donationId.toString(), r.ngoId)
  }
  if (!byDonation.size) return res.json({ success: true, data: [] })

  const donationIds = [...byDonation.keys()]
  const [activeAssigned, donations] = await Promise.all([
    PickupAssignment.find({
      donationId: { $in: donationIds },
      assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
    })
      .distinct('donationId')
      .lean(),
    FoodDonation.find({ _id: { $in: donationIds }, status: 'accepted' })
      .populate({ path: 'donorId', select: 'name' })
      .sort({ createdAt: 1 })
      .lean(),
  ])
  const busy = new Set(activeAssigned.map((id) => id.toString()))

  const data = donations
    .filter((d) => !busy.has(d._id.toString()))
    .map((d) => ({
      ...d,
      ngo: byDonation.get(d._id.toString()) ?? null,
    }))

  res.json({ success: true, data })
})

/** Volunteer self-claim: pick up an available (accepted, unassigned) donation. */
export const claimTask = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer') throw new ApiError(403, 'Only volunteers can claim tasks')
  const { donationId } = req.body
  if (!donationId) throw new ApiError(400, 'donationId is required')

  const { donation, ngo } = await loadDonationContext(donationId)
  if (donation.status !== 'accepted') {
    throw new ApiError(409, `Task is no longer available (donation status: ${donation.status})`)
  }
  const existing = await PickupAssignment.findOne({
    donationId: donation._id,
    assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
  })
  if (existing) throw new ApiError(409, 'Task was just claimed by another volunteer')

  const volunteer = await Volunteer.findOne({ userId: req.user._id })
  if (!volunteer) throw new ApiError(404, 'Volunteer profile not found')
  if (volunteer.availabilityStatus !== 'available') {
    throw new ApiError(409, 'You are marked unavailable — update your availability first')
  }
  const activeCount = await PickupAssignment.countDocuments({
    volunteerId: req.user._id,
    assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
  })
  if (activeCount > 0) throw new ApiError(409, 'Finish your current task before claiming another')

  const assignment = await buildAssignment(donation, ngo, volunteer)

  await Promise.all([
    FoodDonation.findByIdAndUpdate(donation._id, { status: 'volunteer_assigned' }),
    Volunteer.findByIdAndUpdate(volunteer._id, { $addToSet: { assignedTasks: assignment._id } }),
  ])

  const [donor, ngoDoc] = await Promise.all([
    notify(donation.donorId, 'assignment', 'Volunteer claimed your donation',
      `${req.user.name ?? 'A volunteer'} claimed pickup of ${donation.foodName}.`, assignment._id),
    NGO.findById(ngo._id).select('userId organizationName').lean(),
  ])
  await notify(ngoDoc?.userId, 'assignment', 'Volunteer claimed a pickup',
    `${req.user.name ?? 'A volunteer'} claimed ${donation.foodName} for ${ngoDoc?.organizationName ?? 'your organization'}.`, assignment._id)
  await logActivity(req.user._id, 'pickup.claimed', assignment._id, { donationId: donation._id })

  res.status(201).json({ success: true, message: 'Task claimed', data: { assignment } })
})

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body
  const allowed = [...TASK_ORDER, 'rejected', 'cancelled']
  if (!allowed.includes(status)) {
    throw new ApiError(400, `Invalid status. Allowed: ${allowed.join(', ')}`)
  }
  if (status === 'cancelled' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only admins can cancel a task')
  }

  const task = await PickupAssignment.findById(req.params.id)
  if (!task) throw new ApiError(404, 'Task not found')

  const isVolunteer = task.volunteerId.toString() === req.user._id.toString()
  if (!isVolunteer && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the assigned volunteer or admin can update this task')
  }
  if (TERMINAL_STATUSES.includes(task.assignmentStatus)) {
    throw new ApiError(409, `Task already ${task.assignmentStatus}`)
  }
  if (status === 'delivered') {
    throw new ApiError(409, 'Delivery requires proof of handover — use the verify-delivery endpoint')
  }
  if (status === 'completed' && task.assignmentStatus !== 'delivered') {
    throw new ApiError(409, 'Delivery must be verified before the task can be completed')
  }

  const previousStatus = task.assignmentStatus
  const currentIdx = TASK_ORDER.indexOf(task.assignmentStatus)
  const nextIdx = TASK_ORDER.indexOf(status)
  if (status !== 'rejected' && status !== 'cancelled' && nextIdx <= currentIdx) {
    throw new ApiError(409, `Cannot move task backwards from "${task.assignmentStatus}"`)
  }

  task.assignmentStatus = status
  if (status === 'delivered') task.deliveryTime = new Date()
  if (status === 'food_collected') task.pickupTime = new Date()
  if (status === 'awaiting_proof') {
    task.deliveryProof = {
      otp: crypto.randomInt(100000, 1000000).toString(),
      verified: false,
    }
  }
  await task.save()

  if (status === 'awaiting_proof') {
    const [d, ngoDoc] = await Promise.all([
      FoodDonation.findById(task.donationId).select('donorId foodName').lean(),
      NGO.findById(task.ngoId).select('userId organizationName').lean(),
    ])
    const msg = `${d?.foodName ?? 'Donation'} reached ${ngoDoc?.organizationName ?? 'the NGO'}. Delivery OTP: ${task.deliveryProof.otp} — share it with the volunteer to confirm handover.`
    await notify(d?.donorId, 'system', 'Delivery awaiting proof', msg, task._id)
    await notify(ngoDoc?.userId, 'system', 'Delivery awaiting proof', msg, task._id)
  }

  const [donation, volunteerDoc] = await Promise.all([
    FoodDonation.findById(task.donationId),
    Volunteer.findOne({ userId: task.volunteerId }),
  ])

  // Side effects on status changes.
  if (status === 'accepted' && volunteerDoc) {
    volunteerDoc.availabilityStatus = 'busy'
    await volunteerDoc.save()
  }
  if (status === 'delivered' && donation) {
    donation.status = 'delivered'
    await donation.save()
  }
  if (status === 'completed') {
    if (donation && donation.status !== 'completed') {
      donation.status = 'completed'
      await donation.save()
    }
    if (volunteerDoc) {
      volunteerDoc.assignedTasks = volunteerDoc.assignedTasks.filter(
        (t) => t.toString() !== task._id.toString(),
      )
      volunteerDoc.completedTasks.push(task._id)
      const stillActive = await PickupAssignment.countDocuments({
        volunteerId: task.volunteerId,
        assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
        _id: { $ne: task._id },
      })
      if (stillActive === 0) volunteerDoc.availabilityStatus = 'available'
      await volunteerDoc.save()
    }
    await notify(donation?.donorId, 'completion', 'Donation delivered', `${donation?.foodName} has been delivered.`, task._id)
    const ngo = await NGO.findById(task.ngoId).select('userId organizationName').lean()
    await notify(ngo?.userId, 'completion', 'Donation received', `${donation?.foodName} delivered by volunteer.`, task._id)
  }
  if (status === 'rejected' || status === 'cancelled') {
    if (volunteerDoc) {
      volunteerDoc.assignedTasks = volunteerDoc.assignedTasks.filter(
        (t) => t.toString() !== task._id.toString(),
      )
      const stillActive = await PickupAssignment.countDocuments({
        volunteerId: task.volunteerId,
        assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
        _id: { $ne: task._id },
      })
      if (stillActive === 0) volunteerDoc.availabilityStatus = 'available'
      await volunteerDoc.save()
    }
    if (donation && donation.status === 'volunteer_assigned') {
      donation.status = 'accepted'
      await donation.save()
    }
    await notify(task.volunteerId, 'system', 'Assignment ended', `The pickup task was ${status}.`, task._id)
  }

  // Real-time event notifications to donor + NGO for each lifecycle step.
  const EVENT_NOTIFICATIONS = {
    going_to_pickup: 'Pickup started',
    arrived_at_pickup: 'Volunteer arrived at pickup',
    food_collected: 'Food collected',
    going_to_ngo: 'En route to NGO',
    delivered: 'Food delivered',
    rejected: 'Assignment declined',
    cancelled: 'Assignment cancelled',
  }
  const eventTitle = EVENT_NOTIFICATIONS[status]
  if (eventTitle) {
    const [d, ngoDoc] = await Promise.all([
      FoodDonation.findById(task.donationId).select('donorId foodName').lean(),
      NGO.findById(task.ngoId).select('userId').lean(),
    ])
    const msg = `${d?.foodName ?? 'Donation'} — ${eventTitle.toLowerCase()}.`
    await notify(d?.donorId, 'system', eventTitle, msg, task._id)
    await notify(ngoDoc?.userId, 'system', eventTitle, msg, task._id)
  }

  await logActivity(req.user._id, 'pickup.status', task._id, { from: previousStatus, to: status })
  res.json({ success: true, data: { task } })
})

export const reassignTask = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') throw new ApiError(403, 'Only admins can reassign volunteers')
  const { volunteerId } = req.body
  if (!volunteerId) throw new ApiError(400, 'volunteerId (user id) is required')

  const old = await PickupAssignment.findById(req.params.id)
  if (!old) throw new ApiError(404, 'Task not found')
  if (TERMINAL_STATUSES.includes(old.assignmentStatus)) {
    throw new ApiError(409, `Task already ${old.assignmentStatus}`)
  }

  const donation = await FoodDonation.findById(old.donationId)
  const ngo = await NGO.findById(old.ngoId)
  if (!donation || !ngo) throw new ApiError(404, 'Linked records not found')

  const matches = await findMatchingVolunteers(donation, { limit: 50 })
  const chosen = matches.find((m) => m.volunteer.userId.toString() === volunteerId)
  if (!chosen) {
    throw new ApiError(409, 'Volunteer is unavailable or already has an active task')
  }
  const volunteer = await Volunteer.findById(chosen.volunteer._id)

  old.assignmentStatus = 'cancelled'
  await old.save()

  const assignment = await buildAssignment(donation, ngo, volunteer)
  await Promise.all([
    Volunteer.findByIdAndUpdate(volunteer._id, { $addToSet: { assignedTasks: assignment._id } }),
    notify(
      volunteer.userId,
      'assignment',
      'New pickup assignment',
      `Pick up ${donation.foodName} (${donation.quantity} ${donation.unit}) for ${ngo.organizationName}.`,
      assignment._id,
    ),
  ])

  await logActivity(req.user._id, 'pickup.reassigned', assignment._id, {
    fromTaskId: old._id,
    volunteerId,
  })
  res.status(201).json({ success: true, message: 'Volunteer reassigned', data: { assignment } })
})

/**
 * Proof of delivery: the volunteer (or receiver/admin) confirms handover with
 * the 6-digit OTP shown to the donor/NGO, or by uploading a handover photo.
 * Moves the task awaiting_proof -> delivered.
 */
export const verifyDelivery = asyncHandler(async (req, res) => {
  const task = await PickupAssignment.findById(req.params.id)
  if (!task) throw new ApiError(404, 'Task not found')
  if (task.assignmentStatus !== 'awaiting_proof') {
    throw new ApiError(409, `Task is not awaiting delivery proof (status: ${task.assignmentStatus})`)
  }

  const [donation, ngo] = await Promise.all([
    FoodDonation.findById(task.donationId),
    NGO.findById(task.ngoId),
  ])

  const isVolunteer = task.volunteerId?.toString() === req.user._id.toString()
  const isDonor = donation?.donorId?.toString() === req.user._id.toString()
  const isNgoUser = ngo?.userId?.toString() === req.user._id.toString()
  if (!isVolunteer && !isDonor && !isNgoUser && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the volunteer, donor, NGO, or admin can verify delivery')
  }

  const { otp } = req.body ?? {}
  const hasPhoto = !!req.file
  const expectedOtp = task.deliveryProof?.otp
  const otpOk = expectedOtp && otp && String(otp) === String(expectedOtp)
  if (!otpOk && !hasPhoto) {
    throw new ApiError(400, expectedOtp ? 'Invalid or missing delivery OTP' : 'Provide the delivery OTP or a handover photo')
  }

  const saved = req.file ? await saveImage(req.file) : null

  task.assignmentStatus = 'delivered'
  task.deliveryTime = new Date()
  task.deliveryProof = {
    ...(task.deliveryProof?.toObject?.() ?? task.deliveryProof ?? {}),
    verified: true,
    verifiedAt: new Date(),
    verifiedBy: req.user._id,
    photoUrl: saved?.url ?? task.deliveryProof?.photoUrl,
  }
  await task.save()

  if (donation && !['delivered', 'completed'].includes(donation.status)) {
    donation.status = 'delivered'
    await donation.save()
  }

  const msg = `${donation?.foodName ?? 'Donation'} has been delivered${ngo?.organizationName ? ` to ${ngo.organizationName}` : ''}.`
  await notify(donation?.donorId, 'completion', 'Food delivered', msg, task._id)
  await notify(ngo?.userId, 'completion', 'Food delivered', msg, task._id)
  await logActivity(req.user._id, 'pickup.delivery_verified', task._id, {
    method: otpOk ? 'otp' : 'photo',
  })

  res.json({ success: true, data: { task } })
})
