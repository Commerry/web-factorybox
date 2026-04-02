import { Router } from 'express'
import {
  getMyLicense,
  getPlans,
  updateUserLicense,
} from '../controllers/license.controller'
import { requireAdmin } from '../middleware/auth.middleware'

const router = Router()

router.get('/', getMyLicense)
router.get('/plans', getPlans)
router.put('/users/:userId', requireAdmin, updateUserLicense)

export default router
