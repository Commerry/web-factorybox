import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Notification } from '@/types'

export const useNotificationStore = defineStore('notification', () => {
  const notifications = ref<Notification[]>([])

  function add(notification: Omit<Notification, 'id'>): string {
    const id = crypto.randomUUID()
    const duration = notification.duration ?? 4000
    notifications.value.push({ ...notification, id, duration })

    if (duration > 0) {
      setTimeout(() => remove(id), duration)
    }
    return id
  }

  function remove(id: string): void {
    notifications.value = notifications.value.filter((n) => n.id !== id)
  }

  function success(title: string, message?: string): void {
    add({ type: 'success', title, message })
  }

  function error(title: string, message?: string): void {
    add({ type: 'error', title, message, duration: 6000 })
  }

  function warning(title: string, message?: string): void {
    add({ type: 'warning', title, message })
  }

  function info(title: string, message?: string): void {
    add({ type: 'info', title, message })
  }

  return { notifications, add, remove, success, error, warning, info }
})
