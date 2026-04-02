import { Request } from 'express'
import { Role } from '@prisma/client'

// ─────────────────────────────────────────────
// Auth types
// ─────────────────────────────────────────────
export interface JwtPayload {
  userId: string
  email: string
  role: Role
  type: 'access' | 'refresh'
}

export interface AuthRequest extends Request {
  user?: {
    userId: string
    email: string
    role: Role
  }
}

// ─────────────────────────────────────────────
// API Response
// ─────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
  error?: string
  code?: string
  meta?: PaginationMeta
}

export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface PaginationQuery {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// ─────────────────────────────────────────────
// MQTT types
// ─────────────────────────────────────────────
export interface MqttSensorPayload {
  device_id?: string
  api_key?: string
  sensors: SensorReading[]
  timestamp?: number
  firmware?: string
  ip?: string
}

export interface SensorReading {
  type: string
  value: number
  unit?: string
}

// ─────────────────────────────────────────────
// WebSocket events
// ─────────────────────────────────────────────
export interface WsDeviceDataEvent {
  deviceId: string
  userId: string
  sensors: SensorReading[]
  timestamp: string
}

export interface WsDeviceStatusEvent {
  deviceId: string
  userId: string
  status: 'ONLINE' | 'OFFLINE' | 'ERROR'
  timestamp: string
}
