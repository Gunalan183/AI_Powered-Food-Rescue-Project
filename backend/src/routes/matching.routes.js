import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { suggestNGOs, confirmMatch, listAvailableForNgo } from '../controllers/matching.controller.js'

const router = Router()

router.use(authMiddleware)

router.get('/available', listAvailableForNgo)
router.get('/donations/:id/ngos', suggestNGOs)
router.post('/donations/:id/match', confirmMatch)

export default router
