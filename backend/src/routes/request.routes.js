import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { listMyRequests, respondToRequest } from '../controllers/request.controller.js'

const router = Router()

router.use(authMiddleware)

router.get('/mine', listMyRequests)
router.post('/:id/respond', respondToRequest)

export default router
