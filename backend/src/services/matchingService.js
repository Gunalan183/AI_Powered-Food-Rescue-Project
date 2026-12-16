import { NGO } from '../models/NGO.js'
import { FoodDonation } from '../models/FoodDonation.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { haversineKm, coordsOf } from '../utils/geo.js'

const weight = (key, fallback) => {
  const v = Number(process.env[key])
  return Number.isFinite(v) && v >= 0 ? v : fallback
}

// Configurable via MATCH_WEIGHT_* env vars (see .env.example).
export const MATCHING_WEIGHTS = {
  distance: weight('MATCH_WEIGHT_DISTANCE', 0.3),
  capacity: weight('MATCH_WEIGHT_CAPACITY', 0.2),
  requirement: weight('MATCH_WEIGHT_REQUIREMENT', 0.15),
  availability: weight('MATCH_WEIGHT_AVAILABILITY', 0.15),
  time: weight('MATCH_WEIGHT_TIME', 0.2),
}

const clamp01 = (n) => Math.min(1, Math.max(0, n))

const distanceScore = (donationCoords, ngo) => {
  const ngoCoords = coordsOf(ngo.location)
  if (!donationCoords || !ngoCoords) return { score: 0.3, km: null } // neutral when unknown
  const km = haversineKm(
    donationCoords.lng, donationCoords.lat, ngoCoords.lng, ngoCoords.lat,
  )
  const radius = ngo.serviceRadius > 0 ? ngo.serviceRadius : 10
  let score
  if (km <= radius) {
    // Inside service radius: 1.0 at 0 km decaying to 0.5 at the radius edge.
    score = 1 - 0.5 * (km / radius)
  } else {
    // Beyond radius: linear decay to 0 at 2x radius.
    score = Math.max(0, 0.5 * (1 - (km - radius) / radius))
  }
  return { score, km: Math.round(km * 100) / 100 }
}

const capacityScore = (donation, ngo) => {
  const needed = Number(donation.quantity) || 0
  if (needed <= 0) return 0.5
  // receivingCapacity is the NGO's declared daily capacity; donation units are
  // treated as comparable for scoring (documented simplification).
  return clamp01((ngo.receivingCapacity || 0) / needed)
}

const requirementScore = (donation, ngo) => {
  const reqs = (ngo.foodRequirements || []).map((r) => String(r).toLowerCase())
  if (reqs.length === 0) return 0.6 // no stated requirements — neutral
  return reqs.includes(String(donation.foodCategory).toLowerCase()) ? 1 : 0
}

const availabilityScore = (ngo) => (ngo.availabilityStatus === 'available' ? 1 : 0.5)

const timeScore = (donation) =>
  typeof donation.freshnessScore === 'number' ? donation.freshnessScore / 100 : 0.5

export const isEligible = (donation, ngo) => {
  if (ngo.verificationStatus !== 'verified') return 'NGO is not verified'
  if (ngo.availabilityStatus === 'offline') return 'NGO is offline'
  if (!(ngo.receivingCapacity > 0)) return 'NGO has no receiving capacity'
  return null
}

/**
 * Rank verified, available NGOs for a donation.
 * Returns matches sorted by matchScore (0-100) with per-factor breakdown.
 */
