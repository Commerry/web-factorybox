// ─── User & Auth ─────────────────────────────────────────────
export type Role = 'USER' | 'ADMIN'
export type LicensePlan = 'FREE' | 'STANDARD' | 'PROFESSIONAL' | 'ENTERPRISE'
export type DeviceStatus = 'ONLINE' | 'OFFLINE' | 'ERROR'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  isVerified: boolean
  avatar?: string | null
  createdAt: string
  lastLoginAt?: string | null
  license?: License | null
  _count?: { devices: number }
}

export interface License {
  id: string
  userId: string
  plan: LicensePlan
  deviceLimit: number
  historyDays: number
  isActive: boolean
  expiresAt?: string | null
  notes?: string | null
  createdAt: string
  deviceCount?: number
  planInfo?: {
    name: string
    deviceLimit: number
    historyDays: number
    description: string
  }
}

export interface AuthState {
  user: User | null
  accessToken: string | null
  isLoading: boolean
}

// ─── Device ───────────────────────────────────────────────────
export interface Device {
  id: string
  userId: string
  name: string
  deviceId: string
  apiKey: string
  type: string
  description?: string | null
  location?: string | null
  mqttTopic: string
  status: DeviceStatus
  isActive: boolean
  lastSeenAt?: string | null
  firmware?: string | null
  ipAddress?: string | null
  createdAt: string
  updatedAt: string
  sensorData?: SensorData[]
  user?: { id: string; name: string; email: string }
  _count?: { sensorData: number }
}

// ─── Sensor Data ──────────────────────────────────────────────
export interface SensorData {
  id: string
  deviceId: string
  sensorType: string
  value: number
  unit?: string | null
  timestamp: string
}

export interface SensorReading {
  type: string
  value: number
  unit?: string
}

export interface DeviceLatestData {
  device: {
    id: string
    name: string
    status: DeviceStatus
    lastSeenAt?: string | null
  }
  sensors: SensorData[]
}

export interface DeviceHistoryData {
  deviceId: string
  deviceName: string
  historyDays: number
  from: string
  to: string
  count: number
  data: SensorData[]
}

// ─── WebSocket Events ─────────────────────────────────────────
export interface WsDeviceDataEvent {
  deviceId: string
  userId?: string
  sensors: SensorReading[]
  timestamp: string
}

export interface WsDeviceStatusEvent {
  deviceId: string
  userId?: string
  status: DeviceStatus
  timestamp: string
}

// ─── API Response ─────────────────────────────────────────────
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

// ─── Admin Stats ──────────────────────────────────────────────
export interface AdminStats {
  users: { total: number; verified: number }
  devices: { total: number; online: number; offline: number }
  data: { totalDataPoints: number }
  recentUsers: User[]
}

// ─── Notification ─────────────────────────────────────────────
export interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
}

// ─── Theme ────────────────────────────────────────────────────
export type ThemeMode = 'light' | 'dark' | 'system'
export type AccentColor = 'sky' | 'blue' | 'violet' | 'emerald' | 'rose'
