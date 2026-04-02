import { ref, onUnmounted } from 'vue'
import { io, Socket } from 'socket.io-client'
import { useAuthStore } from '@/stores/auth.store'
import { useDeviceStore } from '@/stores/device.store'
import type { WsDeviceDataEvent, WsDeviceStatusEvent, DeviceStatus } from '@/types'

let socket: Socket | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null

export function useWebSocket() {
  const connected = ref(false)

  function connect(): void {
    const authStore = useAuthStore()
    if (!authStore.accessToken) return
    if (socket?.connected) return

    socket = io('/', {
      auth: { token: authStore.accessToken },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    })

    socket.on('connect', () => {
      connected.value = true
      console.log('[WS] Connected')
    })

    socket.on('disconnect', () => {
      connected.value = false
      console.log('[WS] Disconnected')
    })

    socket.on('device:data', (event: WsDeviceDataEvent) => {
      const deviceStore = useDeviceStore()
      deviceStore.updateLiveData(event.deviceId, event.sensors, event.timestamp)
    })

    socket.on('device:status', (event: WsDeviceStatusEvent) => {
      const deviceStore = useDeviceStore()
      deviceStore.updateDeviceStatus(event.deviceId, event.status as DeviceStatus, event.timestamp)
    })

    socket.on('connect_error', (err: Error) => {
      console.warn('[WS] Connection error:', err.message)
    })
  }

  function disconnect(): void {
    socket?.disconnect()
    socket = null
    connected.value = false
    if (reconnectTimer) clearTimeout(reconnectTimer)
  }

  function subscribeDevice(deviceId: string): void {
    socket?.emit('subscribe:device', deviceId)
  }

  function unsubscribeDevice(deviceId: string): void {
    socket?.emit('unsubscribe:device', deviceId)
  }

  onUnmounted(() => {
    // Don't fully disconnect on component unmount — keep global socket alive
  })

  return { connected, connect, disconnect, subscribeDevice, unsubscribeDevice }
}
