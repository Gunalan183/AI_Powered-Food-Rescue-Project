import { User } from '../models/User.js'
import { NGO } from '../models/NGO.js'
import { Volunteer } from '../models/Volunteer.js'
import { FoodDonation } from '../models/FoodDonation.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { PickupAssignment } from '../models/PickupAssignment.js'
import { FoodAssessment } from '../models/FoodAssessment.js'
import { Feedback } from '../models/Feedback.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { Notification } from '../models/Notification.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { emitNotification } from '../socket.js'

// Weight-like units normalize to kg; countable units are tracked separately
// (same convention as forecastService.toComparable).
const toKg = (quantity, unit) => {
  const q = Number(quantity) || 0
  if (unit === 'grams') return q / 1000
  if (unit === 'kg' || unit === 'litres') return q
  return 0
}

const toItems = (quantity, unit) =>
  ['pieces', 'boxes', 'packs'].includes(unit) ? Number(quantity) || 0 : 0

const RESCUED_STATUSES = ['picked_up', 'delivered', 'completed']
const ACTIVE_PICKUP_STATUSES = [
  'assigned',
  'accepted',
  'going_to_pickup',
  'arrived_at_pickup',
  'food_collected',
  'going_to_ngo',
  'delivered',
]

const monthKey = (d) => {
  const date = new Date(d)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}
const monthLabel = (key) => {
  const [y, m] = key.split('-')
  return new Date(Number(y), Number(m) - 1, 1).toLocaleString('en', { month: 'short' })
}

const lastMonths = (n) => {
  const out = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

const paginate = (page, limit) => ({
  skip: (Math.max(1, page) - 1) * limit,
  limit: Math.min(100, Math.max(1, limit)),
})

const logActivity = (req, action, entity, entityId, details) =>
  ActivityLog.create({ actorId: req.user._id, action, entity, entityId, details }).catch(() => {})

/* ---------------- Stats ---------------- */

export const getStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    roleCounts,
    totalNGOs,
    verifiedNGOs,
    totalVolunteers,
    totalDonations,
    statusCounts,
    activePickups,
    pendingRequests,
    pendingAssessments,
    rescuedDonations,
    feedbackStats,
  ] = await Promise.all([
    User.countDocuments({}),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    NGO.countDocuments({}),
    NGO.countDocuments({ verificationStatus: 'verified' }),
    Volunteer.countDocuments({}),
    FoodDonation.countDocuments({}),
    FoodDonation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    PickupAssignment.countDocuments({ assignmentStatus: { $in: ACTIVE_PICKUP_STATUSES } }),
    DonationRequest.countDocuments({ status: 'pending' }),
    FoodAssessment.countDocuments({ requiresHumanVerification: true }),
    FoodDonation.find({ status: { $in: RESCUED_STATUSES } })
      .select('quantity unit')
      .lean(),
    Feedback.aggregate([
      { $group: { _id: null, count: { $sum: 1 }, avgRating: { $avg: '$rating' } } },
    ]),
  ])

  const statusMap = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]))
  const roles = Object.fromEntries(roleCounts.map((r) => [r._id, r.count]))
  const foodRescuedKg = rescuedDonations.reduce((s, d) => s + toKg(d.quantity, d.unit), 0)
  const foodRescuedItems = rescuedDonations.reduce((s, d) => s + toItems(d.quantity, d.unit), 0)

  res.json({
    success: true,
    data: {
      totalUsers,
      donors: roles.donor || 0,
      ngos: roles.ngo || 0,
      volunteers: roles.volunteer || 0,
      admins: roles.admin || 0,
      totalNGOs,
      verifiedNGOs,
      pendingNGOs: totalNGOs - verifiedNGOs,
      totalVolunteers,
      totalDonations,
      availableDonations: statusMap.available || 0,
      completedDonations: statusMap.completed || 0,
      inProgressDonations: (statusMap.picked_up || 0) + (statusMap.delivered || 0),
      cancelledDonations: (statusMap.cancelled || 0) + (statusMap.rejected || 0) + (statusMap.expired || 0),
      activePickups,
      pendingRequests,
      pendingAssessments,
      foodRescuedKg: Math.round(foodRescuedKg * 10) / 10,
      foodRescuedItems,
      feedbackCount: feedbackStats[0]?.count || 0,
      averageRating: feedbackStats[0]?.avgRating
        ? Math.round(feedbackStats[0].avgRating * 10) / 10
        : null,
    },
  })
})

/* ---------------- Analytics / charts ---------------- */

