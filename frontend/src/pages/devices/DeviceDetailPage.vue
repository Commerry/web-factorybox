<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft, Cpu, MapPin, Clock, Wifi, WifiOff, AlertCircle,
  RefreshCw, Trash2, Copy, Check, TrendingUp, TrendingDown,
  Activity, Thermometer, Droplets, Wind, Gauge, Zap
} from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useDeviceStore } from '@/stores/device.store'
import { useWebSocket } from '@/composables/useWebSocket'
import { useToast } from '@/composables/useToast'
import { deviceApi } from '@/api/device.api'
import { dataApi } from '@/api/data.api'
import type { Device, SensorData } from '@/types'
import AppButton from '@/components/common/AppButton.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import AppModal from '@/components/common/AppModal.vue'  
import LineChart from '@/components/charts/LineChart.vue'
import GaugeChart from '@/components/charts/GaugeChart.vue'
import { formatDistanceToNow } from 'date-fns'

defineOptions({ layout: DashboardLayout })

const route = useRoute()
const router = useRouter()
const deviceStore = useDeviceStore()
const toast = useToast()
const { subscribeDevice, unsubscribeDevice } = useWebSocket()

const deviceId = computed(() => route.params.id as string)
const device = ref<Device | null>(null)
const historyData = ref<Record<string, SensorData[]>>({})
const selectedSensors = ref<string[]>([])
const isLoading = ref(true)
const showDeleteModal = ref(false)
const showApiKeyModal = ref(false)
const copiedField = ref('')
const regeneratingKey = ref(false)
const deleting = ref(false)
const activeTab = ref<'overview' | 'charts' | 'settings'>('overview')

const liveSensors = computed(() => deviceStore.getLiveSensors(deviceId.value))

const displaySensors = computed(() => {
  if (liveSensors.value.length) return liveSensors.value
  return device.value?.sensorData?.slice(0, 8).reduce((acc, s) => {
    if (!acc.find((x) => x.type === s.sensorType)) {
      acc.push({ type: s.sensorType, value: s.value, unit: s.unit ?? undefined })
    }
    return acc
  }, [] as { type: string; value: number; unit?: string }[]) ?? []
})

const isOnline = computed(() => device.value?.status === 'ONLINE')
const isError = computed(() => device.value?.status === 'ERROR')

const sensorStats = computed(() => {
  const stats: Record<string, { min: number; max: number; avg: number; current: number; trend: number }> = {}
  
  Object.entries(historyData.value).forEach(([sensor, data]) => {
    if (data.length === 0) return
    
    const values = data.map(d => d.value)
    const min = Math.min(...values)
    const max = Math.max(...values)
    const avg = values.reduce((a, b) => a + b, 0) / values.length
    const current = data[data.length - 1]?.value || 0
    
    // Calculate trend (compare last 10 vs previous 10)
    const recent = values.slice(-10)
    const previous = values.slice(-20, -10)
    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length
    const previousAvg = previous.length ? previous.reduce((a, b) => a + b, 0) / previous.length : recentAvg
    const trend = ((recentAvg - previousAvg) / previousAvg) * 100
    
    stats[sensor] = { min, max, avg, current, trend }
  })
  
  return stats
})

const getSensorIcon = (type: string) => {
  const icons: Record<string, any> = {
    temperature: Thermometer,
    humidity: Droplets,
    pressure: Gauge,
    co2: Wind,
    light: Zap,
  }
  return icons[type.toLowerCase()] || Activity
}

const getSensorLabel = (type: string) => {
  const labels: Record<string, string> = {
    temperature: 'Temperature',
    humidity: 'Humidity',
    pressure: 'Pressure',
    altitude: 'Altitude',
    light: 'Light',
    co2: 'CO2',
    pm25: 'PM2.5',
    pm10: 'PM10',
  }
  return labels[type.toLowerCase()] || type
}

const formatValue = (value: number, decimals = 1) => {
  if (value === null || value === undefined) return '--'
  return value.toFixed(decimals)
}

async function load() {
  isLoading.value = true
  try {
    device.value = await deviceStore.fetchDevice(deviceId.value)
    if (!device.value) { router.push('/devices'); return }

    const { data } = await dataApi.getHistory(deviceId.value, { limit: 200 })
    if (data.success && data.data) {
      const grouped: Record<string, SensorData[]> = {}
      for (const row of data.data.data) {
        if (!grouped[row.sensorType]) grouped[row.sensorType] = []
        grouped[row.sensorType].push(row)
      }
      historyData.value = grouped
      selectedSensors.value = Object.keys(grouped).slice(0, 2)
    }
  } finally {
    isLoading.value = false
  }
}

