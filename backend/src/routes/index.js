import { Router } from 'express'
import { getHealth, getStatus } from '../controllers/health.controller.js'
import authRoutes from './auth.routes.js'
import donationRoutes from './donation.routes.js'
import matchingRoutes from './matching.routes.js'
import requestRoutes from './request.routes.js'
import pickupRoutes from './pickup.routes.js'
import routingRoutes from './routing.routes.js'
import forecastRoutes from './forecast.routes.js'
import adminRoutes from './admin.routes.js'
import ngoRoutes from './ngo.routes.js'
import volunteerRoutes from './volunteer.routes.js'
import notificationRoutes from './notification.routes.js'
import { resourceRouters } from './resources.js'

const router = Router()

router.get('/health', getHealth)
router.get('/api/status', getStatus)
router.use('/api/v1/auth', authRoutes)
router.use('/api/v1/donations', donationRoutes)
router.use('/api/v1/matching', matchingRoutes)
router.use('/api/v1/requests', requestRoutes)
router.use('/api/v1/pickups', pickupRoutes)
router.use('/api/v1/routing', routingRoutes)
router.use('/api/v1/forecasts', forecastRoutes)
router.use('/api/v1/admin', adminRoutes)
router.use('/api/v1/ngos', ngoRoutes)
router.use('/api/v1/volunteers', volunteerRoutes)
router.use('/api/v1/notifications', notificationRoutes)

for (const [name, resourceRouter] of Object.entries(resourceRouters)) {
  router.use(`/api/v1/${name}`, resourceRouter)
}

export default router
