import apiClient from './client'
import type { ApiResponse, DeviceHistoryData } from '@/types'

export interface HistoryParams {
  sensorType?: string
  from?: string
  to?: string
  limit?: number
}

export const dataApi = {
  getHistory: (deviceId: string, params?: HistoryParams) =>
    apiClient.get<ApiResponse<DeviceHistoryData>>(`/data/${deviceId}/history`, { params }),

  getSummary: (deviceId: string) =>
    apiClient.get<ApiResponse<{ deviceId: string; summary: Record<string, unknown>; period: string }>>(
      `/data/${deviceId}/summary`
    ),

  exportData: (deviceId: string, params: { from?: string; to?: string; format?: 'json' | 'csv'; sensorType?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return `/api/data/${deviceId}/export?${query}`
  },

  exportUrl: (deviceId: string, params: { from?: string; to?: string; format?: 'json' | 'csv'; sensorType?: string }) => {
    const token = localStorage.getItem('access_token') ?? ''
    const query = new URLSearchParams({ ...params, token } as Record<string, string>).toString()
    return `${import.meta.env.VITE_API_URL ?? '/api'}/data/${deviceId}/export?${query}`
  },
}