async function regenerateApiKey() {
  regeneratingKey.value = true
  try {
    const { data } = await deviceApi.regenerateApiKey(deviceId.value)
    if (device.value && data.success && data.data) {
      device.value.apiKey = data.data.apiKey
      toast.success('API key regenerated')
    }
  } catch {
    toast.error('Failed to regenerate key')
  } finally {
    regeneratingKey.value = false
  }
}

async function deleteDevice() {
  deleting.value = true
  try {
    await deviceStore.deleteDevice(deviceId.value)
    toast.success('Device deleted')
    router.push('/devices')
  } catch {
    toast.error('Failed to delete device')
    deleting.value = false
    showDeleteModal.value = false
  }
}

async function copy(text: string, field: string) {
  await navigator.clipboard.writeText(text)
  copiedField.value = field
  setTimeout(() => { copiedField.value = '' }, 2000)
}

function toggleSensor(sensor: string) {
  const index = selectedSensors.value.indexOf(sensor)
  if (index > -1) {
    selectedSensors.value.splice(index, 1)
  } else {
    selectedSensors.value.push(sensor)
  }
}

onMounted(() => {
  load()
  subscribeDevice(deviceId.value)
})

onUnmounted(() => {
  unsubscribeDevice(deviceId.value)
})
</script>

