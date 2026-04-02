import express, { Application } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { env } from './config/env'
import apiRoutes from './routes'
import { errorHandler, notFound } from './middleware/error.middleware'

const app: Application = express()

// ── Security headers ──────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: env.isProduction,
    crossOriginEmbedderPolicy: env.isProduction,
  })
)

// ── CORS ──────────────────────────────────────────────────────
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

// ── Rate limiting ─────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' },
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, error: 'Too many login attempts, please try again later.' },
})

app.use('/api', limiter)
app.use('/api/auth/login', authLimiter)
app.use('/api/auth/register', authLimiter)

// ── Body parsing ──────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// ── Logging ───────────────────────────────────────────────────
if (env.isDevelopment) {
  app.use(morgan('dev'))
} else {
  app.use(morgan('combined'))
}

// ── Health check ──────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: env.APP_NAME, timestamp: new Date().toISOString() })
})

// ── API Routes ────────────────────────────────────────────────
app.use('/api', apiRoutes)

// ── 404 + Error handlers ──────────────────────────────────────
app.use(notFound)
app.use(errorHandler)

export default app
