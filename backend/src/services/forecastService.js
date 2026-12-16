import { FoodDonation } from '../models/FoodDonation.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const REQUEST_TIMEOUT_MS = 30000

// Normalize quantities to a comparable unit: weight units → kg,
// everything else → item count (documented limitation, unit-agnostic).
const toComparable = (quantity, unit) => {
  const q = Number(quantity) || 0
  if (unit === 'grams') return q / 1000
  if (unit === 'kg') return q
  return q // pieces/boxes/packs/litres counted as units
}

const dayKey = (d) => new Date(d).toISOString().slice(0, 10)

/** Daily food-offered series (surplus proxy): all donations by day+category. */
export const buildSurplusSeries = async () => {
  const donations = await FoodDonation.find({ status: { $ne: 'cancelled' } })
    .select('foodCategory quantity unit preparationDate createdAt')
    .lean()

  const map = new Map()
  for (const d of donations) {
    const date = dayKey(d.preparationDate ?? d.createdAt)
    const category = d.foodCategory || 'other'
    const key = `${date}|${category}`
    map.set(key, (map.get(key) || 0) + toComparable(d.quantity, d.unit))
  }
  return [...map.entries()].map(([key, quantity]) => {
    const [date, category] = key.split('|')
    return { date, category, quantity: Math.round(quantity * 100) / 100 }
  })
}

/** Daily accepted-demand series: donations an NGO accepted, by accept date. */
export const buildDemandSeries = async () => {
  const requests = await DonationRequest.find({ status: 'accepted' })
    .populate({ path: 'donationId', select: 'foodCategory quantity unit preparationDate createdAt' })
    .lean()

  const map = new Map()
  for (const r of requests) {
    const d = r.donationId
    if (!d) continue
    const date = dayKey(r.respondedAt ?? r.createdAt)
    const category = d.foodCategory || 'other'
    const key = `${date}|${category}`
    map.set(key, (map.get(key) || 0) + toComparable(d.quantity, d.unit))
  }
  return [...map.entries()].map(([key, quantity]) => {
    const [date, category] = key.split('|')
    return { date, category, quantity: Math.round(quantity * 100) / 100 }
  })
}

/** Historical aggregates for charts: last N days of donations. */
export const buildHistory = async (days = 30) => {
  const since = new Date(Date.now() - days * 86400000)
  const donations = await FoodDonation.find({ createdAt: { $gte: since } })
    .select('foodCategory quantity unit createdAt status')
    .lean()

  const daily = new Map()
  const byCategory = new Map()
  for (const d of donations) {
    if (d.status === 'cancelled') continue
    const date = dayKey(d.createdAt)
    const qty = toComparable(d.quantity, d.unit)
    daily.set(date, (daily.get(date) || 0) + qty)
    const cat = d.foodCategory || 'other'
    byCategory.set(cat, (byCategory.get(cat) || 0) + qty)
  }
  return {
    daily: [...daily.entries()]
      .map(([date, quantity]) => ({ date, quantity: Math.round(quantity * 100) / 100 }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    byCategory: [...byCategory.entries()]
      .map(([category, quantity]) => ({ category, quantity: Math.round(quantity * 100) / 100 }))
      .sort((a, b) => b.quantity - a.quantity),
    totalRecords: donations.length,
    days,
  }
}

export const runForecast = async (kind, series, horizonDays = 7) => {
  let response
  try {
    response = await fetch(`${env.aiServiceUrl}/forecast/${kind}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ series, horizon_days: horizonDays }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (err) {
    throw new ApiError(502, `AI service unreachable: ${err.message}`)
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new ApiError(502, `AI forecast error (${response.status}): ${detail.slice(0, 200)}`)
  }
  return response.json()
}
