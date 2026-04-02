import apiClient from './client'
import type { ApiResponse, AdminStats, User, Device, PaginationMeta } from '@/types'

export interface UpdateUserPayload {
  name?: string
  email?: string
  role?: string
  isVerified?: boolean
  isActive?: boolean
  password?: string
}

export const adminApi = {
  getStats: () =>
    apiClient.get<ApiResponse<AdminStats>>('/admin/stats'),

  listUsers: (params?: { page?: number; limit?: number; search?: string }) =>
    apiClient.get<ApiResponse<User[]> & { meta?: PaginationMeta }>('/admin/users', { params }),

  getUser: (id: string) =>
    apiClient.get<ApiResponse<User>>(`/admin/users/${id}`),

  updateUser: (id: string, payload: UpdateUserPayload) =>
    apiClient.put<ApiResponse<User>>(`/admin/users/${id}`, payload),

  deleteUser: (id: string) =>
    apiClient.delete<ApiResponse>(`/admin/users/${id}`),

  toggleUserActive: (id: string) =>
    apiClient.patch<ApiResponse<{ id: string; isActive: boolean }>>(`/admin/users/${id}/toggle-active`),

  listDevices: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    apiClient.get<ApiResponse<Device[]> & { meta?: PaginationMeta }>('/admin/devices', { params }),

  // Convenience aliases used by admin pages (returns data array directly, not wrapped)
  getUsers: (params?: { page?: number; limit?: number; search?: string }) =>
    apiClient.get<ApiResponse<User[]> & { meta?: PaginationMeta }>('/admin/users', { params }),

  getDevices: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    apiClient.get<ApiResponse<Device[]> & { meta?: PaginationMeta }>('/admin/devices', { params }),

  updateLicense: (userId: string, payload: { plan?: string; deviceLimit?: number; historyDays?: number; expiresAt?: string }) =>
    apiClient.put<ApiResponse>(`/admin/licenses/${userId}`, payload),
}
