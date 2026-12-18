import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { FoodDonation } from '../models/FoodDonation.js'
import { FoodAssessment } from '../models/FoodAssessment.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { NGO } from '../models/NGO.js'
import { Notification } from '../models/Notification.js'
import { PickupAssignment } from '../models/PickupAssignment.js'
import { ACTIVE_TASK_STATUSES } from '../services/volunteerService.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { saveImage } from '../utils/imageStorage.js'
import { assessFoodImage } from '../services/aiService.js'
import { emitNotification } from '../socket.js'

export const EDITABLE_STATUSES = ['pending_assessment', 'available']
export const CANCELLABLE_STATUSES = ['pending_assessment', 'available', 'matched']
export const ASSIGNMENT_BLOCKED_STATUSES = [
  'cancelled',
  'rejected',
  'expired',
  'delivered',
  'completed',
  'picked_up',
  'pickup_in_progress',
]

export const isAssignable = (status) => !ASSIGNMENT_BLOCKED_STATUSES.includes(status)

const FOOD_TYPES = { vegetarian: 'vegetarian', 'non-vegetarian': 'non_vegetarian', non_vegetarian: 'non_vegetarian' }

const parseLocation = (value) => {
  if (!value) return undefined
  try {
    const loc = typeof value === 'string' ? JSON.parse(value) : value
    const coords = loc?.coordinates
    if (Array.isArray(coords) && coords.length === 2 && coords.every((n) => typeof n === 'number')) {
      return { type: 'Point', coordinates: coords }
    }
  } catch {
    // ignore malformed location
  }
  return undefined
}

const logActivity = (actorId, action, entityId, details) =>
  ActivityLog.create({ actorId, action, entity: 'FoodDonation', entityId, details }).catch(() => {})

/**
 * Run the AI food-condition assessment for a donation image and persist a
 * FoodAssessment. Updates the donation's freshnessScore/urgencyLevel and
 * moves it to 'available' when the AI service responds (demo mode included —
 * the assessment record itself carries demo_mode in rawResponse).
 * Returns the created FoodAssessment, or null when the AI call fails.
 */
const runAssessment = async (donation) => {
  if (!donation.image) return null

  try {
    // Cloudinary URLs are fetched by the AI service; local /uploads files are
    // sent as bytes since the AI service cannot reach a relative path.
    const ai = donation.image.startsWith('http')
      ? await assessFoodImage({ imageUrl: donation.image })
      : await assessFoodImage({
          imageBuffer: await readFile(path.resolve(process.cwd(), 'uploads', path.basename(donation.image))),
          filename: path.basename(donation.image),
        })
    const assessment = await FoodAssessment.create({
      donationId: donation._id,
      imageUrl: donation.image,
      prediction: ai.prediction || 'uncertain',
      confidence: typeof ai.confidence === 'number' ? ai.confidence : undefined,
      priority: ai.priority,
      freshnessScore: ai.freshness_score,
      requiresHumanVerification: ai.requiresHumanVerification !== false,
      rawResponse: ai,
    })

    donation.freshnessScore = ai.freshness_score ?? donation.freshnessScore
    donation.urgencyLevel = ai.priority ?? donation.urgencyLevel
    if (donation.status === 'pending_assessment') {
      donation.status = 'available'
    }
    await donation.save()
    return assessment
  } catch (err) {
    await FoodAssessment.create({
      donationId: donation._id,
      imageUrl: donation.image,
      prediction: 'uncertain',
      requiresHumanVerification: true,
      rawResponse: { error: err.message, assessedAt: new Date().toISOString() },
    }).catch(() => {})
    return null
  }
}

const requireOwnerOrAdmin = (donation, user) => {
  const isOwner = donation.donorId.toString() === user._id.toString()
  if (!isOwner && user.role !== 'admin') {
    throw new ApiError(403, 'You can only access your own donations')
  }
}

