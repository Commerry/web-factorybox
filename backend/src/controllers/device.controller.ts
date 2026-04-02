import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { env } from '../config/env'
import { AuthRequest } from '../types'
import { sendSuccess, sendError, sendCreated, parsePagination, paginate } from '../utils/response'
import { generateApiKey, generateDeviceId, generateMqttTopic } from '../utils/crypto'

export async function listDevices(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { page, limit, skip } = parsePagination(req.query as Record<string, string>)

    const [devices, total] = await prisma.$transaction([
      prisma.device.findMany({
        where: { userId, isActive: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sensorData: {
            orderBy: { timestamp: 'desc' },
            take: 5,
          },
        },
      }),
      prisma.device.count({ where: { userId, isActive: true } }),
    ])

    sendSuccess(res, devices, 'Devices retrieved', 200, paginate(total, page, limit))
  } catch (error) {
    next(error)
  }
}

export async function getDevice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const device = await prisma.device.findFirst({
      where: { id, userId },
      include: {
        sensorData: {
          orderBy: { timestamp: 'desc' },
          take: 10,
        },
      },
    })

    if (!device) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    sendSuccess(res, device)
  } catch (error) {
    next(error)
  }
}

export async function createDevice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { name, type, description, location } = req.body

    // Device limit is checked by middleware (checkDeviceLimit)
    // No need to check again here

    const deviceId = generateDeviceId()
    const apiKey = generateApiKey()
    const mqttTopic = generateMqttTopic(env.MQTT_TOPIC_PREFIX, userId, deviceId)

    const device = await prisma.device.create({
      data: {
        userId,
        name,
        deviceId,
        apiKey,
        type: type ?? 'ESP32',
        description,
        location,
        mqttTopic,
      },
    })

    sendCreated(res, device, 'Device created successfully')
  } catch (error) {
    next(error)
  }
}

export async function updateDevice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const exists = await prisma.device.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    const device = await prisma.device.update({
      where: { id },
      data: req.body,
    })

    sendSuccess(res, device, 'Device updated successfully')
  } catch (error) {
    next(error)
  }
}

export async function deleteDevice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const exists = await prisma.device.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    // Soft delete
    await prisma.device.update({
      where: { id },
      data: { isActive: false },
    })

    sendSuccess(res, null, 'Device deleted successfully')
  } catch (error) {
    next(error)
  }
}

export async function regenerateApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const exists = await prisma.device.findFirst({ where: { id, userId } })
    if (!exists) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    const apiKey = generateApiKey()
    const device = await prisma.device.update({
      where: { id },
      data: { apiKey },
    })

    sendSuccess(res, { apiKey: device.apiKey }, 'API key regenerated')
  } catch (error) {
    next(error)
  }
}

export async function getDeviceLatestData(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { id } = req.params

    const device = await prisma.device.findFirst({ where: { id, userId } })
    if (!device) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    // Get latest reading per sensor type
    const rawData = await prisma.sensorData.findMany({
      where: { deviceId: device.id },
      orderBy: { timestamp: 'desc' },
      take: 50,
    })

    // Deduplicate to get latest per sensor type
    const latestMap = new Map<string, typeof rawData[0]>()
    for (const row of rawData) {
      if (!latestMap.has(row.sensorType)) {
        latestMap.set(row.sensorType, row)
      }
    }

    sendSuccess(res, {
      device: {
        id: device.id,
        name: device.name,
        status: device.status,
        lastSeenAt: device.lastSeenAt,
      },
      sensors: Array.from(latestMap.values()),
    })
  } catch (error) {
    next(error)
  }
}
