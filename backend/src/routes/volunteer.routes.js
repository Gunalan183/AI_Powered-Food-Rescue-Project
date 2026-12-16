import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { getMyVolunteer, listVolunteers, updateMyVolunteer } from '../controllers/volunteer.controller.js'

const router = Router()
router.use(authMiddleware)

router.get('/me', getMyVolunteer)
router.patch('/me', updateMyVolunteer)
router.get('/', listVolunteers)

export default router
