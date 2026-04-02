import apiClient from './client'
import type { ApiResponse, License, LicensePlan } from '@/types'

export interface UpdateLicensePayload {
  plan?: LicensePlan
  deviceLimit?: number
  historyDays?: number
  isActive?: boolean
  expiresAt?: string | null
  notes?: string
}

export const licenseApi = {
  getMyLicense: () =>
    apiClient.get<ApiResponse<License>>('/license'),

  getPlans: () =>
    apiClient.get<ApiResponse<Record<string, { name: string; deviceLimit: number; historyDays: number; description: string }>>>('/license/plans'),

  updateUserLicense: (userId: string, payload: UpdateLicensePayload) =>
    apiClient.put<ApiResponse<License>>(`/license/users/${userId}`, payload),
}
