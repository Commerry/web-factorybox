import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../types'
import { sendSuccess, sendError, parsePagination, paginate } from '../utils/response'
import { hashPassword } from '../utils/crypto'
import { Role } from '@prisma/client'

export async function getAdminStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      totalUsers,
      verifiedUsers,
      totalDevices,
      onlineDevices,
      totalDataPoints,
    ] = await prisma.$transaction([
      prisma.user.count({ where: { role: Role.USER } }),
      prisma.user.count({ where: { role: Role.USER, isVerified: true } }),
      prisma.device.count({ where: { isActive: true } }),
      prisma.device.count({ where: { status: 'ONLINE', isActive: true } }),
      prisma.sensorData.count(),
    ])

    const recentUsers = await prisma.user.findMany({
      where: { role: Role.USER },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true, name: true, email: true, isVerified: true,
        createdAt: true,
        _count: { select: { devices: { where: { isActive: true } } } },
      },
    })

    sendSuccess(res, {
      users: { total: totalUsers, verified: verifiedUsers },
      devices: { total: totalDevices, online: onlineDevices, offline: totalDevices - onlineDevices },
      data: { totalDataPoints },
      recentUsers,
    })
  } catch (error) {
    next(error)
  }
}

export async function listUsers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, string>)
    const { search } = req.query as { search?: string }

    const where = search
      ? {
          role: Role.USER as Role,
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : { role: Role.USER as Role }

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, name: true, email: true, role: true,
          isVerified: true, isActive: true, createdAt: true, lastLoginAt: true,
          license: true,
          _count: { select: { devices: { where: { isActive: true } } } },
        },
      }),
      prisma.user.count({ where }),
    ])

    sendSuccess(res, users, 'Users retrieved', 200, paginate(total, page, limit))
  } catch (error) {
    next(error)
  }
}

export async function getUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, email: true, role: true,
        isVerified: true, isActive: true, avatar: true,
        createdAt: true, lastLoginAt: true,
        license: true,
        devices: {
          where: { isActive: true },
          select: {
            id: true, name: true, deviceId: true, type: true,
            status: true, lastSeenAt: true, location: true,
          },
        },
        _count: { select: { devices: { where: { isActive: true } } } },
      },
    })

    if (!user) {
      sendError(res, 'User not found', 404)
      return
    }

    sendSuccess(res, user)
  } catch (error) {
    next(error)
  }
}

export async function updateUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params
    const { name, email, role, isVerified, isActive, password } = req.body

    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name
    if (email !== undefined) updateData.email = email
    if (role !== undefined) updateData.role = role
    if (isVerified !== undefined) updateData.isVerified = isVerified
    if (isActive !== undefined) updateData.isActive = isActive
    if (password) updateData.password = await hashPassword(password)

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true, name: true, email: true, role: true,
        isVerified: true, isActive: true, createdAt: true,
      },
    })

    sendSuccess(res, user, 'User updated')
  } catch (error) {
    next(error)
  }
}

export async function deleteUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params
    const self = (req as AuthRequest).user!

    if (self.userId === id) {
      sendError(res, 'Cannot delete your own account', 400)
      return
    }

    await prisma.user.delete({ where: { id } })
    sendSuccess(res, null, 'User deleted')
  } catch (error) {
    next(error)
  }
}

export async function toggleUserActive(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      sendError(res, 'User not found', 404)
      return
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: { id: true, isActive: true },
    })
    sendSuccess(res, updated, `User ${updated.isActive ? 'activated' : 'deactivated'}`)
  } catch (error) {
    next(error)
  }
}

export async function listAllDevices(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, string>)
    const { search, status } = req.query as { search?: string; status?: string }

    const where: Record<string, unknown> = { isActive: true }
    if (status) where.status = status
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { deviceId: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [devices, total] = await prisma.$transaction([
      prisma.device.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { sensorData: true } },
        },
      }),
      prisma.device.count({ where }),
    ])

    sendSuccess(res, devices, 'Devices retrieved', 200, paginate(total, page, limit))
  } catch (error) {
    next(error)
  }
}