<template>
  <div class="relative min-h-screen overflow-hidden">
    <!-- Animated Background Gradient Mesh -->
    <div class="fixed inset-0 -z-10">
      <div class="absolute inset-0 bg-gradient-to-br from-bg via-bg to-bg" />
      
      <!-- Floating gradient orbs -->
      <div class="absolute top-[5%] right-[15%] w-[400px] h-[400px] bg-gradient-to-br from-primary/15 via-purple-500/10 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 9s;" />
      <div class="absolute bottom-[15%] left-[10%] w-[350px] h-[350px] bg-gradient-to-tr from-green-500/12 via-emerald-500/8 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 11s; animation-delay: 1.5s;" />
      <div class="absolute top-[40%] left-[40%] w-[300px] h-[300px] bg-gradient-to-r from-blue-500/10 via-cyan-500/8 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 13s; animation-delay: 3s;" />
      
      <!-- Subtle grid pattern -->
      <div class="absolute inset-0 opacity-[0.01]" style="background-image: radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0); background-size: 40px 40px;" />
    </div>
    
    <div class="relative p-4 md:p-6 lg:p-8 max-w-[1800px] mx-auto space-y-6">
      <!-- Back button -->
      <button 
        @click="router.push('/devices')" 
        class="group flex items-center gap-2 text-sm text-text-secondary hover:text-primary transition-colors"
      >
        <ArrowLeft :size="16" class="group-hover:-translate-x-1 transition-transform" />
        <span class="font-medium">Back to devices</span>
      </button>

      <div v-if="isLoading" class="flex justify-center py-24">
        <AppLoader size="lg" class="text-primary" />
      </div>

      <template v-else-if="device">
        <!-- Hero Header -->
        <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20 backdrop-blur-sm">
          <!-- Animated background -->
          <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-50" />
          <div v-if="isOnline" class="absolute inset-0 bg-gradient-to-r from-green-500/10 via-transparent to-emerald-500/10 animate-pulse" />
          
          <div class="relative p-6 md:p-8">
            <div class="flex items-start justify-between gap-4 flex-wrap">
              <!-- Device info -->
              <div class="flex items-start gap-4">
                <!-- Status indicator -->
                <div class="relative">
                  <div 
                    v-if="isOnline"
                    class="absolute -inset-2 bg-green-500/30 blur-xl animate-pulse"
                  />
                  <div
                    class="relative w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center backdrop-blur-sm border-2 transition-all"
                    :class="[
                      isOnline 
                        ? 'bg-green-500/20 border-green-400/50 shadow-lg shadow-green-500/20' 
                        : isError
                        ? 'bg-red-500/20 border-red-400/50 shadow-lg shadow-red-500/20'
                        : 'bg-surface border-border'
                    ]"
                  >
                    <Wifi v-if="isOnline" class="w-8 h-8 md:w-10 md:h-10 text-green-400" />
                    <AlertCircle v-else-if="isError" class="w-8 h-8 md:w-10 md:h-10 text-red-400" />
                    <WifiOff v-else class="w-8 h-8 md:w-10 md:h-10 text-text-muted" />
                  </div>
                </div>
                
                <div class="space-y-2">
                  <h1 class="text-2xl md:text-3xl font-bold text-text">{{ device.name }}</h1>
                  <div class="flex items-center gap-3 flex-wrap">
                    <!-- Status badge -->
                    <div
                      class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold backdrop-blur-sm border"
                      :class="[
                        isOnline 
                          ? 'bg-green-500/10 border-green-400/30 text-green-600 dark:text-green-400' 
                          : isError
                          ? 'bg-red-500/10 border-red-400/30 text-red-600 dark:text-red-400'
                          : 'bg-gray-500/10 border-gray-400/20 text-gray-600 dark:text-gray-400'
                      ]"
                    >
                      <span class="relative flex h-2.5 w-2.5">
                        <span 
                          v-if="isOnline"
                          class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"
                        />
                        <span 
                          class="relative inline-flex rounded-full h-2.5 w-2.5"
                          :class="[isOnline ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-gray-500']"
                        />
                      </span>
                      {{ device.status }}
                    </div>
                    
                    <span v-if="device.location" class="flex items-center gap-1.5 text-sm text-text-secondary">
                      <MapPin :size="14" />
                      {{ device.location }}
                    </span>
                    <span v-if="device.type" class="px-2.5 py-1 rounded-lg bg-surface/50 backdrop-blur-sm text-xs font-medium text-text-secondary border border-border/50">
                      {{ device.type }}
                    </span>
                  </div>
                  <div class="flex items-center gap-2 text-xs text-text-secondary">
                    <Clock :size="12" />
                    <span>Last seen {{ device.lastSeenAt ? formatDistanceToNow(new Date(device.lastSeenAt), { addSuffix: true }) : 'never' }}</span>
                  </div>
                </div>
              </div>
              
              <!-- Actions -->
              <div class="flex items-center gap-2">
                <AppButton variant="secondary" size="sm" @click="load()">
                  <RefreshCw :size="16" />
                  Refresh
                </AppButton>
                <AppButton variant="danger" size="sm" @click="showDeleteModal = true">
                  <Trash2 :size="16" />
                  Delete
                </AppButton>
              </div>
            </div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="flex items-center gap-2 border-b border-border">
          <button
            v-for="tab in [
              { key: 'overview', label: 'Overview', icon: Cpu },
              { key: 'charts', label: 'Charts', icon: Activity },
              { key: 'settings', label: 'Settings', icon: Copy }
            ]"
            :key="tab.key"
            @click="activeTab = tab.key as any"
            :class="[
              'flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all relative',
              activeTab === tab.key
                ? 'text-primary'
                : 'text-text-secondary hover:text-text'
            ]"
          >
            <component :is="tab.icon" :size="16" />
            {{ tab.label }}
            <div
              v-if="activeTab === tab.key"
              class="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary/50 via-primary to-primary/50"
            />
          </button>
        </div>

        <!-- Overview Tab -->
        <div v-show="activeTab === 'overview'" class="space-y-6">
          <!-- Live sensor cards -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <div
              v-for="sensor in displaySensors"
              :key="sensor.type"
              class="relative group overflow-hidden rounded-2xl bg-gradient-to-br from-surface via-surface/80 to-surface/60 border border-border hover:border-primary/40 transition-all duration-300 hover:scale-[1.02] hover:-translate-y-1"
            >
              <!-- Gradient overlay -->
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              
              <div class="relative p-5 space-y-3">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <component :is="getSensorIcon(sensor.type)" :size="20" class="text-primary" />
                    </div>
                    <div>
                      <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                        {{ getSensorLabel(sensor.type) }}
                      </p>
                    </div>
                  </div>
                  <div v-if="isOnline" class="relative flex h-2 w-2">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                    <span class="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                  </div>
                </div>
                
                <div class="flex items-baseline gap-2">
                  <span class="text-3xl font-bold text-text tabular-nums">
                    {{ formatValue(sensor.value) }}
                  </span>
                  <span class="text-lg font-semibold text-text-secondary">
                    {{ sensor.unit }}
                  </span>
                </div>
                
                <!-- Stats -->
                <div v-if="sensorStats[sensor.type]" class="flex items-center justify-between pt-2 border-t border-border/50">
                  <div class="text-xs text-text-secondary">
                    <span class="text-text-muted">Avg:</span>
                    <span class="font-semibold text-text ml-1">{{ formatValue(sensorStats[sensor.type].avg) }}</span>
                  </div>
                  <div 
                    v-if="Math.abs(sensorStats[sensor.type].trend) > 0.1"
                    class="flex items-center gap-1 text-xs font-semibold"
                    :class="[
                      sensorStats[sensor.type].trend > 0 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-red-600 dark:text-red-400'
                    ]"
                  >
                    <component 
                      :is="sensorStats[sensor.type].trend > 0 ? TrendingUp : TrendingDown" 
                      :size="14" 
                    />
                    {{ Math.abs(sensorStats[sensor.type].trend).toFixed(1) }}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- No data state -->
          <div
            v-if="!displaySensors.length"
            class="rounded-2xl bg-gradient-to-br from-surface to-surface/60 border border-dashed border-border p-16 text-center"
          >
            <div class="w-16 h-16 rounded-full bg-text/5 flex items-center justify-center mx-auto mb-4">
              <Activity class="w-8 h-8 text-text/30" />
            </div>
            <p class="text-lg font-semibold text-text mb-2">No sensor data available</p>
            <p class="text-sm text-text-secondary">Waiting for device to send data...</p>
          </div>

          <!-- Quick stats summary -->
          <div v-if="Object.keys(sensorStats).length" class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="rounded-xl bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 p-4">
              <p class="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-2">Total Sensors</p>
              <p class="text-2xl font-bold text-text">{{ Object.keys(historyData).length }}</p>
            </div>
            <div class="rounded-xl bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 p-4">
              <p class="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-2">Data Points</p>
              <p class="text-2xl font-bold text-text">{{ Object.values(historyData).reduce((sum, arr) => sum + arr.length, 0) }}</p>
            </div>
            <div class="rounded-xl bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 p-4">
              <p class="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-2">Uptime</p>
              <p class="text-2xl font-bold text-text">
                {{ isOnline ? '100%' : device.lastSeenAt ? '~95%' : '0%' }}
              </p>
            </div>
            <div class="rounded-xl bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/20 p-4">
              <p class="text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider mb-2">Status</p>
              <p class="text-2xl font-bold" :class="[isOnline ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400']">
                {{ device.status }}
              </p>
            </div>
          </div>
        </div>

        <!-- Charts Tab -->
        <div v-show="activeTab === 'charts'" class="space-y-6">
          <!-- Sensor selector -->
          <div class="flex flex-wrap gap-2">
            <button
              v-for="sensor in Object.keys(historyData)"
              :key="sensor"
              @click="toggleSensor(sensor)"
              :class="[
                'px-4 py-2 rounded-xl text-sm font-medium border-2 transition-all duration-200',
                selectedSensors.includes(sensor)
                  ? 'bg-primary border-primary text-white shadow-lg shadow-primary/25'
                  : 'bg-surface border-border text-text-secondary hover:border-primary/40 hover:text-text'
              ]"
            >
              {{ getSensorLabel(sensor) }}
            </button>
          </div>

          <!-- Charts grid -->
          <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div
              v-for="sensor in selectedSensors.filter(s => historyData[s]?.length)"
              :key="sensor"
              class="rounded-2xl bg-gradient-to-br from-surface via-surface/80 to-surface/60 border border-border p-6 hover:border-primary/30 transition-all"
            >
              <div class="flex items-center justify-between mb-6">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <component :is="getSensorIcon(sensor)" :size="20" class="text-primary" />
                  </div>
                  <div>
                    <h3 class="font-semibold text-text">{{ getSensorLabel(sensor) }}</h3>
                    <p class="text-xs text-text-secondary">Historical data</p>
                  </div>
                </div>
                <!-- Mini stats -->
                <div v-if="sensorStats[sensor]" class="text-right">
                  <div class="text-sm font-semibold text-text">
                    {{ formatValue(sensorStats[sensor].current) }}
                  </div>
                  <div class="text-xs text-text-muted">
                    {{ formatValue(sensorStats[sensor].min) }} - {{ formatValue(sensorStats[sensor].max) }}
                  </div>
                </div>
              </div>
              
              <LineChart
                v-if="historyData[sensor]?.length"
                :data="historyData[sensor]"
                :sensorType="sensor"
                :title="''"
                :height="280"
              />
            </div>
          </div>

          <div v-if="!selectedSensors.length" class="rounded-2xl bg-surface/50 border border-dashed border-border p-12 text-center">
            <Activity class="w-12 h-12 text-text/20 mx-auto mb-3" />
            <p class="text-text-secondary">Select sensors above to view charts</p>
          </div>
        </div>

        <!-- Settings Tab -->
        <div v-show="activeTab === 'settings'" class="space-y-6">
          <!-- API Configuration -->
          <div class="rounded-2xl bg-gradient-to-br from-surface via-surface/80 to-surface/60 border border-border p-6">
            <h2 class="text-lg font-semibold text-text mb-6">API Configuration</h2>
            
            <div class="space-y-4">
              <!-- Device ID -->
              <div>
                <label class="text-sm font-medium text-text-secondary mb-2 block">Device ID</label>
                <div class="flex items-center gap-2">
                  <code class="flex-1 text-sm font-mono text-text bg-bg px-4 py-3 rounded-xl border border-border">
                    {{ device.deviceId }}
                  </code>
                  <button 
                    @click="copy(device.deviceId, 'deviceId')" 
                    class="p-3 rounded-xl bg-surface hover:bg-surface-hover border border-border transition-colors"
                  >
                    <Check v-if="copiedField === 'deviceId'" :size="18" class="text-green-500" />
                    <Copy v-else :size="18" class="text-text-secondary" />
                  </button>
                </div>
              </div>

              <!-- API Key -->
              <div>
                <label class="text-sm font-medium text-text-secondary mb-2 block">API Key</label>
                <div class="flex items-center gap-2">
                  <code class="flex-1 text-sm font-mono text-text bg-bg px-4 py-3 rounded-xl border border-border">
                    {{ device.apiKey }}
                  </code>
                  <button 
                    @click="copy(device.apiKey, 'apiKey')" 
                    class="p-3 rounded-xl bg-surface hover:bg-surface-hover border border-border transition-colors"
                  >
                    <Check v-if="copiedField === 'apiKey'" :size="18" class="text-green-500" />
                    <Copy v-else :size="18" class="text-text-secondary" />
                  </button>
                  <AppButton variant="secondary" size="sm" :loading="regeneratingKey" @click="regenerateApiKey">
                    <RefreshCw :size="16" />
                    Regenerate
                  </AppButton>
                </div>
              </div>

              <!-- MQTT Topic -->
              <div>
                <label class="text-sm font-medium text-text-secondary mb-2 block">MQTT Topic</label>
                <div class="flex items-center gap-2">
                  <code class="flex-1 text-sm font-mono text-text bg-bg px-4 py-3 rounded-xl border border-border">
                    {{ device.mqttTopic }}
                  </code>
                  <button 
                    @click="copy(device.mqttTopic, 'topic')" 
                    class="p-3 rounded-xl bg-surface hover:bg-surface-hover border border-border transition-colors"
                  >
                    <Check v-if="copiedField === 'topic'" :size="18" class="text-green-500" />
                    <Copy v-else :size="18" class="text-text-secondary" />
                  </button>
                </div>
              </div>

              <!-- ESP32 Payload Example -->
              <div class=" rounded-xl bg-bg/50 border border-border/50 p-5">
                <p class="text-sm font-semibold text-text mb-3">ESP32 Payload Example (JSON)</p>
                <pre class="text-xs font-mono text-text-secondary overflow-x-auto">{{ JSON.stringify({
  api_key: device.apiKey,
  sensors: [
    { type: "temperature", value: 25.5, unit: "°C" },
    { type: "humidity", value: 60.2, unit: "%" }
  ]
}, null, 2) }}</pre>
              </div>
            </div>
          </div>

          <!-- Device Info -->
          <div class="rounded-2xl bg-gradient-to-br from-surface via-surface/80 to-surface/60 border border-border p-6">
            <h2 class="text-lg font-semibold text-text mb-6">Device Information</h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Type</p>
                <p class="text-sm text-text">{{ device.type || 'Not specified' }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Location</p>
                <p class="text-sm text-text">{{ device.location || 'Not specified' }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">IP Address</p>
                <p class="text-sm text-text font-mono">{{ device.ipAddress || 'N/A' }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Firmware</p>
                <p class="text-sm text-text font-mono">{{ device.firmware || 'N/A' }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Created</p>
                <p class="text-sm text-text">{{ new Date(device.createdAt).toLocaleString() }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Last Seen</p>
                <p class="text-sm text-text">
                  {{ device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : 'Never' }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Delete Modal -->
      <AppModal v-if="showDeleteModal" title="Delete Device" @close="showDeleteModal = false">
        <div class="space-y-4">
          <p class="text-sm text-text-secondary">
            Are you sure you want to delete <strong class="text-text">{{ device?.name }}</strong>?
          </p>
          <div class="rounded-xl bg-red-500/10 border border-red-500/20 p-4">
            <p class="text-sm text-red-600 dark:text-red-400">
              ⚠️ This action cannot be undone. All sensor data will be permanently removed.
            </p>
          </div>
        </div>
        <template #footer>
          <AppButton variant="ghost" @click="showDeleteModal = false">Cancel</AppButton>
          <AppButton variant="danger" :loading="deleting" @click="deleteDevice">
            <Trash2 :size="16" />
            Delete Forever
          </AppButton>
        </template>
      </AppModal>
    </div>
  </div>
</template>