export const getAnalytics = asyncHandler(async (req, res) => {
  const twelveMonths = lastMonths(12)
  const sixMonths = lastMonths(6)
  const since = new Date()
  since.setMonth(since.getMonth() - 11)
  since.setDate(1)
  since.setHours(0, 0, 0, 0)

  const [donations, requests] = await Promise.all([
    FoodDonation.find({ createdAt: { $gte: since } })
      .select('foodCategory quantity unit status createdAt')
      .lean(),
    DonationRequest.find({ createdAt: { $gte: since } })
      .select('ngoId status createdAt donationId')
      .lean(),
  ])

  // Monthly donations (count + kg-equivalent)
  const monthly = new Map(twelveMonths.map((m) => [m, { month: monthLabel(m), donations: 0, kg: 0 }]))
  for (const d of donations) {
    const key = monthKey(d.createdAt)
    const bucket = monthly.get(key)
    if (!bucket) continue
    bucket.donations += 1
    bucket.kg += toKg(d.quantity, d.unit)
  }
  const monthlyDonations = [...monthly.values()].map((b) => ({ ...b, kg: Math.round(b.kg * 10) / 10 }))

  // Category distribution
  const catMap = new Map()
  for (const d of donations) {
    const cur = catMap.get(d.foodCategory) || { category: d.foodCategory, donations: 0, kg: 0 }
    cur.donations += 1
    cur.kg += toKg(d.quantity, d.unit)
    catMap.set(d.foodCategory, cur)
  }
  const categoryDistribution = [...catMap.values()]
    .map((c) => ({ ...c, kg: Math.round(c.kg * 10) / 10 }))
    .sort((a, b) => b.donations - a.donations)

  // Status distribution (all-time)
  const statusCounts = await FoodDonation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  const statusDistribution = statusCounts.map((s) => ({ status: s._id, count: s.count }))

  // NGO performance: accepted requests + rescued kg per NGO
  const accepted = requests.filter((r) => r.status === 'accepted')
  const donationById = new Map(donations.map((d) => [d._id.toString(), d]))
  const ngoMap = new Map()
  for (const r of accepted) {
    const key = r.ngoId.toString()
    const cur = ngoMap.get(key) || { ngoId: key, accepted: 0, kg: 0 }
    cur.accepted += 1
    const donation = donationById.get(r.donationId?.toString())
    if (donation) cur.kg += toKg(donation.quantity, donation.unit)
    ngoMap.set(key, cur)
  }
  const ngoIds = [...ngoMap.keys()]
  const ngoDocs = await NGO.find({ _id: { $in: ngoIds } })
    .select('organizationName verificationStatus')
    .lean()
  const ngoName = new Map(ngoDocs.map((n) => [n._id.toString(), n.organizationName]))
  const ngoPerformance = [...ngoMap.values()]
    .map((n) => ({
      ngoId: n.ngoId,
      name: ngoName.get(n.ngoId) || 'Unknown NGO',
      acceptedRequests: n.accepted,
      kg: Math.round(n.kg * 10) / 10,
    }))
    .sort((a, b) => b.acceptedRequests - a.acceptedRequests)
    .slice(0, 10)

  // Volunteer activity: completed tasks + distance per volunteer
  const volunteerAgg = await PickupAssignment.aggregate([
    { $match: { assignmentStatus: 'completed', volunteerId: { $ne: null } } },
    {
      $group: {
        _id: '$volunteerId',
        completed: { $sum: 1 },
        distanceKm: { $sum: '$estimatedDistance' },
      },
    },
    { $sort: { completed: -1 } },
    { $limit: 10 },
  ])
  const volunteerIds = volunteerAgg.map((v) => v._id)
  const volUsers = await User.find({ _id: { $in: volunteerIds } }).select('name').lean()
  const volNameByUser = new Map(volUsers.map((u) => [u._id.toString(), u.name]))
  const volunteerActivity = volunteerAgg.map((v) => ({
    // volunteerId on PickupAssignment refs User directly
    volunteerId: v._id,
    name: volNameByUser.get(v._id.toString()) || 'Volunteer',
    completedTasks: v.completed,
    distanceKm: Math.round((v.distanceKm || 0) * 10) / 10,
  }))

  // Demand trend: accepted requests per month (6 months)
  const demandMap = new Map(sixMonths.map((m) => [m, 0]))
  for (const r of requests) {
    if (r.status !== 'accepted') continue
    const key = monthKey(r.createdAt)
    if (demandMap.has(key)) demandMap.set(key, demandMap.get(key) + 1)
  }
  const demandTrend = [...demandMap.entries()].map(([key, count]) => ({
    month: monthLabel(key),
    acceptedRequests: count,
  }))

  // Surplus trend: donated kg per month (6 months)
  const surplusMap = new Map(sixMonths.map((m) => [m, 0]))
  for (const d of donations) {
    const key = monthKey(d.createdAt)
    if (surplusMap.has(key)) surplusMap.set(key, surplusMap.get(key) + toKg(d.quantity, d.unit))
  }
  const surplusTrend = [...surplusMap.entries()].map(([key, kg]) => ({
    month: monthLabel(key),
    kg: Math.round(kg * 10) / 10,
  }))

  res.json({
    success: true,
    data: {
      monthlyDonations,
      categoryDistribution,
      statusDistribution,
      ngoPerformance,
      volunteerActivity,
      demandTrend,
      surplusTrend,
    },
  })
})

