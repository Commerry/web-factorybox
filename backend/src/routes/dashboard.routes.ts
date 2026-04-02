import { Router } from 'express'
import { getDashboardStats, getSystemStats } from '../controllers/dashboard.controller'
import { requireAdmin } from '../middleware/auth.middleware'

const router = Router()

/**
 * @route   GET /api/dashboard/stats
 * @desc    Get dashboard statistics for authenticated user
 *          - Admin: sees all devices across all users
 *          - User: sees only their own devices
 * @access  Private
 */
router.get('/stats', getDashboardStats)

/**
 * @route   GET /api/dashboard/system
 * @desc    Get system-wide statistics (admin only)
 * @access  Private (Admin)
 */
router.get('/system', requireAdmin, getSystemStats)

export default router
