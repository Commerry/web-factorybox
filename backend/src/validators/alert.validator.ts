import { z } from 'zod'
import { AlertCondition, AlertSeverity, AlertStatus } from '@prisma/client'

export const createAlertSchema = z.object({
  body: z.object({
    deviceId: z.string().min(1, 'Device ID is required'),
    name: z.string().min(1, 'Alert name is required').max(100),
    description: z.string().max(500).optional(),
    sensorType: z.string().min(1, 'Sensor type is required'),
    condition: z.nativeEnum(AlertCondition),
    value: z.number().or(z.string().transform(parseFloat)),
    value2: z.number().or(z.string().transform(parseFloat)).optional(),
    severity: z.nativeEnum(AlertSeverity).default(AlertSeverity.WARNING),
    cooldown: z.number().int().min(0).max(86400).optional().default(300)
  })
})

export const updateAlertSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    sensorType: z.string().min(1).optional(),
    condition: z.nativeEnum(AlertCondition).optional(),
    value: z.number().or(z.string().transform(parseFloat)).optional(),
    value2: z.number().or(z.string().transform(parseFloat)).optional().nullable(),
    severity: z.nativeEnum(AlertSeverity).optional(),
    status: z.nativeEnum(AlertStatus).optional(),
    isActive: z.boolean().optional(),
    cooldown: z.number().int().min(0).max(86400).optional()
  })
})

export const getAlertsSchema = z.object({
  query: z.object({
    deviceId: z.string().optional(),
    status: z.nativeEnum(AlertStatus).optional(),
    isActive: z.enum(['true', 'false']).optional()
  })
})
