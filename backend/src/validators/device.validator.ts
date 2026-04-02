import { z } from 'zod'

export const createDeviceSchema = z.object({
  name: z.string().min(1, 'Device name is required').max(100),
  type: z.string().optional().default('ESP32'),
  description: z.string().max(500).optional(),
  location: z.string().max(200).optional(),
})

export const updateDeviceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.string().optional(),
  description: z.string().max(500).optional(),
  location: z.string().max(200).optional(),
  isActive: z.boolean().optional(),
})