export const createDonation = asyncHandler(async (req, res) => {
  if (req.user.role !== 'donor' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only donors can create donations')
  }

  const {
    foodName,
    foodCategory,
    quantity,
    unit = 'kg',
    foodType,
    preparationDate,
    preparationTime,
    storageCondition,
    pickupAddress,
    mapsLink,
    description,
    location,
  } = req.body

  const normalizedFoodType = FOOD_TYPES[String(foodType ?? '').toLowerCase()]
  if (!normalizedFoodType) {
    throw new ApiError(400, 'foodType must be vegetarian or non_vegetarian')
  }

  const prepDate = new Date(preparationDate)
  if (Number.isNaN(prepDate.getTime())) {
    throw new ApiError(400, 'Valid preparationDate is required')
  }

  let imageUrl
  let imageProvider
  if (req.file) {
    const saved = await saveImage(req.file)
    imageUrl = saved.url
    imageProvider = saved.provider
  } else if (req.body.image && typeof req.body.image === 'string' && req.body.image.startsWith('http')) {
    imageUrl = req.body.image
    imageProvider = 'external'
  }

  const donation = await FoodDonation.create({
    donorId: req.user._id,
    foodName,
    foodCategory,
    quantity: Number(quantity),
    unit,
    foodType: normalizedFoodType,
    preparationDate: prepDate,
    preparationTime,
    storageCondition,
    pickupAddress,
    mapsLink: typeof mapsLink === 'string' ? mapsLink.trim().slice(0, 500) || undefined : undefined,
    description,
    location: parseLocation(location),
    image: imageUrl,
    imageProvider,
    status: 'pending_assessment',
    safeHandlingStatus: 'pending',
  })

  await logActivity(req.user._id, 'donation.created', donation._id, { foodName })

  // Notify verified, available NGOs about the new donation (real-time + persisted).
  const eligibleNGOs = await NGO.find({
    verificationStatus: 'verified',
    availabilityStatus: 'available',
  }).select('userId organizationName').lean()
  await Promise.all(
    eligibleNGOs.map(async (n) => {
      const notif = await Notification.create({
        userId: n.userId,
        type: 'donation',
        title: 'New food donation',
        message: `${donation.foodName} — ${donation.quantity} ${donation.unit} (${donation.foodCategory}) is available for matching.`,
        relatedId: donation._id,
        relatedModel: 'FoodDonation',
      }).catch(() => null)
      if (notif) emitNotification(n.userId, notif)
    }),
  )

  // AI assessment runs after the donation is persisted; failure leaves it
  // in 'pending_assessment' rather than blocking creation.
  const assessment = await runAssessment(donation)

  res.status(201).json({
    success: true,
    message: assessment
      ? 'Donation submitted and assessed'
      : 'Donation submitted — AI assessment unavailable, pending review',
    data: { donation, assessment },
  })
})

export const assessDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id)
  if (!donation) throw new ApiError(404, 'Donation not found')
  requireOwnerOrAdmin(donation, req.user)

  if (!['pending_assessment', 'available'].includes(donation.status)) {
    throw new ApiError(409, `Assessment is not allowed while status is "${donation.status}"`)
  }
  if (!donation.image) {
    throw new ApiError(400, 'Donation has no image to assess')
  }

  const assessment = await runAssessment(donation)
  if (!assessment) {
    throw new ApiError(502, 'AI service unavailable — assessment could not be completed')
  }
  await logActivity(req.user._id, 'donation.assessed', donation._id, {
    prediction: assessment.prediction,
  })

  const updated = await FoodDonation.findById(donation._id).lean()
  res.json({ success: true, data: { donation: updated, assessment } })
})

export const getDonationAssessment = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id).lean()
  if (!donation) throw new ApiError(404, 'Donation not found')
  requireOwnerOrAdmin(donation, req.user)

  const assessment = await FoodAssessment.findOne({ donationId: donation._id })
    .sort({ createdAt: -1 })
    .lean()
  if (!assessment) throw new ApiError(404, 'No assessment found for this donation')
  res.json({ success: true, data: { assessment } })
})

export const listMyDonations = asyncHandler(async (req, res) => {
  const { status, category, q, minQty, maxQty } = req.query
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))

  const filter = { donorId: req.user._id }
  if (status) filter.status = status
  if (category) filter.foodCategory = new RegExp(category, 'i')
  if (q) filter.foodName = new RegExp(q, 'i')
  if (minQty || maxQty) {
    filter.quantity = {}
    if (minQty) filter.quantity.$gte = Number(minQty)
    if (maxQty) filter.quantity.$lte = Number(maxQty)
  }

  const [items, total] = await Promise.all([
    FoodDonation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    FoodDonation.countDocuments(filter),
  ])

  res.json({ success: true, data: items, pagination: { page, limit, total } })
})

/** kg-equivalent for weight-like units; null for countable units. */
const donationToKg = (quantity, unit) => {
  const q = Number(quantity) || 0
  const u = String(unit ?? '').toLowerCase()
  if (u === 'grams' || u === 'g') return q / 1000
  if (u === 'kg' || u === 'litres' || u === 'liters' || u === 'l') return q
  return null
}

/**
 * Aggregated stats for the donor's own donations — powers the donor
 * dashboard cards and the Analytics page (all real DB data).
 */
