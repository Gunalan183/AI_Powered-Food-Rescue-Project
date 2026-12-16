import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import {
  assignVolunteer,
  claimTask,
  listAvailableTasks,
  listTasks,
  reassignTask,
  suggestVolunteers,
  updateTaskStatus,
  verifyDelivery,
} from '../controllers/pickup.controller.js'
import { uploadImage } from '../middleware/upload.js'

const router = Router()

router.use(authMiddleware)

router.get('/suggest/:donationId', suggestVolunteers)
router.post('/assign', assignVolunteer)
router.get('/available', listAvailableTasks)
router.post('/claim', claimTask)
router.get('/mine', listTasks)
router.post('/:id/status', updateTaskStatus)
router.post('/:id/verify-delivery', uploadImage, verifyDelivery)
router.post('/:id/reassign', reassignTask)

export default router
