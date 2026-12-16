import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { roleMiddleware } from '../middleware/roleMiddleware.js'
import {
  deleteFeedback,
  exportCsv,
  getAnalytics,
  getStats,
  listActivity,
  listAllDonations,
  listAssessments,
  listFeedback,
  listNGOs,
  listPickups,
  listUsers,
  listVolunteers,
  updateUser,
  updateVolunteer,
  verifyNGO,
} from '../controllers/admin.controller.js'

const router = Router()

router.use(authMiddleware, roleMiddleware('admin'))

router.get('/stats', getStats)
router.get('/analytics', getAnalytics)
router.get('/activity', listActivity)

router.get('/users', listUsers)
router.patch('/users/:id', updateUser)

router.get('/ngos', listNGOs)
router.patch('/ngos/:id/verify', verifyNGO)

router.get('/volunteers', listVolunteers)
router.patch('/volunteers/:id', updateVolunteer)

router.get('/donations', listAllDonations)
router.get('/pickups', listPickups)
router.get('/assessments', listAssessments)

router.get('/feedback', listFeedback)
router.delete('/feedback/:id', deleteFeedback)

router.get('/export/:dataset', exportCsv)

export default router