export const getMyDonationStats = asyncHandler(async (req, res) => {
  const donations = await FoodDonation.find({ donorId: req.user._id })
    .select('foodName foodCategory quantity unit status freshnessScore createdAt')
    .lean()

  const totalDonations = donations.length
  const totalKg = Math.round(donations.reduce((s, d) => s + (donationToKg(d.quantity, d.unit) ?? 0), 0) * 100) / 100
  const completedDonations = donations.filter((d) => d.status === 'completed' || d.status === 'delivered').length
  const activeDonations = donations.filter((d) =>
    ['matched', 'accepted', 'volunteer_assigned', 'picked_up', 'pickup_in_progress', 'going_to_pickup'].includes(d.status),
  ).length
  const pendingAssessments = donations.filter((d) => d.status === 'pending_assessment').length

  const donationIds = donations.map((d) => d._id)
  const activePickups = donationIds.length
    ? await PickupAssignment.countDocuments({
        donationId: { $in: donationIds },
        assignmentStatus: { $in: ACTIVE_TASK_STATUSES },
      })
    : 0

  // Last 6 months: {month, donations, kg}
  // Use local-timezone YYYY-MM keys for both buckets and donations —
  // toISOString() shifts the month in IST and buckets never match.
  const ym = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  const months = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setDate(1)
    d.setHours(0, 0, 0, 0)
    d.setMonth(d.getMonth() - i)
    months.push({ key: ym(d), label: d.toLocaleDateString('en-US', { month: 'short' }), donations: 0, kg: 0 })
  }
  const monthIndex = new Map(months.map((m, i) => [m.key, i]))
  const categoryMap = new Map()
  for (const d of donations) {
    const key = ym(new Date(d.createdAt))
    const idx = monthIndex.get(key)
    const kg = donationToKg(d.quantity, d.unit) ?? 0
    if (idx != null) {
      months[idx].donations += 1
      months[idx].kg += kg
    }
    const cat = d.foodCategory || 'Other'
    const cur = categoryMap.get(cat) ?? { category: cat, donations: 0, kg: 0 }
    cur.donations += 1
    cur.kg += kg
    categoryMap.set(cat, cur)
  }
  for (const m of months) m.kg = Math.round(m.kg * 100) / 100

  // Last 7 days of donated kg (for the weekly chart) — local-date keys.
  const ymd = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const week = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    week.push({ date: ymd(d), day: d.toLocaleDateString('en-US', { weekday: 'short' }), kg: 0 })
  }
  const weekIndex = new Map(week.map((d, i) => [d.date, i]))
  for (const d of donations) {
    const idx = weekIndex.get(ymd(new Date(d.createdAt)))
    if (idx != null) week[idx].kg += donationToKg(d.quantity, d.unit) ?? 0
  }
  for (const d of week) d.kg = Math.round(d.kg * 100) / 100

  // Last 7 days: {day, donations, kg} — powers the dashboard bar chart.
  const daily = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    daily.push({ key: ymd(d), day: d.toLocaleDateString('en-US', { weekday: 'short' }), donations: 0, kg: 0 })
  }
  const dailyIndex = new Map(daily.map((d, i) => [d.key, i]))
  for (const d of donations) {
    const idx = dailyIndex.get(ymd(new Date(d.createdAt)))
    if (idx != null) {
      daily[idx].donations += 1
      daily[idx].kg += donationToKg(d.quantity, d.unit) ?? 0
    }
  }
  for (const d of daily) d.kg = Math.round(d.kg * 100) / 100

  res.json({
    success: true,
    data: {
      totalDonations,
      totalKg,
      completedDonations,
      activeDonations,
      pendingAssessments,
      activePickups,
      monthlyDonations: months.map(({ label, donations: c, kg }) => ({ month: label, donations: c, kg })),
      weeklyDistribution: week.map(({ day, kg }) => ({ day, kg })),
      dailyDonations: daily.map(({ day, donations: c, kg }) => ({ day, donations: c, kg })),
      categoryDistribution: [...categoryMap.values()]
        .map((c) => ({ ...c, kg: Math.round(c.kg * 100) / 100 }))
        .sort((a, b) => b.donations - a.donations),
    },
  })
})

export const getDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id)
  if (!donation) throw new ApiError(404, 'Donation not found')
  requireOwnerOrAdmin(donation, req.user)
  const populated = await FoodDonation.findById(req.params.id)
    .populate('donorId', 'name email phone')
    .lean()
  res.json({ success: true, data: { donation: populated } })
})

const EDITABLE_FIELDS = [
  'foodName', 'foodCategory', 'quantity', 'unit', 'foodType',
  'preparationDate', 'preparationTime', 'storageCondition',
  'pickupAddress', 'mapsLink', 'description', 'location',
]

export const updateDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id)
  if (!donation) throw new ApiError(404, 'Donation not found')
  requireOwnerOrAdmin(donation, req.user)

  if (!EDITABLE_STATUSES.includes(donation.status)) {
    throw new ApiError(409, `Donation cannot be edited while status is "${donation.status}"`)
  }

  const updates = {}
  for (const key of EDITABLE_FIELDS) {
    if (req.body[key] !== undefined) updates[key] = req.body[key]
  }
  if (updates.foodType) {
    updates.foodType = FOOD_TYPES[String(updates.foodType).toLowerCase()]
    if (!updates.foodType) throw new ApiError(400, 'Invalid foodType')
  }
  if (updates.location !== undefined) {
    updates.location = parseLocation(updates.location)
  }

  const updated = await FoodDonation.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  })
  await logActivity(req.user._id, 'donation.updated', updated._id, { fields: Object.keys(updates) })
  res.json({ success: true, data: { donation: updated } })
})

export const cancelDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id)
  if (!donation) throw new ApiError(404, 'Donation not found')
  requireOwnerOrAdmin(donation, req.user)

  if (!CANCELLABLE_STATUSES.includes(donation.status)) {
    throw new ApiError(409, `Donation cannot be cancelled while status is "${donation.status}"`)
  }

  donation.status = 'cancelled'
  await donation.save()
  await logActivity(req.user._id, 'donation.cancelled', donation._id, {})
  res.json({ success: true, message: 'Donation cancelled', data: { donation } })
})

