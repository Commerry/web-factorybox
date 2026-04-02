import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../types'
import { sendSuccess, sendError, sendCreated, parsePagination, paginate } from '../utils/response'

// ─── List Projects ────────────────────────────────────────────────

export async function listProjects(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { page, limit, skip } = parsePagination(req.query as Record<string, string>)
    const { isActive } = req.query

    const [projects, total] = await prisma.$transaction([
      prisma.project.findMany({
        where: {
          userId,
          ...(isActive !== undefined && { isActive: isActive === 'true' }),
        },
        include: {
          _count: {
            select: {
              devices: true,
              apiKeys: {
                where: { status: 'ACTIVE' },
              },
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.project.count({
        where: {
          userId,
          ...(isActive !== undefined && { isActive: isActive === 'true' }),
        },
      }),
    ])

    sendSuccess(res, projects, 'Projects retrieved', 200, paginate(total, page, limit))
  } catch (error) {
    next(error)
  }
}

// ─── Get Project Details ──────────────────────────────────────────

export async function getProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const project = await prisma.project.findFirst({
      where: { id, userId },
      include: {
        devices: {
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: {
                sensorData: true,
                alerts: true,
              },
            },
          },
        },
        apiKeys: {
          where: { status: 'ACTIVE' },
          select: {
            id: true,
            name: true,
            key: true,
            status: true,
            permissions: true,
            rateLimit: true,
            lastUsedAt: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            devices: true,
            apiKeys: true,
          },
        },
      },
    })

    if (!project) {
      sendError(res, 'Project not found', 404, 'PROJECT_NOT_FOUND')
      return
    }

    // Mask API keys
    const maskedProject = {
      ...project,
      apiKeys: project.apiKeys.map((key) => ({
        ...key,
        key: `fbx_****...${key.key.slice(-8)}`,
      })),
    }

    sendSuccess(res, maskedProject, 'Project retrieved')
  } catch (error) {
    next(error)
  }
}

// ─── Create Project ───────────────────────────────────────────────

export async function createProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { name, description, color, metadata } = req.body

    const project = await prisma.project.create({
      data: {
        userId,
        name,
        description,
        color: color || '#3B82F6',
        metadata,
      },
      include: {
        _count: {
          select: {
            devices: true,
            apiKeys: true,
          },
        },
      },
    })

    sendCreated(res, project, 'Project created successfully')
  } catch (error) {
    next(error)
  }
}

// ─── Update Project ───────────────────────────────────────────────

export async function updateProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params
    const { name, description, color, isActive, metadata } = req.body

    const exists = await prisma.project.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'Project not found', 404, 'PROJECT_NOT_FOUND')
      return
    }

    const project = await prisma.project.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(color && { color }),
        ...(isActive !== undefined && { isActive }),
        ...(metadata !== undefined && { metadata }),
      },
      include: {
        _count: {
          select: {
            devices: true,
            apiKeys: true,
          },
        },
      },
    })

    sendSuccess(res, project, 'Project updated')
  } catch (error) {
    next(error)
  }
}

// ─── Delete Project ───────────────────────────────────────────────

export async function deleteProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const exists = await prisma.project.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'Project not found', 404, 'PROJECT_NOT_FOUND')
      return
    }

    // Check if project has devices
    const deviceCount = await prisma.device.count({ where: { projectId: id } })
    if (deviceCount > 0) {
      sendError(
        res,
        `Cannot delete project with ${deviceCount} device(s). Remove devices first or set project to null.`,
        400,
        'PROJECT_HAS_DEVICES'
      )
      return
    }

    await prisma.project.delete({ where: { id } })

    sendSuccess(res, null, 'Project deleted')
  } catch (error) {
    next(error)
  }
}

// ─── Get Project Statistics ───────────────────────────────────────

export async function getProjectStats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const project = await prisma.project.findFirst({
      where: { id, userId },
      include: {
        devices: {
          include: {
            sensorData: {
              orderBy: { timestamp: 'desc' },
              take: 1000,
            },
            _count: {
              select: {
                sensorData: true,
                alerts: true,
              },
            },
          },
        },
        apiKeys: true,
      },
    })

    if (!project) {
      sendError(res, 'Project not found', 404, 'PROJECT_NOT_FOUND')
      return
    }

    const now = new Date()
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    const stats = {
      devices: {
        total: project.devices.length,
        online: project.devices.filter((d) => d.status === 'ONLINE').length,
        offline: project.devices.filter((d) => d.status === 'OFFLINE').length,
        error: project.devices.filter((d) => d.status === 'ERROR').length,
      },
      apiKeys: {
        total: project.apiKeys.length,
        active: project.apiKeys.filter((k) => k.status === 'ACTIVE').length,
        revoked: project.apiKeys.filter((k) => k.status === 'REVOKED').length,
        expired: project.apiKeys.filter((k) => k.status === 'EXPIRED').length,
      },
      data: {
        totalRecords: project.devices.reduce((sum, d) => sum + d._count.sensorData, 0),
        last24h: project.devices.reduce(
          (sum, d) => sum + d.sensorData.filter((s) => s.timestamp >= last24h).length,
          0
        ),
      },
      alerts: {
        total: project.devices.reduce((sum, d) => sum + d._count.alerts, 0),
      },
      lastActivity: project.devices
        .map((d) => d.lastSeenAt)
        .filter((d) => d !== null)
        .sort((a, b) => (b as Date).getTime() - (a as Date).getTime())[0] || null,
    }

    sendSuccess(res, stats, 'Project statistics retrieved')
  } catch (error) {
    next(error)
  }
}
