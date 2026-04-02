import { Router } from 'express'
import {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getProjectStats,
} from '../controllers/project.controller'

const router = Router()

router.get('/', listProjects)
router.post('/', createProject)
router.get('/:id', getProject)
router.put('/:id', updateProject)
router.delete('/:id', deleteProject)
router.get('/:id/stats', getProjectStats)

export default router
