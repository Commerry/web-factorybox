import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../types'
import { sendSuccess, sendError } from '../utils/response'
import { LicensePlan } from '@prisma/client'

export const PLANS: Record<LicensePlan, { name: string; deviceLimit: number; historyDays: number; description: string }> = {
  FREE: {
    name: 'Free',
    deviceLimit: 1,
    historyDays: 7,
    description: '1 device, 7 days history',
  },
  STANDARD: {
    name: 'Standard',
    deviceLimit: 5,
    historyDays: 30,
    description: '5 devices, 30 days history',
  },
  PROFESSIONAL: {
    name: 'Professional',
    deviceLimit: 20,
    historyDays: 90,
    description: '20 devices, 90 days history',
  },
  ENTERPRISE: {
    name: 'Enterprise',
    deviceLimit: 9999,
    historyDays: 365,
    description: 'Unlimited devices, 1 year history',
  },
}

export async function getMyLicense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!

    const license = await prisma.license.findUnique({
      where: { userId },
      include: { user: { select: { id: true, name: true, email: true } } },
    })

    if (!license) {
      sendError(res, 'License not found', 404)
      return
    }

    const deviceCount = await prisma.device.count({ where: { userId, isActive: true } })

    sendSuccess(res, {
      ...license,
      deviceCount,
      planInfo: PLANS[license.plan],
    })
  } catch (error) {
    next(error)
  }
}

export async function getPlans(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    sendSuccess(res, PLANS)
  } catch (error) {
    next(error)
  }
}

export async function updateUserLicense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = req.params
    const { plan, deviceLimit, historyDays, isActive, expiresAt, notes } = req.body

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      sendError(res, 'User not found', 404)
      return
    }

    const updateData: Record<string, unknown> = {}
    if (plan && Object.keys(PLANS).includes(plan)) {
      updateData.plan = plan
      // Auto-fill defaults when plan changes, unless overridden
      if (deviceLimit === undefined) updateData.deviceLimit = PLANS[plan as LicensePlan].deviceLimit
      if (historyDays === undefined) updateData.historyDays = PLANS[plan as LicensePlan].historyDays
    }
    if (deviceLimit !== undefined) updateData.deviceLimit = deviceLimit
    if (historyDays !== undefined) updateData.historyDays = historyDays
    if (isActive !== undefined) updateData.isActive = isActive
    if (expiresAt !== undefined) updateData.expiresAt = expiresAt ? new Date(expiresAt) : null
    if (notes !== undefined) updateData.notes = notes

    const license = await prisma.license.upsert({
      where: { userId },
      create: {
        userId,
        plan: (plan as LicensePlan) ?? 'FREE',
        deviceLimit: deviceLimit ?? 1,
        historyDays: historyDays ?? 7,
        notes,
      },
      update: updateData,
    })

    sendSuccess(res, license, 'License updated')
  } catch (error) {
    next(error)
  }
}
