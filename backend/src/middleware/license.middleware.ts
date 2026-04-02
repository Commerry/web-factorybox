import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../types'
import { sendError } from '../utils/response'
import { Role } from '@prisma/client'

/**
 * Check if user's license is valid and active
 * Admins bypass this check
 */
export async function checkLicense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId, role } = (req as AuthRequest).user!

    // Admins bypass license checks
    if (role === Role.ADMIN) {
      next()
      return
    }

    const license = await prisma.license.findUnique({ where: { userId } })

    if (!license) {
      sendError(
        res,
        'No license found. Please contact administrator.',
        403,
        'LICENSE_NOT_FOUND'
      )
      return
    }

    // Check if license is active
    if (!license.isActive) {
      sendError(
        res,
        'Your license has been deactivated. Please contact support.',
        403,
        'LICENSE_INACTIVE'
      )
      return
    }

    // Check if license expired
    if (license.expiresAt && license.expiresAt < new Date()) {
      sendError(
        res,
        'Your license has expired. Please renew to continue using the service.',
        403,
        'LICENSE_EXPIRED'
      )
      return
    }

    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Check if user has available device slots in their license
 * Used before creating new devices
 */
export async function checkDeviceLimit(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId, role } = (req as AuthRequest).user!

    // Admins have unlimited devices
    if (role === Role.ADMIN) {
      next()
      return
    }

    const license = await prisma.license.findUnique({ where: { userId } })
    const deviceCount = await prisma.device.count({
      where: { userId, isActive: true },
    })

    if (!license) {
      sendError(
        res,
        'No license found',
        403,
        'LICENSE_NOT_FOUND'
      )
      return
    }

    if (deviceCount >= license.deviceLimit) {
      sendError(
        res,
        `Device limit reached (${license.deviceLimit}). Upgrade your plan to add more devices.`,
        403,
        'DEVICE_LIMIT_EXCEEDED'
      )
      return
    }

    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Check if user can access data within their license history limit
 * Enforces history retention policy
 */
export async function checkHistoryAccess(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId, role } = (req as AuthRequest).user!

    // Admins have unlimited history access
    if (role === Role.ADMIN) {
      next()
      return
    }

    const license = await prisma.license.findUnique({ where: { userId } })

    if (!license) {
      sendError(
        res,
        'No license found',
        403,
        'LICENSE_NOT_FOUND'
      )
      return
    }

    // Calculate earliest accessible date
    const historyLimit = new Date()
    historyLimit.setDate(historyLimit.getDate() - license.historyDays)

    // Attach license info to request for controller to use
    ;(req as any).licenseLimit = {
      historyDays: license.historyDays,
      oldestDate: historyLimit,
    }

    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Get license expiration warning for user
 * Returns null if no warning needed
 */
export async function getLicenseWarning(userId: string): Promise<{
  type: 'expired' | 'expiring' | null
  message: string | null
  daysRemaining: number | null
}> {
  try {
    const license = await prisma.license.findUnique({
      where: { userId },
      select: { expiresAt: true, isActive: true },
    })

    if (!license || !license.expiresAt) {
      return { type: null, message: null, daysRemaining: null }
    }

    const now = new Date()
    const daysRemaining = Math.ceil(
      (license.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )

    // License expired
    if (license.expiresAt < now) {
      return {
        type: 'expired',
        message: 'Your license has expired. Please renew to continue using all features.',
        daysRemaining: daysRemaining,
      }
    }

    // License expiring within 30 days
    if (daysRemaining <= 30) {
      return {
        type: 'expiring',
        message: `Your license will expire in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}. Please renew to avoid service interruption.`,
        daysRemaining,
      }
    }

    return { type: null, message: null, daysRemaining }
  } catch (error) {
    console.error('Error getting license warning:', error)
    return { type: null, message: null, daysRemaining: null }
  }
}
