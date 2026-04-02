import apiClient from './client'
import type { ApiResponse } from '@/types'

export interface Project {
  id: string
  userId: string
  name: string
  description: string | null
  color: string
  isActive: boolean
  metadata: any
  createdAt: string
  updatedAt: string
  _count?: {
    devices: number
    apiKeys: number
  }
}

export interface CreateProjectInput {
  name: string
  description?: string
  color?: string
  metadata?: any
}

export interface UpdateProjectInput {
  name?: string
  description?: string
  color?: string
  isActive?: boolean
  metadata?: any
}

export interface ProjectStats {
  devices: {
    total: number
    online: number
    offline: number
    error: number
  }
  apiKeys: {
    total: number
    active: number
    revoked: number
    expired: number
  }
  data: {
    totalRecords: number
    last24h: number
  }
  alerts: {
    total: number
  }
  lastActivity: string | null
}

export const projectApi = {
  getProjects: async (params?: { isActive?: boolean }) => {
    const { data } = await apiClient.get<ApiResponse<Project[]>>('/projects', { params })
    return data.data
  },

  getProject: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<Project>>(`/projects/${id}`)
    return data.data
  },

  createProject: async (input: CreateProjectInput) => {
    const { data } = await apiClient.post<ApiResponse<Project>>('/projects', input)
    return data.data
  },

  updateProject: async (id: string, input: UpdateProjectInput) => {
    const { data } = await apiClient.put<ApiResponse<Project>>(`/projects/${id}`, input)
    return data.data
  },

  deleteProject: async (id: string) => {
    const { data } = await apiClient.delete<ApiResponse<null>>(`/projects/${id}`)
    return data
  },

  getProjectStats: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<ProjectStats>>(`/projects/${id}/stats`)
    return data.data
  },
}
