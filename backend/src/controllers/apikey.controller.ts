import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../types'
import { sendSuccess, sendError, sendCreated } from '../utils/response'
import crypto from 'crypto'
import { ApiKeyPermission, ApiKeyStatus } from '@prisma/client'

// ─── Generate Secure API Key ──────────────────────────────────────

function generateSecureApiKey(): { key: string; keyHash: string } {
  const key = `fbx_${crypto.randomBytes(32).toString('hex')}`
  const keyHash = crypto.createHash('sha256').update(key).digest('hex')
  return { key, keyHash }
}

// ─── List API Keys ────────────────────────────────────────────────

export async function listApiKeys(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { projectId, status } = req.query

    const apiKeys = await prisma.apiKey.findMany({
      where: {
        userId,
        ...(projectId && { projectId: projectId as string }),
        ...(status && { status: status as ApiKeyStatus }),
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        _count: {
          select: {
            requestLogs: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Mask actual keys (only show last 8 characters)
    const maskedKeys = apiKeys.map((key) => ({
      ...key,
      key: `fbx_****...${key.key.slice(-8)}`,
    }))

    sendSuccess(res, maskedKeys, 'API keys retrieved')
  } catch (error) {
    next(error)
  }
}

// ─── Get API Key Details ──────────────────────────────────────────

export async function getApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const apiKey = await prisma.apiKey.findFirst({
      where: { id, userId },
      include: {
        project: true,
        requestLogs: {
          orderBy: { timestamp: 'desc' },
          take: 100,
        },
        _count: {
          select: {
            requestLogs: true,
          },
        },
      },
    })

    if (!apiKey) {
      sendError(res, 'API key not found', 404, 'API_KEY_NOT_FOUND')
      return
    }

    // Mask the key
    const masked = {
      ...apiKey,
      key: `fbx_****...${apiKey.key.slice(-8)}`,
    }

    sendSuccess(res, masked, 'API key retrieved')
  } catch (error) {
    next(error)
  }
}

// ─── Create API Key ───────────────────────────────────────────────

export async function createApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const {
      name,
      projectId,
      permissions = [ApiKeyPermission.READ_DEVICES, ApiKeyPermission.WRITE_DATA],
      rateLimit = 1000,
      ipWhitelist = [],
      allowedOrigins = [],
      expiresAt,
      notes,
    } = req.body

    // Validate project ownership if projectId provided
    if (projectId) {
      const project = await prisma.project.findFirst({
        where: { id: projectId, userId },
      })
      if (!project) {
        sendError(res, 'Project not found', 404, 'PROJECT_NOT_FOUND')
        return
      }
    }

    const { key, keyHash } = generateSecureApiKey()

    const apiKey = await prisma.apiKey.create({
      data: {
        userId,
        projectId,
        name,
        key,
        keyHash,
        permissions,
        rateLimit,
        ipWhitelist,
        allowedOrigins,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        notes,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
      },
    })

    // Return full key ONLY on creation (user must save it)
    sendCreated(res, apiKey, 'API key created successfully. Save this key securely - it will not be shown again!')
  } catch (error) {
    next(error)
  }
}

// ─── Update API Key ───────────────────────────────────────────────

export async function updateApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params
    const {
      name,
      status,
      permissions,
      rateLimit,
      ipWhitelist,
      allowedOrigins,
      expiresAt,
      notes,
    } = req.body

    const exists = await prisma.apiKey.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'API key not found', 404, 'API_KEY_NOT_FOUND')
      return
    }

    const apiKey = await prisma.apiKey.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(status && { status }),
        ...(permissions && { permissions }),
        ...(rateLimit !== undefined && { rateLimit }),
        ...(ipWhitelist && { ipWhitelist }),
        ...(allowedOrigins && { allowedOrigins }),
        ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
        ...(notes !== undefined && { notes }),
      },
      include: {
        project: true,
      },
    })

    const masked = {
      ...apiKey,
      key: `fbx_****...${apiKey.key.slice(-8)}`,
    }

    sendSuccess(res, masked, 'API key updated')
  } catch (error) {
    next(error)
  }
}

// ─── Regenerate API Key ───────────────────────────────────────────

