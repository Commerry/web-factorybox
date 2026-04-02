import axios from './client'

export interface Alert {
  id: string
  userId: string
  deviceId: string
  name: string
  description?: string
  sensorType: string
  condition: 'GREATER_THAN' | 'LESS_THAN' | 'EQUAL' | 'NOT_EQUAL' | 'BETWEEN'
  value: number
  value2?: number
  severity: 'INFO' | 'WARNING' | 'CRITICAL'
  status: 'ACTIVE' | 'PAUSED' | 'TRIGGERED'
  isActive: boolean
  cooldown: number
  lastTriggeredAt?: string
  triggerCount: number
  createdAt: string
  updatedAt: string
  device?: {
    id: string
    name: string
    deviceId: string
  }
}

export interface CreateAlertInput {
  deviceId: string
  name: string
  description?: string
  sensorType: string
  condition: string
  value: number
  value2?: number
  severity?: string
  cooldown?: number
}

export interface UpdateAlertInput extends Partial<CreateAlertInput> {
  status?: string
  isActive?: boolean
}

export interface AlertStats {
  total: number
  active: number
  paused: number
  triggered: number
  recentTriggers: Array<{
    id: string
    name: string
    severity: string
    lastTriggeredAt: string
    triggerCount: number
    device: { name: string }
  }>
}

export const  alertApi = {
  getAlerts: async (params?: { deviceId?: string; status?: string; isActive?: boolean }) => {
    const res = await axios.get<{ data: Alert[] }>('/alerts', { params })
    return res.data.data
  },

  getAlert: async (id: string) => {
    const res = await axios.get<{ data: Alert }>(`/alerts/${id}`)
    return res.data.data
  },

  createAlert: async (data: CreateAlertInput) => {
    const res = await axios.post<{ data: Alert }>('/alerts', data)
    return res.data.data
  },

  updateAlert: async (id: string, data: UpdateAlertInput) => {
    const res = await axios.put<{ data: Alert }>(`/alerts/${id}`, data)
    return res.data.data
  },

  deleteAlert: async (id: string) => {
    const res = await axios.delete(`/alerts/${id}`)
    return res.data
  },

  toggleAlert: async (id: string) => {
    const res = await axios.patch<{ data: Alert }>(`/alerts/${id}/toggle`)
    return res.data.data
  },

  getStats: async () => {
    const res = await axios.get<{ data: AlertStats }>('/alerts/stats')
    return res.data.data
  }
}
