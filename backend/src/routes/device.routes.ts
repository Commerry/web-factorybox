import { Router } from 'express'
import {
  listDevices,
  getDevice,
  createDevice,
  updateDevice,
  deleteDevice,
  regenerateApiKey,
  getDeviceLatestData,
} from '../controllers/device.controller'
import { validate } from '../middleware/validate.middleware'
import { checkDeviceLimit } from '../middleware/license.middleware'
import { createDeviceSchema, updateDeviceSchema } from '../validators/device.validator'

const router = Router()

router.get('/', listDevices)
router.post('/', validate(createDeviceSchema), checkDeviceLimit, createDevice)
router.get('/:id', getDevice)
router.put('/:id', validate(updateDeviceSchema), updateDevice)
router.delete('/:id', deleteDevice)
router.post('/:id/regenerate-key', regenerateApiKey)
router.get('/:id/latest', getDeviceLatestData)

export default router
