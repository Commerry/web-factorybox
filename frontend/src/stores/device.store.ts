import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { deviceApi } from '@/api/device.api'
import type { Device, SensorReading, DeviceStatus } from '@/types'

export const useDeviceStore = defineStore('device', () => {
  const devices = ref<Device[]>([])
  const isLoading = ref(false)
  const totalDevices = ref(0)

  // Live sensor data cache: { [deviceId]: SensorReading[] }
  const liveSensorData = ref<Record<string, SensorReading[]>>({})
  // Device status cache
  const deviceStatuses = ref<Record<string, { status: DeviceStatus; timestamp: string }>>({})

  const onlineCount = computed(
    () => devices.value.filter((d) => d.status === 'ONLINE').length
  )

  const offlineCount = computed(
    () => devices.value.filter((d) => d.status !== 'ONLINE').length
  )

  async function fetchDevices(page = 1, limit = 50): Promise<void> {
    isLoading.value = true
    try {
      const { data } = await deviceApi.list({ page, limit })
      if (data.success && data.data) {
        devices.value = data.data
        totalDevices.value = data.meta?.total ?? data.data.length
      }
    } finally {
      isLoading.value = false
    }
  }

  async function fetchDevice(id: string): Promise<Device | null> {
    const { data } = await deviceApi.get(id)
    if (data.success && data.data) {
      // Update in list
      const idx = devices.value.findIndex((d) => d.id === id)
      if (idx >= 0) devices.value[idx] = data.data
      else devices.value.push(data.data)
      return data.data
    }
    return null
  }

  async function createDevice(payload: { name: string; type?: string; description?: string; location?: string }): Promise<Device> {
    const { data } = await deviceApi.create(payload)
    if (data.success && data.data) {
      devices.value.unshift(data.data)
      totalDevices.value++
      return data.data
    }
    throw new Error(data.error ?? 'Failed to create device')
  }

  async function deleteDevice(id: string): Promise<void> {
    await deviceApi.delete(id)
    devices.value = devices.value.filter((d) => d.id !== id)
    totalDevices.value--
    delete liveSensorData.value[id]
    delete deviceStatuses.value[id]
  }

  // Called when WebSocket emits device:data
  function updateLiveData(deviceId: string, sensors: SensorReading[], timestampStr: string): void {
    liveSensorData.value[deviceId] = sensors

    // Keep device status up to date
    const device = devices.value.find((d) => d.id === deviceId)
    if (device) {
      device.status = 'ONLINE'
      device.lastSeenAt = timestampStr
    }
  }

  // Called when WebSocket emits device:status
  function updateDeviceStatus(deviceId: string, status: DeviceStatus, timestamp: string): void {
    deviceStatuses.value[deviceId] = { status, timestamp }
    const device = devices.value.find((d) => d.id === deviceId)
    if (device) {
      device.status = status
      if (status === 'ONLINE') {
        device.lastSeenAt = timestamp
      }
    }
  }

  function getLiveSensors(deviceId: string): SensorReading[] {
    return liveSensorData.value[deviceId] ?? []
  }

  return {
    devices,
    isLoading,
    totalDevices,
    liveSensorData,
    deviceStatuses,
    onlineCount,
    offlineCount,
    fetchDevices,
    fetchDevice,
    createDevice,
    deleteDevice,
    updateLiveData,
    updateDeviceStatus,
    getLiveSensors,
  }
})
