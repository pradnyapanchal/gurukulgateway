import compression from 'compression'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import mongoose from 'mongoose'
import morgan from 'morgan'
import { env } from './config/env'
import { csrfGuard } from './middleware/auth'
import adminRoutes from './routes/admin.routes'
import authRoutes from './routes/auth.routes'
import ownerRoutes from './routes/owner.routes'
import notificationRoutes from './routes/notification.routes'
import ownerSignupRoutes from './routes/ownerSignup.routes'
import registrationRoutes from './routes/registration.routes'
import { errorHandler, notFound } from './middleware/error'
import { facilityRoutes, nestedRoutes, photoRoutes, reviewRoutes } from './routes/related.routes'
import schoolRoutes from './routes/school.routes'

export function createApp() {
  const app = express()
  app.set('trust proxy', 1)

  app.use(helmet())
  app.use(cors({ origin: env.corsOrigins, credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'X-Requested-With'] }))
  app.use(compression())
  app.use(['/api/owner/schools', '/api/admin/schools'], express.json({ limit: '7mb' })) // photo uploads arrive as base64
  app.use(express.json({ limit: '100kb' }))
  if (!env.isProd) app.use(morgan('dev'))
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }))

  app.use('/api', csrfGuard)
  app.use('/api/auth', authRoutes)
  app.use('/api/admin', adminRoutes)
  app.use('/api/owner-signup', ownerSignupRoutes)
  app.use('/api/owner', ownerRoutes)
  app.use('/api/notifications', notificationRoutes)
  app.use('/api/school-registrations', registrationRoutes)
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
  })
  app.use('/api/schools', nestedRoutes) // /api/schools/:idOrSlug/reviews | facilities | photos | profile
  app.use('/api/schools', schoolRoutes)
  app.use('/api/reviews', reviewRoutes)
  app.use('/api/facilities', facilityRoutes)
  app.use('/api/photos', photoRoutes)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
