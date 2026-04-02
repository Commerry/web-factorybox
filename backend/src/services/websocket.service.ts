import { Server as HttpServer } from 'http'
import { Server as SocketServer, Socket } from 'socket.io'
import { env } from '../config/env'
import { verifyAccessToken } from '../utils/jwt'
import { prisma } from '../config/database'

interface AuthenticatedSocket extends Socket {
  userId?: string
  userRole?: string
}

export class WebSocketService {
  private io: SocketServer | null = null

  init(httpServer: HttpServer): void {
    this.io = new SocketServer(httpServer, {
      cors: {
        origin: env.FRONTEND_URL,
        credentials: true,
      },
    })

    // Authentication middleware
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1]
      if (!token) {
        return next(new Error('Authentication required'))
      }

      try {
        const payload = verifyAccessToken(token)
        socket.userId = payload.userId
        socket.userRole = payload.role
        next()
      } catch {
        next(new Error('Invalid token'))
      }
    })

    this.io.on('connection', (socket: AuthenticatedSocket) => {
      const userId = socket.userId!
      console.log(`[WS] User connected: ${userId}`)

      // Join personal room
      socket.join(`user:${userId}`)

      // Admin joins global room
      if (socket.userRole === 'ADMIN') {
        socket.join('admin')
      }

      // Subscribe to specific device
      socket.on('subscribe:device', (deviceId: string) => {
        // Verify ownership
        prisma.device.findFirst({ where: { id: deviceId, userId } }).then((device) => {
          if (device) {
            socket.join(`device:${deviceId}`)
          }
        })
      })

      socket.on('unsubscribe:device', (deviceId: string) => {
        socket.leave(`device:${deviceId}`)
      })

      socket.on('disconnect', () => {
        console.log(`[WS] User disconnected: ${userId}`)
      })
    })

    console.log('[WS] Socket.io initialized')
  }

  emitDeviceData(
    deviceId: string,
    userId: string,
    sensors: { type: string; value: number; unit?: string }[],
    timestamp: string
  ): void {
    if (!this.io) return
    const payload = { deviceId, sensors, timestamp }

    // Emit to user's room and device subscribers
    this.io.to(`user:${userId}`).emit('device:data', payload)
    this.io.to(`device:${deviceId}`).emit('device:data', payload)
    this.io.to('admin').emit('device:data', { ...payload, userId })
  }

  emitDeviceStatus(
    deviceId: string,
    userId: string,
    status: 'ONLINE' | 'OFFLINE' | 'ERROR'
  ): void {
    if (!this.io) return
    const payload = { deviceId, status, timestamp: new Date().toISOString() }

    this.io.to(`user:${userId}`).emit('device:status', payload)
    this.io.to(`device:${deviceId}`).emit('device:status', payload)
    this.io.to('admin').emit('device:status', { ...payload, userId })
  }

  emitNotification(notification: any): void {
    if (!this.io) return
    
    // Send to specific user
    this.io.to(`user:${notification.userId}`).emit('notification', notification)
    
    // Also send to admin room
    this.io.to('admin').emit('notification', notification)
    
    console.log(`[WS] Notification sent to user:${notification.userId}`)
  }

  emitToUser(userId: string, event: string, data: unknown): void {
    this.io?.to(`user:${userId}`).emit(event, data)
  }

  emitToAdmin(event: string, data: unknown): void {
    this.io?.to('admin').emit(event, data)
  }
}

export const wsService = new WebSocketService()
