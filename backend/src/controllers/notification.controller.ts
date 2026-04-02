import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { sendSuccess, sendError } from '../utils/response'
import { NotificationStatus } from '@prisma/client'
import { AuthRequest } from '../types'

/**
 * Get all notifications for current user
 */
export const getNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { status, limit = '50', offset = '0' } = req.query

    const where: any = { userId }
    if (status) where.status = status as NotificationStatus

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        include: {
          alert: {
            select: {
              id: true,
              name: true,
              sensorType: true,
              device: {
                select: { name: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      }),
      prisma.notification.count({
        where: { userId, status: NotificationStatus.UNREAD }
      })
    ])

    return sendSuccess(res, {
      notifications,
      unreadCount
    })
  } catch (error) {
    console.error('Get notifications error:', error)
    return sendError(res, 'Failed to fetch notifications', 500)
  }
}

/**
 * Get unread count
 */
export const getUnreadCount = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId

    const count = await prisma.notification.count({
      where: { userId, status: NotificationStatus.UNREAD }
    })

    return sendSuccess(res, { count })
  } catch (error) {
    console.error('Get unread count error:', error)
    return sendError(res, 'Failed to fetch unread count', 500)
  }
}

/**
 * Mark notification as read
 */
export const markAsRead = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { id } = req.params

    const notification = await prisma.notification.findFirst({
      where: { id, userId }
    })

    if (!notification) {
      return sendError(res, 'Notification not found', 404)
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date()
      }
    })

    return sendSuccess(res, updated, 'Notification marked as read')
  } catch (error) {
    console.error('Mark as read error:', error)
    return sendError(res, 'Failed to mark notification as read', 500)
  }
}

/**
 * Mark all as read
 */
export const markAllAsRead = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId

    await prisma.notification.updateMany({
      where: {
        userId,
        status: NotificationStatus.UNREAD
      },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date()
      }
    })

    return sendSuccess(res, null, 'All notifications marked as read')
  } catch (error) {
    console.error('Mark all as read error:', error)
    return sendError(res, 'Failed to mark all as read', 500)
  }
}

/**
 * Delete notification
 */
export const deleteNotification = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const { id } = req.params

    const notification = await prisma.notification.findFirst({
      where: { id, userId }
    })

    if (!notification) {
      return sendError(res, 'Notification not found', 404)
    }

    await prisma.notification.delete({ where: { id } })

    return sendSuccess(res, null, 'Notification deleted successfully')
  } catch (error) {
    console.error('Delete notification error:', error)
    return sendError(res, 'Failed to delete notification', 500)
  }
}

/**
 * Clear all read notifications
 */
export const clearRead = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId

    await prisma.notification.deleteMany({
      where: {
        userId,
        status: { in: [NotificationStatus.READ, NotificationStatus.ARCHIVED] }
      }
    })

    return sendSuccess(res, null, 'Read notifications cleared')
  } catch (error) {
    console.error('Clear read error:', error)
    return sendError(res, 'Failed to clear notifications', 500)
  }
}
