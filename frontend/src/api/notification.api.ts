import axios from './client'

export interface Notification {
  id: string
  userId: string
  alertId?: string
  title: string
  message: string
  type: 'INFO' | 'WARNING' | 'CRITICAL'
  status: 'UNREAD' | 'READ' | 'ARCHIVED'
  metadata?: any
  createdAt: string
  readAt?: string
  alert?: {
    id: string
    name: string
    sensorType: string
    device: {
      name: string
    }
  }
}

export interface NotificationsResponse {
  notifications: Notification[]
  unreadCount: number
}

export const notificationApi = {
  getNotifications: async (params?: { status?: string; limit?: number; offset?: number }) => {
    const res = await axios.get<{ data: NotificationsResponse }>('/notifications', { params })
    return res.data.data
  },

  getUnreadCount: async () => {
    const res = await axios.get<{ data: { count: number } }>('/notifications/unread-count')
    return res.data.data.count
  },

  markAsRead: async (id: string) => {
    const res = await axios.patch(`/notifications/${id}/read`)
    return res.data
  },

  markAllAsRead: async () => {
    const res = await axios.patch('/notifications/mark-all-read')
    return res.data
  },

  deleteNotification: async (id: string) => {
    const res = await axios.delete(`/notifications/${id}`)
    return res.data
  },

  clearRead: async () => {
    const res = await axios.delete('/notifications/clear-read')
    return res.data
  }
}
