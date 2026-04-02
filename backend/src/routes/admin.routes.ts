import { Router } from 'express'
import {
  getAdminStats,
  listUsers,
  getUser,
  updateUser,
  deleteUser,
  listAllDevices,
  toggleUserActive,
} from '../controllers/admin.controller'
import { requireAdmin } from '../middleware/auth.middleware'

const router = Router()

router.use(requireAdmin)

router.get('/stats', getAdminStats)
router.get('/users', listUsers)
router.get('/users/:id', getUser)
router.put('/users/:id', updateUser)
router.delete('/users/:id', deleteUser)
router.patch('/users/:id/toggle-active', toggleUserActive)
router.get('/devices', listAllDevices)

export default router
