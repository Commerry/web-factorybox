import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { sendSuccess, sendError, sendCreated } from '../utils/response'
import { AlertCondition, AlertSeverity, AlertStatus } from '@prisma/client'
import { AuthRequest } from '../types'

/**
 * Get all alerts for current user
 */
export const getAlerts = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { deviceId, status, isActive } = req.query

    const where: any = { userId }
    if (deviceId) where.deviceId = deviceId as string
    if (status) where.status = status as AlertStatus
    if (isActive !== undefined) where.isActive = isActive === 'true'

    const alerts = await prisma.alert.findMany({
      where,
      include: {
        device: {
          select: { id: true, name: true, deviceId: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return sendSuccess(res, alerts)
  } catch (error) {
    console.error('Get alerts error:', error)
    return sendError(res, 'Failed to fetch alerts', 500)
  }
}

/**
 * Get single alert by ID
 */
export const getAlert = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { id } = req.params

    const alert = await prisma.alert.findFirst({
      where: { id, userId },
      include: {
        device: {
          select: { id: true, name: true, deviceId: true }
        },
        notifications: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        }
      }
    })

    if (!alert) {
      return sendError(res, 'Alert not found', 404)
    }

    return sendSuccess(res, alert)
  } catch (error) {
    console.error('Get alert error:', error)
    return sendError(res, 'Failed to fetch alert', 500)
  }
}

/**
 * Create new alert
 */
export const createAlert = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const {
      deviceId,
      name,
      description,
      sensorType,
      condition,
      value,
      value2,
      severity,
      cooldown
    } = req.body

    // Verify device belongs to user
    const device = await prisma.device.findFirst({
      where: { id: deviceId, userId }
    })

    if (!device) {
      return sendError(res, 'Device not found', 404)
    }

    // Validate BETWEEN condition has value2
    if (condition === AlertCondition.BETWEEN && !value2) {
      return sendError(res, 'value2 is required for BETWEEN condition', 400)
    }

    const alert = await prisma.alert.create({
      data: {
        userId,
        deviceId,
        name,
        description,
        sensorType,
        condition,
        value: parseFloat(value),
        value2: value2 ? parseFloat(value2) : null,
        severity: severity || AlertSeverity.WARNING,
        cooldown: cooldown ? parseInt(cooldown) : 300,
        status: AlertStatus.ACTIVE
      },
      include: {
        device: {
          select: { id: true, name: true, deviceId: true }
        }
      }
    })

    return sendCreated(res, alert, 'Alert created successfully')
  } catch (error) {
    console.error('Create alert error:', error)
    return sendError(res, 'Failed to create alert', 500)
  }
}

/**
 * Update alert
 */
export const updateAlert = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { id } = req.params
    const {
      name,
      description,
      sensorType,
      condition,
      value,
      value2,
      severity,
      status,
      isActive,
      cooldown
    } = req.body

    // Verify alert belongs to user
    const existing = await prisma.alert.findFirst({
      where: { id, userId }
    })

    if (!existing) {
      return sendError(res, 'Alert not found', 404)
    }

    const data: any = {}
    if (name !== undefined) data.name = name
    if (description !== undefined) data.description = description
    if (sensorType !== undefined) data.sensorType = sensorType
    if (condition !== undefined) data.condition = condition
    if (value !== undefined) data.value = parseFloat(value)
    if (value2 !== undefined) data.value2 = value2 ? parseFloat(value2) : null
    if (severity !== undefined) data.severity = severity
    if (status !== undefined) data.status = status
    if (isActive !== undefined) data.isActive = isActive
    if (cooldown !== undefined) data.cooldown = parseInt(cooldown)

    const alert = await prisma.alert.update({
      where: { id },
      data,
      include: {
        device: {
          select: { id: true, name: true, deviceId: true }
        }
      }
    })

    return sendSuccess(res, alert, 'Alert updated successfully')
  } catch (error) {
    console.error('Update alert error:', error)
    return sendError(res, 'Failed to update alert', 500)
  }
}

/**
 * Delete alert
 */
export const deleteAlert = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { id } = req.params

    const alert = await prisma.alert.findFirst({
      where: { id, userId }
    })

    if (!alert) {
      return sendError(res, 'Alert not found', 404)
    }

    await prisma.alert.delete({ where: { id } })

    return sendSuccess(res, null, 'Alert deleted successfully')
  } catch (error) {
    console.error('Delete alert error:', error)
    return sendError(res, 'Failed to delete alert', 500)
  }
}

/**
 * Toggle alert active status
 */
export const toggleAlert = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { id } = req.params

    const alert = await prisma.alert.findFirst({
      where: { id, userId }
    })

    if (!alert) {
      return sendError(res, 'Alert not found', 404)
    }

    const updated = await prisma.alert.update({
      where: { id },
      data: {
        isActive: !alert.isActive,
        status: !alert.isActive ? AlertStatus.ACTIVE : AlertStatus.PAUSED
      },
      include: {
        device: {
          select: { id: true, name: true, deviceId: true }
        }
      }
    })

    return sendSuccess(res, updated, 'Alert toggled successfully')
  } catch (error) {
    console.error('Toggle alert error:', error)
    return sendError(res, 'Failed to toggle alert', 500)
  }
}

/**
 * Get alert statistics
 */
export const getAlertStats = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId

    const [total, active, paused, triggered, recentTriggers] = await Promise.all([
      prisma.alert.count({ where: { userId } }),
      prisma.alert.count({ where: { userId, status: AlertStatus.ACTIVE } }),
      prisma.alert.count({ where: { userId, status: AlertStatus.PAUSED } }),
      prisma.alert.count({ where: { userId, status: AlertStatus.TRIGGERED } }),
      prisma.alert.findMany({
        where: {
          userId,
          lastTriggeredAt: { not: null }
        },
        select: {
          id: true,
          name: true,
          severity: true,
          lastTriggeredAt: true,
          triggerCount: true,
          device: {
            select: { name: true }
          }
        },
        orderBy: { lastTriggeredAt: 'desc' },
        take: 5
      })
    ])

    return sendSuccess(res, {
      total,
      active,
      paused,
      triggered,
      recentTriggers
    })
  } catch (error) {
    console.error('Get alert stats error:', error)
    return sendError(res, 'Failed to fetch alert statistics', 500)
  }
}
