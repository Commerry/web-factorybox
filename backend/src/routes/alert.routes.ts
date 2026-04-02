import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import {
  getAlerts,
  getAlert,
  createAlert,
  updateAlert,
  deleteAlert,
  toggleAlert,
  getAlertStats
} from '../controllers/alert.controller'
import {
  createAlertSchema,
  updateAlertSchema,
  getAlertsSchema
} from '../validators/alert.validator'

const router = Router()

// All routes require authentication
router.use(authenticate)

/**
 * @route   GET /api/alerts
 * @desc    Get all alerts for current user
 * @access  Private
 */
router.get('/', getAlerts)

/**
 * @route   GET /api/alerts/stats
 * @desc    Get alert statistics
 * @access  Private
 */
router.get('/stats', getAlertStats)

/**
 * @route   GET /api/alerts/:id
 * @desc    Get single alert by ID
 * @access  Private
 */
router.get('/:id', getAlert)

/**
 * @route   POST /api/alerts
 * @desc    Create new alert
 * @access  Private
 */
router.post('/', createAlert)

/**
 * @route   PUT /api/alerts/:id
 * @desc    Update alert
 * @access  Private
 */
router.put('/:id', updateAlert)

/**
 * @route   PATCH /api/alerts/:id/toggle
 * @desc    Toggle alert active status
 * @access  Private
 */
router.patch('/:id/toggle', toggleAlert)

/**
 * @route   DELETE /api/alerts/:id
 * @desc    Delete alert
 * @access  Private
 */
router.delete('/:id', deleteAlert)

export default router
