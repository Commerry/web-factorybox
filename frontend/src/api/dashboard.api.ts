import apiClient from './client'
import type { ApiResponse } from '@/types'

export interface DashboardStats {
  devices: {
    total: number
    online: number
    offline: number
    error: number
    uptime: number
  }
  license: {
    plan: string
    deviceLimit: number
    deviceUsed: number
    deviceAvailable: number
    historyDays: number
    expiresAt: string | null
    expired: boolean
    expiringSoon: boolean
    daysUntilExpiry: number | null
  }
  data: {
    points24h: number
  }
  alerts: {
    active: number
  }
  recentDevices: Array<{
    id: string
    name: string
    deviceId: string
    status: string
    type: string
    location: string | null
    lastSeenAt: string | null
    user?: {
      id: string
      name: string
      email: string
    }
  }>
  topUsers?: Array<{
    id: string
    name: string
    email: string
    license: {
      plan: string
      expiresAt: string | null
    }
    _count: {
      devices: number
    }
  }>
  isAdmin: boolean
}

export interface SystemStats {
  users: {
    total: number
    active: number
    inactive: number
  }
  devices: {
    total: number
    online: number
    offline: number
    byType: Array<{
      type: string
      _count: number
    }>
  }
  data: {
    totalPoints: number
  }
  alerts: {
    total: number
  }
  licenses: {
    distribution: Array<{
      plan: string
      _count: number
    }>
    expiring: Array<{
      id: string
      plan: string
      expiresAt: string
      user: {
        id: string
        name: string
        email: string
      }
    }>
  }
}

export const dashboardApi = {
  /**
   * Get dashboard statistics
   * - Admin: sees all devices across all users
   * - User: sees only their own devices
   */
  getStats: () =>
    apiClient.get<ApiResponse<DashboardStats>>('/dashboard/stats'),

  /**
   * Get system-wide statistics (Admin only)
   */
  getSystemStats: () =>
    apiClient.get<ApiResponse<SystemStats>>('/dashboard/system'),
}
