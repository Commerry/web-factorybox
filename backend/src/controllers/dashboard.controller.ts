import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../types'
import { sendSuccess } from '../utils/response'
import { Role } from '@prisma/client'

/**
 * Get dashboard statistics for the authenticated user
 * Admin sees all devices across all users
 * Regular users see only their own devices
 */
export async function getDashboardStats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId, role } = (req as AuthRequest).user!
    const isAdmin = role === Role.ADMIN

    // Build device filter based on role
    const deviceFilter = isAdmin ? {} : { userId, isActive: true }

    // Get device counts by status
    const [totalDevices, onlineDevices, offlineDevices, errorDevices] =
      await prisma.$transaction([
        prisma.device.count({ where: { ...deviceFilter, isActive: true } }),
        prisma.device.count({
          where: { ...deviceFilter, status: 'ONLINE', isActive: true },
        }),
        prisma.device.count({
          where: { ...deviceFilter, status: 'OFFLINE', isActive: true },
        }),
        prisma.device.count({
          where: { ...deviceFilter, status: 'ERROR', isActive: true },
        }),
      ])

    // Get recent devices
    const recentDevices = await prisma.device.findMany({
      where: deviceFilter,
      orderBy: { lastSeenAt: 'desc' },
      take: 5,
      select: {
        id: true,
        name: true,
        deviceId: true,
        status: true,
        type: true,
        location: true,
        lastSeenAt: true,
        user: isAdmin
          ? { select: { id: true, name: true, email: true } }
          : false,
      },
    })

    // Get user's license info (or system-wide for admin)
    const license = await prisma.license.findUnique({
      where: { userId },
      select: {
        plan: true,
        deviceLimit: true,
        historyDays: true,
        expiresAt: true,
        isActive: true,
      },
    })

    // Calculate license status
    const now = new Date()
    const licenseExpired = license?.expiresAt ? license.expiresAt < now : false
    const licenseExpiringSoon = license?.expiresAt
      ? license.expiresAt < new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) &&
        !licenseExpired
      : false

    // Get data statistics (last 24h)
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const dataPointsFilter = isAdmin
      ? { timestamp: { gte: last24h } }
      : {
          timestamp: { gte: last24h },
          device: { userId, isActive: true },
        }

    const dataPoints24h = await prisma.sensorData.count({
      where: dataPointsFilter,
    })

    // Get active alerts count
    const activeAlerts = isAdmin
      ? await prisma.alert.count({ where: { status: 'ACTIVE' } })
      : await prisma.alert.count({ where: { userId, status: 'ACTIVE' } })

    // For admin, get top users by device count
    let topUsers: any[] = []
    if (isAdmin) {
      topUsers = await prisma.user.findMany({
        where: { role: Role.USER },
        orderBy: { devices: { _count: 'desc' } },
        take: 5,
        select: {
          id: true,
          name: true,
          email: true,
          license: { select: { plan: true, expiresAt: true } },
          _count: { select: { devices: { where: { isActive: true } } } },
        },
      })
    }

    sendSuccess(res, {
      devices: {
        total: totalDevices,
        online: onlineDevices,
        offline: offlineDevices,
        error: errorDevices,
        uptime: totalDevices > 0 ? (onlineDevices / totalDevices) * 100 : 0,
      },
      license: {
        plan: license?.plan ?? 'FREE',
        deviceLimit: license?.deviceLimit ?? 1,
        deviceUsed: totalDevices,
        deviceAvailable: Math.max(0, (license?.deviceLimit ?? 1) - totalDevices),
        historyDays: license?.historyDays ?? 7,
        expiresAt: license?.expiresAt,
        expired: licenseExpired,
        expiringSoon: licenseExpiringSoon,
        daysUntilExpiry: license?.expiresAt
          ? Math.ceil((license.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
          : null,
      },
      data: {
        points24h: dataPoints24h,
      },
      alerts: {
        active: activeAlerts,
      },
      recentDevices,
      ...(isAdmin && { topUsers }), // Only include for admin
      isAdmin,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * Get system-wide statistics (Admin only)
 * Includes totals across all users, revenue data, etc.
 */
export async function getSystemStats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      totalUsers,
      activeUsers,
      totalDevices,
      onlineDevices,
      totalDataPoints,
      totalAlerts,
    ] = await prisma.$transaction([
      prisma.user.count({ where: { role: Role.USER } }),
      prisma.user.count({ where: { role: Role.USER, isActive: true } }),
      prisma.device.count({ where: { isActive: true } }),
      prisma.device.count({ where: { status: 'ONLINE', isActive: true } }),
      prisma.sensorData.count(),
      prisma.alert.count(),
    ])

    // License distribution
    const licenseCounts = await prisma.license.groupBy({
      by: ['plan'],
      _count: true,
    })

    // Devices by type
    const devicesByType = await prisma.device.groupBy({
      by: ['type'],
      where: { isActive: true },
      _count: true,
    })

    // Expiring licenses (next 30 days)
    const expiringLicenses = await prisma.license.findMany({
      where: {
        expiresAt: {
          gte: new Date(),
          lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    })

    sendSuccess(res, {
      users: {
        total: totalUsers,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
      },
      devices: {
        total: totalDevices,
        online: onlineDevices,
        offline: totalDevices - onlineDevices,
        byType: devicesByType,
      },
      data: {
        totalPoints: totalDataPoints,
      },
      alerts: {
        total: totalAlerts,
      },
      licenses: {
        distribution: licenseCounts,
        expiring: expiringLicenses,
      },
    })
  } catch (error) {
    next(error)
  }
}
