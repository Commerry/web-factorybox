import { Router } from 'express'
import {
  getDeviceHistory,
  getDeviceSummary,
  exportDeviceData,
} from '../controllers/data.controller'

const router = Router()

router.get('/:deviceId/history', getDeviceHistory)
router.get('/:deviceId/summary', getDeviceSummary)
router.get('/:deviceId/export', exportDeviceData)

export default router
