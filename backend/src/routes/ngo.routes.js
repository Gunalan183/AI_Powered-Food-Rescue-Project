import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { roleMiddleware } from '../middleware/roleMiddleware.js'
import { getMyProfile, getMyStats, listDirectory, updateMyProfile } from '../controllers/ngo.controller.js'

const router = Router()

// NOTE: mounted at /api/v1/ngos BEFORE the generic resource router —
// these /me routes take precedence for the NGO's own profile only.
router.get('/directory', authMiddleware, listDirectory)
router.get('/me', authMiddleware, roleMiddleware('ngo'), getMyProfile)
router.get('/me/stats', authMiddleware, roleMiddleware('ngo'), getMyStats)
router.patch('/me', authMiddleware, roleMiddleware('ngo'), updateMyProfile)

export default router
