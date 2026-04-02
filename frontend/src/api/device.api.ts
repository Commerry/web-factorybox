import apiClient from './client'
import type { ApiResponse, Device, DeviceLatestData, PaginationMeta } from '@/types'

export interface CreateDevicePayload {
  name: string
  type?: string
  description?: string
  location?: string
}

export interface UpdateDevicePayload {
  name?: string
  type?: string
  description?: string
  location?: string
  isActive?: boolean
}

export const deviceApi = {
  list: (params?: { page?: number; limit?: number }) =>
    apiClient.get<ApiResponse<Device[]> & { meta?: PaginationMeta }>('/devices', { params }),

  get: (id: string) =>
    apiClient.get<ApiResponse<Device>>(`/devices/${id}`),

  create: (payload: CreateDevicePayload) =>
    apiClient.post<ApiResponse<Device>>('/devices', payload),

  update: (id: string, payload: UpdateDevicePayload) =>
    apiClient.put<ApiResponse<Device>>(`/devices/${id}`, payload),

  delete: (id: string) =>
    apiClient.delete<ApiResponse>(`/devices/${id}`),

  regenerateApiKey: (id: string) =>
    apiClient.post<ApiResponse<{ apiKey: string }>>(`/devices/${id}/regenerate-key`),

  getLatestData: (id: string) =>
    apiClient.get<ApiResponse<DeviceLatestData>>(`/devices/${id}/latest`),
}
