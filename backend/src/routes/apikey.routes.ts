import { Router } from 'express'
import {
  listApiKeys,
  getApiKey,
  createApiKey,
  updateApiKey,
  regenerateApiKey,
  revokeApiKey,
  deleteApiKey,
  getApiKeyStats,
} from '../controllers/apikey.controller'

const router = Router()

router.get('/', listApiKeys)
router.post('/', createApiKey)
router.get('/:id', getApiKey)
router.put('/:id', updateApiKey)
router.post('/:id/regenerate', regenerateApiKey)
router.post('/:id/revoke', revokeApiKey)
router.delete('/:id', deleteApiKey)
router.get('/:id/stats', getApiKeyStats)

export default router