export const findMatchingNGOs = async (donation, { limit = 10 } = {}) => {
  const donationCoords = coordsOf(donation.location)
  const candidates = await NGO.find({
    verificationStatus: 'verified',
    availabilityStatus: { $ne: 'offline' },
  }).lean()

  // Exclude NGOs that already have a pending/accepted request for this donation.
  const existing = await DonationRequest.find({
    donationId: donation._id,
    status: { $in: ['pending', 'accepted'] },
  }).select('ngoId').lean()
  const busyNgoIds = new Set(existing.map((r) => r.ngoId.toString()))

  const wTotal = Object.values(MATCHING_WEIGHTS).reduce((a, b) => a + b, 0) || 1
  const matches = []

  for (const ngo of candidates) {
    if (busyNgoIds.has(ngo._id.toString())) continue
    const reason = isEligible(donation, ngo)
    if (reason) continue

    const dist = distanceScore(donationCoords, ngo)
    const breakdown = {
      distance: { score: round2(dist.score), weight: MATCHING_WEIGHTS.distance, km: dist.km },
      capacity: { score: round2(capacityScore(donation, ngo)), weight: MATCHING_WEIGHTS.capacity },
      requirement: { score: round2(requirementScore(donation, ngo)), weight: MATCHING_WEIGHTS.requirement },
      availability: { score: round2(availabilityScore(ngo)), weight: MATCHING_WEIGHTS.availability },
      time: { score: round2(timeScore(donation)), weight: MATCHING_WEIGHTS.time },
    }
    const matchScore = Math.round(
      100 * Object.values(breakdown).reduce((sum, f) => sum + f.score * f.weight, 0) / wTotal,
    )

    matches.push({
      ngo: {
        _id: ngo._id,
        organizationName: ngo.organizationName,
        address: ngo.address,
        location: ngo.location,
        serviceRadius: ngo.serviceRadius,
        receivingCapacity: ngo.receivingCapacity,
        foodRequirements: ngo.foodRequirements,
        availabilityStatus: ngo.availabilityStatus,
        verificationStatus: ngo.verificationStatus,
      },
      distanceKm: dist.km,
      matchScore,
      breakdown,
    })
  }

  return matches.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit)
}

const round2 = (n) => Math.round(n * 100) / 100

const wTotal = () => Object.values(MATCHING_WEIGHTS).reduce((a, b) => a + b, 0) || 1

/** Score one donation against one NGO — shared by findMatchingNGOs and the
 * NGO-side "available donations" browse endpoint. */
export const scoreDonationForNgo = (donation, ngo) => {
  const donationCoords = coordsOf(donation.location)
  const dist = distanceScore(donationCoords, ngo)
  const breakdown = {
    distance: { score: round2(dist.score), weight: MATCHING_WEIGHTS.distance, km: dist.km },
    capacity: { score: round2(capacityScore(donation, ngo)), weight: MATCHING_WEIGHTS.capacity },
    requirement: { score: round2(requirementScore(donation, ngo)), weight: MATCHING_WEIGHTS.requirement },
    availability: { score: round2(availabilityScore(ngo)), weight: MATCHING_WEIGHTS.availability },
    time: { score: round2(timeScore(donation)), weight: MATCHING_WEIGHTS.time },
  }
  const matchScore = Math.round(
    100 * Object.values(breakdown).reduce((sum, f) => sum + f.score * f.weight, 0) / wTotal(),
  )
  return { breakdown, matchScore, distanceKm: dist.km }
}

/**
 * Inverse of findMatchingNGOs: donations in 'available' status that this NGO
 * is eligible for, each with its match score — powers the NGO "Available
 * Donations" browse list and the NGO stats count.
 */
export const findAvailableDonationsForNgo = async (ngo, { limit = 50 } = {}) => {
  const donations = await FoodDonation.find({ status: 'available' })
    .populate({ path: 'donorId', select: 'name' })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean()

  // Skip donations this NGO already has a pending/accepted request for.
  const existing = await DonationRequest.find({
    ngoId: ngo._id,
    status: { $in: ['pending', 'accepted'] },
  }).select('donationId').lean()
  const busy = new Set(existing.map((r) => r.donationId.toString()))

  const out = []
  for (const d of donations) {
    if (busy.has(d._id.toString())) continue
    if (isEligible(d, ngo)) continue
    const { breakdown, matchScore, distanceKm } = scoreDonationForNgo(d, ngo)
    out.push({ donation: d, matchScore, breakdown, distanceKm })
  }
  return out.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit)
}
