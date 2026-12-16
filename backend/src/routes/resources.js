import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { roleMiddleware } from '../middleware/roleMiddleware.js'
import { createCrudController } from '../controllers/crud.controller.js'
import { User } from '../models/User.js'
import { NGO } from '../models/NGO.js'
import { Volunteer } from '../models/Volunteer.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { PickupAssignment } from '../models/PickupAssignment.js'
import { Delivery } from '../models/Delivery.js'
import { Notification } from '../models/Notification.js'
import { FoodAssessment } from '../models/FoodAssessment.js'
import { DemandPrediction } from '../models/DemandPrediction.js'
import { SurplusPrediction } from '../models/SurplusPrediction.js'
import { Feedback } from '../models/Feedback.js'
import { ActivityLog } from '../models/ActivityLog.js'

const buildRouter = (model, { adminOnly = false } = {}) => {
  const router = Router()
  const ctrl = createCrudController(model)
  router.use(authMiddleware)
  if (adminOnly) router.use(roleMiddleware('admin'))
  router.get('/', ctrl.list)
  router.get('/:id', ctrl.getById)
  router.post('/', ctrl.create)
  router.patch('/:id', ctrl.update)
  router.delete('/:id', ctrl.remove)
  return router
}

export const resourceRouters = {
  users: buildRouter(User),
  ngos: buildRouter(NGO),
  volunteers: buildRouter(Volunteer),
  donationRequests: buildRouter(DonationRequest),
  pickups: buildRouter(PickupAssignment),
  deliveries: buildRouter(Delivery),
  notifications: buildRouter(Notification),
  assessments: buildRouter(FoodAssessment),
  demandPredictions: buildRouter(DemandPrediction),
  surplusPredictions: buildRouter(SurplusPrediction),
  feedback: buildRouter(Feedback),
  activityLogs: buildRouter(ActivityLog, { adminOnly: true }),
}
