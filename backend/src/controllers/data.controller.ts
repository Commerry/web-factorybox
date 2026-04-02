import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../types'
import { sendSuccess, sendError } from '../utils/response'

export async function getDeviceHistory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { deviceId } = req.params
    const {
      sensorType,
      from,
      to,
      limit = '200',
    } = req.query as Record<string, string>

    const device = await prisma.device.findFirst({ where: { id: deviceId, userId } })
    if (!device) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    // Enforce history limit from license
    const license = await prisma.license.findUnique({ where: { userId } })
    const historyDays = license?.historyDays ?? 7
    const limitDate = new Date()
    limitDate.setDate(limitDate.getDate() - historyDays)

    const fromDate = from ? new Date(from) : limitDate
    const toDate = to ? new Date(to) : new Date()

    // Clamp fromDate to license limit
    const effectiveFrom = fromDate < limitDate ? limitDate : fromDate

    const where: Record<string, unknown> = {
      deviceId: device.id,
      timestamp: { gte: effectiveFrom, lte: toDate },
    }
    if (sensorType) where.sensorType = sensorType

    const data = await prisma.sensorData.findMany({
      where,
      orderBy: { timestamp: 'asc' },
      take: Math.min(parseInt(limit, 10), 1000),
    })

    sendSuccess(res, {
      deviceId: device.id,
      deviceName: device.name,
      historyDays,
      from: effectiveFrom,
      to: toDate,
      count: data.length,
      data,
    })
  } catch (error) {
    next(error)
  }
}

export async function getDeviceSummary(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { deviceId } = req.params

    const device = await prisma.device.findFirst({ where: { id: deviceId, userId } })
    if (!device) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    const since = new Date()
    since.setHours(since.getHours() - 24)

    const rawData = await prisma.sensorData.findMany({
      where: { deviceId: device.id, timestamp: { gte: since } },
      orderBy: { timestamp: 'desc' },
    })

    // Aggregate per sensor type
    const summary: Record<string, { min: number; max: number; avg: number; count: number; unit?: string | null; latest: number; latestAt: Date }> = {}

    for (const row of rawData) {
      if (!summary[row.sensorType]) {
        summary[row.sensorType] = {
          min: row.value,
          max: row.value,
          avg: row.value,
          count: 1,
          unit: row.unit,
          latest: row.value,
          latestAt: row.timestamp,
        }
      } else {
        const s = summary[row.sensorType]
        s.min = Math.min(s.min, row.value)
        s.max = Math.max(s.max, row.value)
        s.avg = (s.avg * s.count + row.value) / (s.count + 1)
        s.count++
      }
    }

    sendSuccess(res, { deviceId, summary, period: '24h' })
  } catch (error) {
    next(error)
  }
}

export async function exportDeviceData(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { deviceId } = req.params
    const { from, to, sensorType, format = 'json' } = req.query as Record<string, string>

    const device = await prisma.device.findFirst({ where: { id: deviceId, userId } })
    if (!device) {
      sendError(res, 'Device not found', 404, 'DEVICE_NOT_FOUND')
      return
    }

    const license = await prisma.license.findUnique({ where: { userId } })
    const historyDays = license?.historyDays ?? 7
    const limitDate = new Date()
    limitDate.setDate(limitDate.getDate() - historyDays)

    const where: Record<string, unknown> = {
      deviceId: device.id,
      timestamp: {
        gte: from ? new Date(from) : limitDate,
        lte: to ? new Date(to) : new Date(),
      },
    }
    if (sensorType) where.sensorType = sensorType

    const data = await prisma.sensorData.findMany({
      where,
      orderBy: { timestamp: 'asc' },
    })

    if (format === 'csv') {
      const header = 'id,device_id,sensor_type,value,unit,timestamp\n'
      const rows = data
        .map((d) => `${d.id},${d.deviceId},${d.sensorType},${d.value},${d.unit ?? ''},${d.timestamp.toISOString()}`)
        .join('\n')
      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', `attachment; filename="${device.name}-export.csv"`)
      res.send(header + rows)
      return
    }

    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', `attachment; filename="${device.name}-export.json"`)
    res.json({ device: device.name, exported: new Date(), count: data.length, data })
  } catch (error) {
    next(error)
  }
}
