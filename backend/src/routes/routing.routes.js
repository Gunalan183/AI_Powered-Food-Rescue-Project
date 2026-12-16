import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { ApiError } from '../utils/ApiError.js'
import { getRoute, getTrip, resolveMapsLink } from '../services/routingService.js'

const router = Router()
router.use(authMiddleware)

const isCoord = (c) =>
  Array.isArray(c) && c.length === 2 && c.every((n) => typeof n === 'number')

const normalizePoint = (p) => {
  if (isCoord(p)) return p
  const coords = p?.coordinates
  if (isCoord(coords)) return coords
  return null
}

router.post(
  '/route',
  asyncHandler(async (req, res) => {
    const from = normalizePoint(req.body?.from)
    const to = normalizePoint(req.body?.to)
    if (!from || !to) throw new ApiError(400, 'from and to must be [lng, lat] or GeoJSON points')
    const result = await getRoute(from, to)
    res.json({ success: true, data: result })
  }),
)

router.get(
  '/resolve',
  asyncHandler(async (req, res) => {
    const url = req.query.url
    if (!url || typeof url !== 'string') throw new ApiError(400, 'url query parameter is required')
    const result = await resolveMapsLink(url)
    res.json({ success: true, data: result })
  }),
)

router.post(
  '/trip',
  asyncHandler(async (req, res) => {
    const stops = (req.body?.stops ?? []).map(normalizePoint)
    if (stops.some((s) => !s)) throw new ApiError(400, 'stops must be [lng, lat] or GeoJSON points')
    const result = await getTrip(stops)
    res.json({ success: true, data: result })
  }),
)

export default router
