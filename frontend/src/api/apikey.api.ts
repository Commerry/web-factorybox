import apiClient from './client'
import type { ApiResponse } from '@/types'

export type ApiKeyStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED'

export type ApiKeyPermission =
  | 'READ_DEVICES'
  | 'WRITE_DEVICES'
  | 'DELETE_DEVICES'
  | 'READ_DATA'
  | 'WRITE_DATA'
  | 'DELETE_DATA'
  | 'MANAGE_ALERTS'
  | 'MANAGE_WEBHOOKS'
  | 'FULL_ACCESS'

export interface ApiKey {
  id: string
  userId: string
  projectId: string | null
  name: string
  key: string // Will be masked except on creation
  keyHash: string
  status: ApiKeyStatus
  permissions: ApiKeyPermission[]
  rateLimit: number
  requestCount: number
  rateLimitReset: string | null
  ipWhitelist: string[]
  allowedOrigins: string[]
  lastUsedAt: string | null
  lastUsedIp: string | null
  expiresAt: string | null
  notes: string | null
  metadata: any
  createdAt: string
  updatedAt: string
  project?: {
    id: string
    name: string
    color: string
  }
  _count?: {
    requestLogs: number
  }
}

export interface CreateApiKeyInput {
  name: string
  projectId?: string
  permissions?: ApiKeyPermission[]
  rateLimit?: number
  ipWhitelist?: string[]
  allowedOrigins?: string[]
  expiresAt?: string
  notes?: string
}

export interface UpdateApiKeyInput {
  name?: string
  status?: ApiKeyStatus
  permissions?: ApiKeyPermission[]
  rateLimit?: number
  ipWhitelist?: string[]
  allowedOrigins?: string[]
  expiresAt?: string | null
  notes?: string
}

export interface ApiKeyStats {
  total: {
    requests: number
    errors: number
    avgResponseTime: number
  }
  last24h: {
    requests: number
    errors: number
    avgResponseTime: number
    dataTransferred: number
  }
  last7d: {
    requests: number
    errors: number
    avgResponseTime: number
    dataTransferred: number
  }
  rateLimit: {
    limit: number
    current: number
    remaining: number
    resetsAt: string | null
  }
  topEndpoints: Array<{
    endpoint: string
    count: number
  }>
  topIPs: Array<{
    ip: string
    count: number
  }>
}

export const apiKeyApi = {
  getApiKeys: async (params?: { projectId?: string; status?: ApiKeyStatus }) => {
    const { data } = await apiClient.get<ApiResponse<ApiKey[]>>('/api-keys', { params })
    return data.data
  },

  getApiKey: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<ApiKey>>(`/api-keys/${id}`)
    return data.data
  },

  createApiKey: async (input: CreateApiKeyInput) => {
    const { data } = await apiClient.post<ApiResponse<ApiKey>>('/api-keys', input)
    return data.data
  },

  updateApiKey: async (id: string, input: UpdateApiKeyInput) => {
    const { data} = await apiClient.put<ApiResponse<ApiKey>>(`/api-keys/${id}`, input)
    return data.data
  },

  regenerateApiKey: async (id: string) => {
    const { data } = await apiClient.post<ApiResponse<ApiKey>>(`/api-keys/${id}/regenerate`)
    return data.data
  },

  revokeApiKey: async (id: string) => {
    const { data } = await apiClient.post<ApiResponse<null>>(`/api-keys/${id}/revoke`)
    return data
  },

  deleteApiKey: async (id: string) => {
    const { data } = await apiClient.delete<ApiResponse<null>>(`/api-keys/${id}`)
    return data
  },

  getApiKeyStats: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<ApiKeyStats>>(`/api-keys/${id}/stats`)
    return data.data
  },
}