export async function regenerateApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const exists = await prisma.apiKey.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'API key not found', 404, 'API_KEY_NOT_FOUND')
      return
    }

    const { key, keyHash } = generateSecureApiKey()

    const apiKey = await prisma.apiKey.update({
      where: { id },
      data: {
        key,
        keyHash,
        status: ApiKeyStatus.ACTIVE,
        requestCount: 0,
        lastUsedAt: null,
        lastUsedIp: null,
      },
      include: {
        project: true,
      },
    })

    // Return full key ONLY when regenerating
    sendSuccess(res, apiKey, 'API key regenerated. Save this key securely!')
  } catch (error) {
    next(error)
  }
}

// ─── Revoke API Key ───────────────────────────────────────────────

export async function revokeApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const exists = await prisma.apiKey.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'API key not found', 404, 'API_KEY_NOT_FOUND')
      return
    }

    await prisma.apiKey.update({
      where: { id },
      data: { status: ApiKeyStatus.REVOKED },
    })

    sendSuccess(res, null, 'API key revoked')
  } catch (error) {
    next(error)
  }
}

// ─── Delete API Key ───────────────────────────────────────────────

export async function deleteApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const exists = await prisma.apiKey.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'API key not found', 404, 'API_KEY_NOT_FOUND')
      return
    }

    await prisma.apiKey.delete({ where: { id } })

    sendSuccess(res, null, 'API key deleted')
  } catch (error) {
    next(error)
  }
}

// ─── Get API Key Statistics ───────────────────────────────────────

export async function getApiKeyStats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const apiKey = await prisma.apiKey.findFirst({
      where: { id, userId },
      include: {
        requestLogs: {
          orderBy: { timestamp: 'desc' },
          take: 1000, // Last 1000 requests
        },
      },
    })

    if (!apiKey) {
      sendError(res, 'API key not found', 404, 'API_KEY_NOT_FOUND')
      return
    }

    // Calculate statistics
    const now = new Date()
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const logs24h = apiKey.requestLogs.filter((log) => log.timestamp >= last24h)
    const logs7d = apiKey.requestLogs.filter((log) => log.timestamp >= last7d)

    const stats = {
      total: {
        requests: apiKey.requestLogs.length,
        errors: apiKey.requestLogs.filter((log) => log.statusCode >= 400).length,
        avgResponseTime: apiKey.requestLogs.reduce((sum, log) => sum + log.responseTime, 0) / apiKey.requestLogs.length || 0,
      },
      last24h: {
        requests: logs24h.length,
        errors: logs24h.filter((log) => log.statusCode >= 400).length,
        avgResponseTime: logs24h.reduce((sum, log) => sum + log.responseTime, 0) / logs24h.length || 0,
        dataTransferred: logs24h.reduce((sum, log) => sum + (log.requestSize || 0) + (log.responseSize || 0), 0),
      },
      last7d: {
        requests: logs7d.length,
        errors: logs7d.filter((log) => log.statusCode >= 400).length,
        avgResponseTime: logs7d.reduce((sum, log) => sum + log.responseTime, 0) / logs7d.length || 0,
        dataTransferred: logs7d.reduce((sum, log) => sum + (log.requestSize || 0) + (log.responseSize || 0), 0),
      },
      rateLimit: {
        limit: apiKey.rateLimit,
        current: apiKey.requestCount,
        remaining: apiKey.rateLimit - apiKey.requestCount,
        resetsAt: apiKey.rateLimitReset,
      },
      topEndpoints: Object.entries(
        apiKey.requestLogs.reduce((acc, log) => {
          acc[log.endpoint] = (acc[log.endpoint] || 0) + 1
          return acc
        }, {} as Record<string, number>)
      )
        .map(([endpoint, count]) => ({ endpoint, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      topIPs: Object.entries(
        apiKey.requestLogs.reduce((acc, log) => {
          acc[log.ipAddress] = (acc[log.ipAddress] || 0) + 1
          return acc
        }, {} as Record<string, number>)
      )
        .map(([ip, count]) => ({ ip, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
    }

    sendSuccess(res, stats, 'API key statistics retrieved')
  } catch (error) {
    next(error)
  }
}
