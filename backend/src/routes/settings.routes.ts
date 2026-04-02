import { Router } from 'express'
import { getMqttConfig, getHttpApiConfig, getSensorTypes } from '../controllers/settings.controller'

const router = Router()

router.get('/mqtt-config', getMqttConfig)
router.get('/http-api-config', getHttpApiConfig)
router.get('/sensor-types', getSensorTypes)

export default router