/* ---------------- Users ---------------- */

export const listUsers = asyncHandler(async (req, res) => {
  const { role, q, page = 1, limit = 20 } = req.query
  const { skip, limit: lim } = paginate(Number(page), Number(limit))
  const filter = {}
  if (role && ['donor', 'ngo', 'volunteer', 'admin'].includes(role)) filter.role = role
  if (q) filter.$or = [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }]

  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(lim).lean(),
    User.countDocuments(filter),
  ])
  res.json({ success: true, data: { users, total, page: Number(page), limit: lim } })
})

export const updateUser = asyncHandler(async (req, res) => {
  const { isActive, isVerified } = req.body
  const target = await User.findById(req.params.id)
  if (!target) throw new ApiError(404, 'User not found')
  if (target.role === 'admin' && target._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Cannot modify administrator accounts')
  }
  if (target._id.toString() === req.user._id.toString() && isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account')
  }
  const updates = {}
  if (typeof isActive === 'boolean') updates.isActive = isActive
  if (typeof isVerified === 'boolean') updates.isVerified = isVerified
  if (!Object.keys(updates).length) throw new ApiError(400, 'No valid fields to update')

  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password').lean()
  await logActivity(req, 'user.update', 'User', user._id, updates)
  res.json({ success: true, data: { user } })
})

/* ---------------- NGOs ---------------- */

export const listNGOs = asyncHandler(async (req, res) => {
  const { status, q } = req.query
  const filter = {}
  if (status && ['pending', 'verified', 'rejected'].includes(status)) filter.verificationStatus = status
  if (q) filter.organizationName = { $regex: q, $options: 'i' }

  const ngos = await NGO.find(filter)
    .populate('userId', 'name email phone isActive')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean()
  res.json({ success: true, data: { ngos, total: ngos.length } })
})

export const verifyNGO = asyncHandler(async (req, res) => {
  const { status } = req.body
  if (!['pending', 'verified', 'rejected'].includes(status)) {
    throw new ApiError(400, 'status must be pending, verified or rejected')
  }
  const ngo = await NGO.findById(req.params.id)
  if (!ngo) throw new ApiError(404, 'NGO not found')
  ngo.verificationStatus = status
  await ngo.save()

  const title =
    status === 'verified'
      ? 'NGO verified'
      : status === 'rejected'
        ? 'NGO verification rejected'
        : 'NGO verification updated'
  const notif = await Notification.create({
    userId: ngo.userId,
    type: 'system',
    title,
    message: `${ngo.organizationName} was marked as ${status} by the administrator.`,
    relatedId: ngo._id,
    relatedModel: 'NGO',
  }).catch(() => null)
  if (notif) emitNotification(ngo.userId, notif)

  await logActivity(req, `ngo.verify.${status}`, 'NGO', ngo._id, { organizationName: ngo.organizationName })
  res.json({ success: true, data: { ngo } })
})

/* ---------------- Volunteers ---------------- */

export const listVolunteers = asyncHandler(async (req, res) => {
  const { status, q } = req.query
  const filter = {}
  if (status && ['available', 'busy', 'offline'].includes(status)) filter.availabilityStatus = status

  const volunteers = await Volunteer.find(filter)
    .populate('userId', 'name email phone isActive')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean()

  const userIds = volunteers.map((v) => v.userId?._id || v.userId).filter(Boolean)
  const nameFilter = q
    ? await User.find({ _id: { $in: userIds }, $or: [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }] }).select('_id').lean()
    : null
  const allowed = nameFilter ? new Set(nameFilter.map((u) => u._id.toString())) : null

  const filtered = volunteers.filter((v) => {
    const uid = (v.userId?._id || v.userId)?.toString()
    return !allowed || allowed.has(uid)
  })
  res.json({ success: true, data: { volunteers: filtered, total: filtered.length } })
})

export const updateVolunteer = asyncHandler(async (req, res) => {
  const { availabilityStatus } = req.body
  if (!['available', 'busy', 'offline'].includes(availabilityStatus)) {
    throw new ApiError(400, 'availabilityStatus must be available, busy or offline')
  }
  const volunteer = await Volunteer.findByIdAndUpdate(
    req.params.id,
    { availabilityStatus },
    { new: true },
  ).populate('userId', 'name email').lean()
  if (!volunteer) throw new ApiError(404, 'Volunteer not found')
  await logActivity(req, 'volunteer.updateStatus', 'Volunteer', volunteer._id, { availabilityStatus })
  res.json({ success: true, data: { volunteer } })
})

/* ---------------- Donations ---------------- */

