import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import swaggerUi from 'swagger-ui-express'
import path from 'node:path'
import { env } from './config/env.js'
import { openapiSpec } from './config/openapi.js'
import routes from './routes/index.js'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'
import { mongoSanitize } from './middleware/sanitize.js'

const app = express()

app.use(helmet())
app.use(cors({ origin: env.clientUrl, credentials: true }))

// Rate limiting: generous global ceiling + strict auth endpoints.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
})
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many auth attempts, please try again later.' },
})
app.use(globalLimiter)
app.use('/api/v1/auth', authLimiter)

app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')))
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true }))
// Strip MongoDB operators ($, .) from user-supplied body/query values.
app.use(mongoSanitize)

// API documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, { customSiteTitle: 'Food Rescue API Docs' }))
app.get('/api/docs.json', (req, res) => res.json(openapiSpec))

app.use(routes)

app.use(notFound)
app.use(errorHandler)

export default app
