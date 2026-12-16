import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { roleMiddleware } from '../middleware/roleMiddleware.js'
import {
  generateDemand,
  generateSurplus,
  getSummary,
} from '../controllers/forecast.controller.js'

const router = Router()

router.use(authMiddleware, roleMiddleware('admin', 'ngo'))

router.get('/summary', getSummary)
router.post('/demand/generate', generateDemand)
router.post('/surplus/generate', generateSurplus)

export default router