export const listAllDonations = asyncHandler(async (req, res) => {
  const { status, q, page = 1, limit = 20 } = req.query
  const { skip, limit: lim } = paginate(Number(page), Number(limit))
  const filter = {}
  if (status) filter.status = status
  if (q) filter.foodName = { $regex: q, $options: 'i' }

  const [donations, total] = await Promise.all([
    FoodDonation.find(filter)
      .populate('donorId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .lean(),
    FoodDonation.countDocuments(filter),
  ])
  res.json({ success: true, data: { donations, total, page: Number(page), limit: lim } })
})

/* ---------------- Pickups ---------------- */

export const listPickups = asyncHandler(async (req, res) => {
  const { active } = req.query
  const filter = active === 'true' ? { assignmentStatus: { $in: ACTIVE_PICKUP_STATUSES } } : {}
  const pickups = await PickupAssignment.find(filter)
    .populate('volunteerId', 'name email')
    .populate('donorId', 'name email')
    .populate({ path: 'ngoId', select: 'organizationName' })
    .populate({ path: 'donationId', select: 'foodName foodCategory quantity unit status' })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean()
  res.json({ success: true, data: { pickups, total: pickups.length } })
})

/* ---------------- AI assessments ---------------- */

export const listAssessments = asyncHandler(async (req, res) => {
  const [assessments, byPrediction, total] = await Promise.all([
    FoodAssessment.find()
      .populate({ path: 'donationId', select: 'foodName foodCategory status donorId' })
      .sort({ assessedAt: -1 })
      .limit(100)
      .lean(),
    FoodAssessment.aggregate([{ $group: { _id: '$prediction', count: { $sum: 1 } } }]),
    FoodAssessment.countDocuments(),
  ])
  res.json({
    success: true,
    data: {
      assessments,
      total,
      byPrediction: Object.fromEntries(byPrediction.map((p) => [p._id, p.count])),
    },
  })
})

/* ---------------- Feedback ---------------- */

export const listFeedback = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query
  const { skip, limit: lim } = paginate(Number(page), Number(limit))
  const [feedback, total, stats] = await Promise.all([
    Feedback.find()
      .populate('userId', 'name email role')
      .populate({ path: 'donationId', select: 'foodName' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .lean(),
    Feedback.countDocuments(),
    Feedback.aggregate([{ $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }]),
  ])
  res.json({
    success: true,
    data: {
      feedback,
      total,
      page: Number(page),
      limit: lim,
      averageRating: stats[0]?.avg ? Math.round(stats[0].avg * 10) / 10 : null,
    },
  })
})

export const deleteFeedback = asyncHandler(async (req, res) => {
  const feedback = await Feedback.findByIdAndDelete(req.params.id)
  if (!feedback) throw new ApiError(404, 'Feedback not found')
  await logActivity(req, 'feedback.delete', 'Feedback', feedback._id)
  res.json({ success: true, data: { deleted: true } })
})

/* ---------------- Activity ---------------- */

export const listActivity = asyncHandler(async (req, res) => {
  const logs = await ActivityLog.find()
    .populate('actorId', 'name role')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()
  res.json({ success: true, data: { logs, total: logs.length } })
})

/* ---------------- CSV export ---------------- */

const csvEscape = (v) => {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const sendCsv = (res, filename, header, rows) => {
  const csv = [header.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n')
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.send(csv)
}

export const exportCsv = asyncHandler(async (req, res) => {
  const { dataset } = req.params

  if (dataset === 'donations') {
    const donations = await FoodDonation.find()
      .populate('donorId', 'name email')
      .sort({ createdAt: -1 })
      .lean()
    return sendCsv(
      res,
      'donations.csv',
      ['ID', 'Food', 'Category', 'Qty', 'Unit', 'Type', 'Status', 'Donor', 'Created'],
      donations.map((d) => [
        d._id, d.foodName, d.foodCategory, d.quantity, d.unit, d.foodType,
        d.status, d.donorId?.name || d.donorId?.email || '', d.createdAt,
      ]),
    )
  }

  if (dataset === 'users') {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean()
    return sendCsv(
      res,
      'users.csv',
      ['ID', 'Name', 'Email', 'Phone', 'Role', 'Verified', 'Active', 'Joined'],
      users.map((u) => [u._id, u.name, u.email, u.phone || '', u.role, u.isVerified, u.isActive, u.createdAt]),
    )
  }

  if (dataset === 'feedback') {
    const feedback = await Feedback.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .lean()
    return sendCsv(
      res,
      'feedback.csv',
      ['ID', 'User', 'Rating', 'Comment', 'Created'],
      feedback.map((f) => [f._id, f.userId?.name || f.userId?.email || '', f.rating, f.comment || '', f.createdAt]),
    )
  }

  throw new ApiError(404, 'Unknown dataset')
})
