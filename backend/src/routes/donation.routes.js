import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { roleMiddleware } from '../middleware/roleMiddleware.js'
import { uploadImage } from '../middleware/upload.js'
import {
  assessDonation,
  cancelDonation,
  createDonation,
  getDonation,
  getDonationAssessment,
  getMyDonationStats,
  listMyDonations,
  updateDonation,
} from '../controllers/donation.controller.js'

const router = Router()

router.use(authMiddleware)

router.post('/', roleMiddleware('donor', 'admin'), uploadImage, createDonation)
router.get('/mine', listMyDonations)
router.get('/mine/stats', getMyDonationStats)
router.get('/:id', getDonation)
router.patch('/:id', updateDonation)
router.post('/:id/cancel', cancelDonation)
router.post('/:id/assess', assessDonation)
router.get('/:id/assessment', getDonationAssessment)
router.delete('/:id', cancelDonation)

export default router
