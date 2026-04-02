import { Router } from 'express'
import authRoutes from './auth.routes'
import deviceRoutes from './device.routes'
import dataRoutes from './data.routes'
import dashboardRoutes from './dashboard.routes'
import adminRoutes from './admin.routes'
import licenseRoutes from './license.routes'
import alertRoutes from './alert.routes'
import notificationRoutes from './notification.routes'
import settingsRoutes from './settings.routes'
import projectRoutes from './project.routes'
import apikeyRoutes from './apikey.routes'
import { authenticate } from '../middleware/auth.middleware'
import { checkLicense } from '../middleware/license.middleware'

const router = Router()

router.use('/auth', authRoutes)
router.use('/dashboard', authenticate, checkLicense, dashboardRoutes)
router.use('/devices', authenticate, checkLicense, deviceRoutes)
router.use('/data', authenticate, checkLicense, dataRoutes)
router.use('/admin', authenticate, adminRoutes)
router.use('/license', authenticate, licenseRoutes)
router.use('/alerts', authenticate, checkLicense, alertRoutes)
router.use('/notifications', authenticate, notificationRoutes)
router.use('/settings', authenticate, settingsRoutes)
router.use('/projects', authenticate, checkLicense, projectRoutes)
router.use('/api-keys', authenticate, checkLicense, apikeyRoutes)

export default router
