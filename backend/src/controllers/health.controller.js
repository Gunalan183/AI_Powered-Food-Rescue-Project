import { sendSuccess } from '../utils/apiResponse.js'
import { getDbStatus } from '../config/db.js'

export const getHealth = (req, res) => {
  sendSuccess(res, {
    service: 'food-rescue-backend',
    status: 'ok',
    timestamp: new Date().toISOString(),
  })
}

export const getStatus = (req, res) => {
  const db = getDbStatus()
  sendSuccess(res, {
    service: 'food-rescue-backend',
    phase: 3,
    database: {
      connected: db.state === 1,
      state: db.states[db.state] ?? 'unknown',
    },
    aiService: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  })
}
