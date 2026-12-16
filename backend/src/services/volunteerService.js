import { Volunteer } from '../models/Volunteer.js'
import { PickupAssignment } from '../models/PickupAssignment.js'
import { User } from '../models/User.js'
import { haversineKm, coordsOf } from '../utils/geo.js'

const weight = (key, fallback) => {
  const v = Number(process.env[key])
  return Number.isFinite(v) && v >= 0 ? v : fallback
}

// Configurable via VOL_WEIGHT_* env vars (see .env.example).
export const VOLUNTEER_WEIGHTS = {
  distance: weight('VOL_WEIGHT_DISTANCE', 0.4),
  vehicle: weight('VOL_WEIGHT_VEHICLE', 0.25),
  availability: weight('VOL_WEIGHT_AVAILABILITY', 0.2),
  workload: weight('VOL_WEIGHT_WORKLOAD', 0.15),
}

export const ACTIVE_TASK_STATUSES = [
  'assigned',
  'accepted',
  'going_to_pickup',
  'arrived_at_pickup',
  'food_collected',
  'going_to_ngo',
  'awaiting_proof',
  'delivered',
]

const clamp01 = (n) => Math.min(1, Math.max(0, n))

// Approximate load capacity (kg-equivalent) per vehicle type.
const VEHICLE_CAPACITY = { van: 100, car: 50, bike: 15, bicycle: 10, 'on-foot': 5 }
const VEHICLE_SPEED_KMH = { van: 30, car: 30, bike: 22, bicycle: 15, 'on-foot': 5 }

const round2 = (n) => Math.round(n * 100) / 100

const distanceScore = (pickupCoords, volunteer) => {
  const volCoords = coordsOf(volunteer.currentLocation)
  if (!pickupCoords || !volCoords) return { score: 0.4, km: null }
  const km = haversineKm(
    volCoords.lng, volCoords.lat, pickupCoords.lng, pickupCoords.lat,
  )
  // Decay linearly to 0 at 25 km — volunteers are expected to be local.
  return { score: round2(clamp01(1 - km / 25)), km: round2(km) }
}

const vehicleScore = (donation, volunteer) => {
  const needed = Number(donation.quantity) || 0
  const cap = VEHICLE_CAPACITY[volunteer.vehicleType] ?? VEHICLE_CAPACITY.bike
  if (needed <= 0) return 1
  return round2(clamp01(cap / needed))
}

const availabilityScore = (volunteer) => (volunteer.availabilityStatus === 'available' ? 1 : 0.5)

const workloadScore = (activeCount) => (activeCount === 0 ? 1 : activeCount === 1 ? 0.6 : 0.3)

/**
 * Rank available volunteers for a pickup. Volunteers with active tasks or
 * non-available status are excluded entirely (conflict prevention).
 */
export const findMatchingVolunteers = async (donation, { limit = 10 } = {}) => {
  const pickupCoords = coordsOf(donation.location)
  const volunteers = await Volunteer.find({
    availabilityStatus: 'available',
  }).lean()

  // Attach the volunteer's user profile (name/email/phone) for display.
  const userDocs = volunteers.length
    ? await User.find({ _id: { $in: volunteers.map((v) => v.userId) } })
        .select('name email phone')
        .lean()
    : []
  const userById = new Map(userDocs.map((u) => [u._id.toString(), u]))

  // Exclude volunteers that already hold an active task.
  const busy = await PickupAssignment.find({
    assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
  }).select('volunteerId').lean()
  const busyUserIds = new Set(busy.map((t) => t.volunteerId?.toString()).filter(Boolean))

  const wTotal = Object.values(VOLUNTEER_WEIGHTS).reduce((a, b) => a + b, 0) || 1
  const matches = []

  for (const vol of volunteers) {
    if (busyUserIds.has(vol.userId.toString())) continue

    const dist = distanceScore(pickupCoords, vol)
    const breakdown = {
      distance: { score: dist.score, weight: VOLUNTEER_WEIGHTS.distance, km: dist.km },
      vehicle: { score: vehicleScore(donation, vol), weight: VOLUNTEER_WEIGHTS.vehicle },
      availability: { score: availabilityScore(vol), weight: VOLUNTEER_WEIGHTS.availability },
      workload: { score: workloadScore(0), weight: VOLUNTEER_WEIGHTS.workload },
    }
    const score = Math.round(
      100 * Object.values(breakdown).reduce((sum, f) => sum + f.score * f.weight, 0) / wTotal,
    )

    const u = userById.get(vol.userId.toString())
    matches.push({
      volunteer: {
        _id: vol._id,
        userId: vol.userId,
        name: u?.name,
        email: u?.email,
        phone: u?.phone,
        vehicleType: vol.vehicleType,
        availabilityStatus: vol.availabilityStatus,
        currentLocation: vol.currentLocation,
      },
      distanceKm: dist.km,
      score,
      breakdown,
    })
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, limit)
}

export const estimateTrip = (donation, volunteer) => {
  const volCoords = coordsOf(volunteer?.currentLocation)
  const pickupCoords = coordsOf(donation.location)
  const deliveryCoords = null // filled by caller with NGO location
  const pickupKm =
    volCoords && pickupCoords
      ? haversineKm(volCoords.lng, volCoords.lat, pickupCoords.lng, pickupCoords.lat)
      : null
  const speed = VEHICLE_SPEED_KMH[volunteer?.vehicleType] ?? 20
  return {
    estimatedDistance: pickupKm != null ? round2(pickupKm) : undefined,
    estimatedDuration: pickupKm != null ? Math.round((pickupKm / speed) * 60) : undefined,
    vehicleSpeedKmh: speed,
  }
}
