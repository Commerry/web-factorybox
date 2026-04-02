<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft, Wifi, WifiOff, AlertCircle, RefreshCw, Settings,
  TrendingUp, TrendingDown, Minus, Calendar, Download, Zap,
  Thermometer, Droplets, Wind, Gauge, Activity, Clock, MapPin,
  BarChart2, Cpu, ChevronRight, Filter
} from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useDeviceStore } from '@/stores/device.store'
import { useWebSocket } from '@/composables/useWebSocket'
import { useToast } from '@/composables/useToast'
import { dataApi } from '@/api/data.api'
import type { Device, SensorData } from '@/types'
import AppButton from '@/components/common/AppButton.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import LineChart from '@/components/charts/LineChart.vue'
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
const selectedSensor = ref('')
const timeRange = ref<'1h' | '6h' | '24h' | '7d'>('7d')
const isLoading = ref(true)
const isRefreshing = ref(false)

// Get live sensor readings
const liveSensors = computed(() => deviceStore.getLiveSensors(deviceId.value))

const displaySensors = computed(() => {
  if (liveSensors.value.length) {
    return liveSensors.value.map(s => ({
      type: s.type,
      value: s.value,
      unit: s.unit || '',
    }))
  }
  
  // Group by sensor type and get latest value
  const grouped = new Map()
  device.value?.sensorData?.forEach(s => {
    if (!grouped.has(s.sensorType)) {
      grouped.set(s.sensorType, {
        type: s.sensorType,
        value: s.value,
        unit: s.unit || '',
      })
    }
  })
  
  return Array.from(grouped.values())
})

const sensorTypes = computed(() => {
  return Array.from(new Set([
    ...displaySensors.value.map(s => s.type),
    ...Object.keys(historyData.value)
  ]))
})

const sensorStats = computed(() => {
  if (!selectedSensor.value || !historyData.value[selectedSensor.value]) {
    return { min: 0, max: 0, avg: 0, trend: 0 }
  }

  const data = historyData.value[selectedSensor.value]
  if (data.length === 0) return { min: 0, max: 0, avg: 0, trend: 0 }

  const values = data.map(d => d.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const avg = values.reduce((a, b) => a + b, 0) / values.length

  // Calculate trend (last 10 vs previous 10)
  let trend = 0
  if (data.length >= 20) {
    const recent = data.slice(-10).reduce((a, b) => a + b.value, 0) / 10
    const previous = data.slice(-20, -10).reduce((a, b) => a + b.value, 0) / 10
    trend = ((recent - previous) / previous) * 100
  }

  return { min, max, avg, trend }
})

// Generate sparkline path for each sensor
const getSparklinePath = (sensorType: string) => {
  const data = historyData.value[sensorType]
  if (!data || data.length === 0) {
    // Generate mock data for visualization
    return Array.from({ length: 20 }, () => 20 + Math.random() * 60)
  }

  // Use last 20 data points
  return data.slice(-20).map(d => d.value)
}

const generateSparklineSvgPath = (values: number[]) => {
  if (values.length === 0) return ''
  
  const width = 100
  const height = 30
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1

  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width
    const y = height - ((value - min) / range) * height
    return `${x},${y}`
  })

  return `M ${points.join(' L ')}`
}

const getSensorTrend = (sensorType: string) => {
  const data = getSparklinePath(sensorType)
  if (data.length < 10) return { direction: 'stable', change: 0 }
  
  const recent = data.slice(-5).reduce((a, b) => a + b, 0) / 5
  const previous = data.slice(-10, -5).reduce((a, b) => a + b, 0) / 5
  const change = ((recent - previous) / previous) * 100
  
  if (change > 2) return { direction: 'up', change: Math.abs(change) }
  if (change < -2) return { direction: 'down', change: Math.abs(change) }
  return { direction: 'stable', change: 0 }
}

const getSensorIcon = (type: string) => {
  const icons: Record<string, any> = {
    temperature: Thermometer,
    humidity: Droplets,
    pressure: Gauge,
    wind: Wind,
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
    motion: 'Motion',
    distance: 'Distance',
    co2: 'CO2',
    tvoc: 'TVOC',
    pm25: 'PM2.5',
    pm10: 'PM10',
  }
  return labels[type.toLowerCase()] || type
}

// Fix: proper SensorData[] filtered by time range — used by LineChart
const filteredHistoryData = computed(() => {
  if (!selectedSensor.value || !historyData.value[selectedSensor.value]) return []
  const rangeMs = { '1h': 3600000, '6h': 21600000, '24h': 86400000, '7d': 604800000 }[timeRange.value]
  const now = Date.now()
  return historyData.value[selectedSensor.value]
    .filter(d => now - new Date(d.timestamp).getTime() <= rangeMs)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
})

// Table filters
const tableFilterDate = ref<'all' | 'today' | 'yesterday' | '7d'>('all')

// Dynamic sensor columns for the pivot table
const tableColumns = computed(() => Object.keys(historyData.value))

const getSensorUnit = (sensorType: string): string =>
  historyData.value[sensorType]?.[0]?.unit ?? ''

// Pivot table: one row per timestamp, one column per sensor
const pivotTableData = computed(() => {
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterdayStart = todayStart - 86400000
  const sevenDaysAgo = now.getTime() - 7 * 86400000

  const byTimestamp = new Map<string, Record<string, number | null>>()

  for (const [sensorType, records] of Object.entries(historyData.value)) {
    for (const r of records) {
      const t = new Date(r.timestamp).getTime()
      if (tableFilterDate.value === 'today' && t < todayStart) continue
      if (tableFilterDate.value === 'yesterday' && (t < yesterdayStart || t >= todayStart)) continue
      if (tableFilterDate.value === '7d' && t < sevenDaysAgo) continue

      if (!byTimestamp.has(r.timestamp)) byTimestamp.set(r.timestamp, {})
      byTimestamp.get(r.timestamp)![sensorType] = r.value
    }
  }

  return Array.from(byTimestamp.entries())
    .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
    .slice(0, 200)
    .map(([ts, values]) => ({ timestamp: ts, values }))
})

async function load() {
  isLoading.value = true
  try {
    device.value = await deviceStore.fetchDevice(deviceId.value)
    if (!device.value) {
      router.push('/devices')
      return
    }

    await loadHistory()

    // Subscribe to real-time updates
    subscribeDevice(deviceId.value)
  } finally {
    isLoading.value = false
  }
}

async function loadHistory() {
  try {
    const { data } = await dataApi.getHistory(deviceId.value, { limit: 500 })
    if (data.success && data.data) {
      // Backend sends: { data: { deviceId, data: [...] } }
      const sensorDataArray = data.data.data || []
      const grouped: Record<string, SensorData[]> = {}
      
      for (const row of sensorDataArray) {
        if (!grouped[row.sensorType]) grouped[row.sensorType] = []
        grouped[row.sensorType].push(row)
      }
      historyData.value = grouped

      // Select first sensor if none selected
      if (!selectedSensor.value && Object.keys(grouped).length) {
        selectedSensor.value = Object.keys(grouped)[0]
      }
      
      console.log('Loaded history data:', { 
        totalRecords: sensorDataArray.length, 
        sensorTypes: Object.keys(grouped),
        historyDays: data.data.historyDays 
      })
    }
  } catch (error) {
    console.error('Failed to load history:', error)
    toast.error('Failed to load sensor history')
  }
}

async function refresh() {
  isRefreshing.value = true
  await load()
  isRefreshing.value = false
  toast.success('Data refreshed')
}

onMounted(() => load())
onUnmounted(() => unsubscribeDevice(deviceId.value))
</script>

<template>
  <div class="space-y-6">
    <!-- ── Page Header ── -->
    <div class="flex items-center justify-between gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <button
          class="flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-border hover:border-primary/40 hover:bg-primary/10 transition-all text-text-secondary hover:text-primary"
          @click="router.back()"
        >
          <ArrowLeft :size="16" />
        </button>
        <div class="flex items-center gap-2 text-sm text-text-secondary">
          <span class="hover:text-text cursor-pointer" @click="router.push('/devices')">Devices</span>
          <ChevronRight :size="14" class="shrink-0" />
          <span class="text-text font-semibold truncate">{{ device?.name || 'Detail' }}</span>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <AppButton variant="ghost" size="sm" :loading="isRefreshing" @click="refresh()">
          <RefreshCw :size="16" />
          Refresh
        </AppButton>
        <AppButton variant="ghost" size="sm">
          <Settings :size="16" />
        </AppButton>
      </div>
    </div>

    <AppLoader v-if="isLoading" class="py-12" />

    <template v-else>
      <!-- ── Hero Device Card ── -->
      <div
        class="relative overflow-hidden rounded-2xl border-2 p-6 transition-all duration-300"
        :class="[
          device?.status === 'ONLINE'
            ? 'bg-gradient-to-br from-green-500/15 via-emerald-500/8 to-teal-500/5 border-green-400/40 shadow-xl shadow-green-500/10'
            : device?.status === 'ERROR'
            ? 'bg-gradient-to-br from-red-500/15 via-rose-500/8 to-orange-500/5 border-red-400/40 shadow-xl shadow-red-500/10'
            : 'bg-gradient-to-br from-surface via-surface/80 to-bg border-border shadow-md'
        ]"
      >
        <!-- Bg decoration -->
        <div class="absolute -right-16 -top-16 w-64 h-64 rounded-full blur-3xl pointer-events-none"
             :class="device?.status === 'ONLINE' ? 'bg-green-500/10' : device?.status === 'ERROR' ? 'bg-red-500/10' : 'bg-primary/5'" />
        <div class="absolute -left-8 -bottom-8 w-40 h-40 rounded-full blur-2xl pointer-events-none"
             :class="device?.status === 'ONLINE' ? 'bg-emerald-400/8' : 'bg-primary/3'" />

        <div class="relative flex flex-col md:flex-row md:items-center gap-6">
          <!-- Status icon -->
          <div class="relative shrink-0">
            <div v-if="device?.status === 'ONLINE'"
                 class="absolute inset-0 rounded-2xl bg-green-500/30 blur-lg animate-pulse" />
            <div class="relative flex items-center justify-center w-20 h-20 rounded-2xl shadow-xl"
                 :class="[
                   device?.status === 'ONLINE' ? 'bg-gradient-to-br from-green-400 to-emerald-600' :
                   device?.status === 'ERROR' ? 'bg-gradient-to-br from-red-400 to-rose-600' :
                   'bg-gradient-to-br from-gray-400 to-gray-600'
                 ]">
              <Wifi v-if="device?.status === 'ONLINE'" class="w-10 h-10 text-white" />
              <AlertCircle v-else-if="device?.status === 'ERROR'" class="w-10 h-10 text-white" />
              <WifiOff v-else class="w-10 h-10 text-white" />
            </div>
          </div>

          <!-- Device info -->
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span
                class="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border"
                :class="[
                  device?.status === 'ONLINE' ? 'bg-green-500/20 border-green-400/40 text-green-700 dark:text-green-400' :
                  device?.status === 'ERROR' ? 'bg-red-500/20 border-red-400/40 text-red-700 dark:text-red-400' :
                  'bg-gray-500/20 border-gray-400/30 text-gray-600 dark:text-gray-400'
                ]"
              >
                <span class="inline-flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full"
                        :class="device?.status === 'ONLINE' ? 'bg-green-500 animate-pulse' : device?.status === 'ERROR' ? 'bg-red-500' : 'bg-gray-500'" />
                  {{ device?.status }}
                </span>
              </span>
              <span v-if="device?.type" class="px-2.5 py-1 rounded-full text-xs font-semibold bg-surface/60 border border-border/50 text-text-secondary">
                {{ device.type }}
              </span>
            </div>
            <h1 class="text-2xl font-black text-text mb-1">{{ device?.name }}</h1>
            <div class="flex flex-wrap items-center gap-4 text-sm text-text-secondary">
              <span v-if="device?.location" class="flex items-center gap-1.5">
                <MapPin :size="13" />
                {{ device.location }}
              </span>
              <span class="flex items-center gap-1.5">
                <Clock :size="13" />
                {{ device?.lastSeenAt ? formatDistanceToNow(new Date(device.lastSeenAt), { addSuffix: true }) : 'Never' }}
              </span>
              <span v-if="Object.keys(historyData).length" class="flex items-center gap-1.5">
                <BarChart2 :size="13" />
                {{ Object.keys(historyData).length }} sensor{{ Object.keys(historyData).length > 1 ? 's' : '' }}
              </span>
            </div>
          </div>

          <!-- Live sensors summary -->  
          <div v-if="displaySensors.length" class="hidden lg:flex flex-col items-end gap-1 shrink-0">
            <p class="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-1">Live Readings</p>
            <div class="flex flex-wrap justify-end gap-2">
              <div
                v-for="s in displaySensors.slice(0, 4)"
                :key="s.type"
                class="flex flex-col items-center px-3 py-1.5 rounded-xl bg-surface/50 border border-border/50 backdrop-blur-sm"
              >
                <span class="text-[10px] font-bold text-text-muted uppercase">{{ getSensorLabel(s.type) }}</span>
                <span class="text-base font-black text-text tabular-nums">{{ s.value?.toFixed(1) }}<span class="text-xs font-normal ml-0.5">{{ s.unit }}</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Main content: two-column on xl ── -->
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">

        <!-- LEFT: Sensor Cards -->
        <div class="xl:col-span-1 space-y-4">
          <h2 class="text-xs font-bold text-text-muted uppercase tracking-widest flex items-center gap-2">
            <Zap :size="14" class="text-primary" /> Live Sensor Readings
          </h2>
          <div class="grid gap-3 grid-cols-2">
          <div
            v-for="sensor in displaySensors"
            :key="sensor.type"
            class="relative overflow-hidden rounded-2xl border-2 transition-all duration-300 group cursor-pointer hover:scale-[1.02] hover:shadow-xl"
            :class="
              selectedSensor === sensor.type
                ? 'border-primary/60 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent shadow-lg shadow-primary/20'
                : device?.status === 'ONLINE'
                ? 'border-border bg-gradient-to-br from-surface via-surface/80 to-surface/50 hover:border-primary/40'
                : 'border-border/50 bg-gradient-to-br from-surface/50 via-surface/30 to-surface/20'
            "
            @click="selectedSensor = sensor.type"
          >
            <!-- Sparkline Chart Background -->
            <svg 
              class="absolute bottom-0 right-0 w-3/4 h-2/3 transition-opacity duration-300"
              :class="device?.status === 'ONLINE' ? 'opacity-15 group-hover:opacity-25' : 'opacity-8'"
              viewBox="0 0 100 30"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient :id="`gradient-${sensor.type}`" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" :stop-color="device?.status === 'ONLINE' ? 'rgb(59, 130, 246)' : 'rgb(156, 163, 175)'" stop-opacity="0.3"/>
                  <stop offset="100%" :stop-color="device?.status === 'ONLINE' ? 'rgb(59, 130, 246)' : 'rgb(156, 163, 175)'" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <path
                :d="generateSparklineSvgPath(getSparklinePath(sensor.type))"
                fill="none"
                :stroke="device?.status === 'ONLINE' ? 'rgb(59, 130, 246)' : 'rgb(156, 163, 175)'"
                stroke-width="1.5"
                class="transition-all duration-300"
              />
              <path
                :d="generateSparklineSvgPath(getSparklinePath(sensor.type)) + ' L 100,30 L 0,30 Z'"
                :fill="`url(#gradient-${sensor.type})`"
              />
            </svg>

            <div class="relative p-5">
              <!-- Header with icon and view chart button -->
              <div class="flex items-start justify-between mb-3">
                <div
                  class="flex items-center justify-center w-11 h-11 rounded-xl transition-all duration-300 shadow-lg"
                  :class="
                    device?.status === 'ONLINE'
                      ? 'bg-gradient-to-br from-primary to-primary-dark text-white group-hover:scale-110 group-hover:shadow-primary/50'
                      : 'bg-gradient-to-br from-gray-400 to-gray-500 text-white'
                  "
                >
                  <component :is="getSensorIcon(sensor.type)" class="w-5 h-5" />
                </div>
                
                <!-- Trend badge -->
                <div 
                  v-if="device?.status === 'ONLINE'"
                  class="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold backdrop-blur-sm border shadow-sm"
                  :class="{
                    'bg-green-500/20 border-green-400/40 text-green-700 dark:text-green-400': getSensorTrend(sensor.type).direction === 'up',
                    'bg-red-500/20 border-red-400/40 text-red-700 dark:text-red-400': getSensorTrend(sensor.type).direction === 'down',
                    'bg-gray-500/20 border-gray-400/30 text-gray-700 dark:text-gray-400': getSensorTrend(sensor.type).direction === 'stable'
                  }"
                >
                  <TrendingUp v-if="getSensorTrend(sensor.type).direction === 'up'" :size="12" />
                  <TrendingDown v-else-if="getSensorTrend(sensor.type).direction === 'down'" :size="12" />
                  <Minus v-else :size="12" />
                </div>
              </div>

              <!-- Sensor label -->
              <p class="text-xs font-bold text-text/60 uppercase tracking-wider mb-2">
                {{ getSensorLabel(sensor.type) }}
              </p>
              
              <!-- Value display -->
              <div class="flex items-baseline gap-2 mb-2">
                <span class="text-3xl font-black text-text tabular-nums">
                  {{ sensor.value !== null && sensor.value !== undefined ? sensor.value.toFixed(1) : '--' }}
                </span>
                <span class="text-base text-text/70 font-semibold">{{ sensor.unit }}</span>
              </div>

              <!-- Click hint -->
              <div class="text-[10px] text-primary font-semibold opacity-0 group-hover:opacity-100 transition-opacity mt-1">
                View chart →
              </div>
            </div>

            <!-- Selected ring -->
            <div v-if="selectedSensor === sensor.type"
                 class="absolute inset-0 rounded-2xl ring-2 ring-primary/70 pointer-events-none" />
          </div>
          </div>
        </div>
        <!-- END LEFT column -->

        <!-- RIGHT: Chart + table -->
        <div class="xl:col-span-2 space-y-5">

        <!-- Chart Section -->
        <div v-if="selectedSensor" class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-xs font-bold text-text-muted uppercase tracking-widest flex items-center gap-2">
              <BarChart2 :size="14" class="text-primary" />
              {{ getSensorLabel(selectedSensor) }} History
            </h2>
            <div class="flex items-center gap-1.5 bg-surface rounded-xl p-1 border border-border/50">
              <button
                v-for="range in ['1h', '6h', '24h', '7d'] as const"
                :key="range"
                class="px-3 py-1 text-xs font-bold rounded-lg transition-all"
                :class="timeRange === range ? 'bg-primary text-white shadow-sm' : 'text-text-secondary hover:text-text'"
                @click="timeRange = range"
              >
                {{ range }}
              </button>
            </div>
          </div>

          <!-- Chart -->
          <div class="relative rounded-2xl border border-border bg-gradient-to-br from-surface to-surface/80 p-5 shadow-sm">
            <LineChart
              v-if="filteredHistoryData.length"
              :data="filteredHistoryData"
              :sensorType="getSensorLabel(selectedSensor)"
              :height="300"
            />
            <div v-else class="flex flex-col items-center justify-center py-16 text-text-secondary">
              <BarChart2 class="w-12 h-12 mb-3 opacity-20" />
              <p class="text-sm font-semibold">No data for selected time range</p>
              <p class="text-xs mt-1 opacity-70">Try expanding the time window</p>
            </div>
            <p v-if="filteredHistoryData.length" class="text-[10px] text-text-muted mt-2 text-right">
              {{ filteredHistoryData.length }} data points
            </p>
          </div>
        </div>

        <!-- Placeholder when no sensor selected -->
        <div v-else class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface/40 py-20 text-text-secondary">
          <Cpu class="w-12 h-12 mb-3 opacity-20" />
          <p class="text-sm font-semibold">Select a sensor to view chart</p>
        </div>

        <!-- Stats grid (inside right column) -->
        <div v-if="selectedSensor" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="relative overflow-hidden rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500/10 to-blue-500/5 p-4 group hover:shadow-md transition-all">
            <div class="absolute top-0 right-0 w-12 h-12 bg-blue-500/10 rounded-full blur-2xl" />
            <p class="text-[10px] font-bold text-blue-500/70 uppercase tracking-widest mb-1">Minimum</p>
            <p class="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums">{{ sensorStats.min.toFixed(1) }}</p>
          </div>
          <div class="relative overflow-hidden rounded-xl border border-red-400/20 bg-gradient-to-br from-red-500/10 to-red-500/5 p-4 group hover:shadow-md transition-all">
            <div class="absolute top-0 right-0 w-12 h-12 bg-red-500/10 rounded-full blur-2xl" />
            <p class="text-[10px] font-bold text-red-500/70 uppercase tracking-widest mb-1">Maximum</p>
            <p class="text-2xl font-black text-red-600 dark:text-red-400 tabular-nums">{{ sensorStats.max.toFixed(1) }}</p>
          </div>
          <div class="relative overflow-hidden rounded-xl border border-green-400/20 bg-gradient-to-br from-green-500/10 to-green-500/5 p-4 group hover:shadow-md transition-all">
            <div class="absolute top-0 right-0 w-12 h-12 bg-green-500/10 rounded-full blur-2xl" />
            <p class="text-[10px] font-bold text-green-500/70 uppercase tracking-widest mb-1">Average</p>
            <p class="text-2xl font-black text-green-600 dark:text-green-400 tabular-nums">{{ sensorStats.avg.toFixed(1) }}</p>
          </div>
          <div class="relative overflow-hidden rounded-xl border border-purple-400/20 bg-gradient-to-br from-purple-500/10 to-purple-500/5 p-4 group hover:shadow-md transition-all">
            <div class="absolute top-0 right-0 w-12 h-12 bg-purple-500/10 rounded-full blur-2xl" />
            <p class="text-[10px] font-bold text-purple-500/70 uppercase tracking-widest mb-1">Trend</p>
            <p class="text-2xl font-black tabular-nums flex items-center gap-1"
               :class="sensorStats.trend > 0 ? 'text-green-600 dark:text-green-400' : sensorStats.trend < 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-400'">
              <TrendingUp v-if="sensorStats.trend > 0" :size="18" />
              <TrendingDown v-else-if="sensorStats.trend < 0" :size="18" />
              <Minus v-else :size="18" />
              {{ Math.abs(sensorStats.trend).toFixed(1) }}%
            </p>
          </div>
        </div>

        </div>
        <!-- END RIGHT column -->
      </div>
      <!-- END two-column grid -->

      <!-- ── History Table — Pivot layout (full width) ── -->
      <div v-if="tableColumns.length" class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-xs font-bold text-text-muted uppercase tracking-widest flex items-center gap-2">
            <Filter :size="14" class="text-primary" /> Recent Data Points
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
              {{ tableColumns.length }} sensor{{ tableColumns.length > 1 ? 's' : '' }}
            </span>
          </h2>
          <!-- Date filter + export -->
          <div class="flex flex-wrap items-center gap-2">
            <div class="flex items-center gap-1 bg-surface border border-border/50 rounded-xl p-1">
              <button
                v-for="opt in [{ v: 'all', l: 'All' }, { v: 'today', l: 'Today' }, { v: 'yesterday', l: 'Yesterday' }, { v: '7d', l: '7 Days' }]"
                :key="opt.v"
                class="px-2.5 py-1 text-xs font-semibold rounded-lg transition-all"
                :class="tableFilterDate === opt.v ? 'bg-primary text-white shadow-sm' : 'text-text-secondary hover:text-text'"
                @click="tableFilterDate = opt.v as any"
              >
                {{ opt.l }}
              </button>
            </div>
            <AppButton variant="ghost" size="sm">
              <Download :size="14" />
              Export
            </AppButton>
          </div>
        </div>

        <div class="rounded-2xl border border-border bg-surface overflow-hidden shadow-sm">
          <!-- Sticky column headers — one per sensor + timestamp -->
          <div
            class="sticky top-0 z-10 grid px-5 py-3 border-b border-border bg-bg/90 backdrop-blur-sm"
            :style="`grid-template-columns: 1.8fr repeat(${tableColumns.length}, 1fr)`"
          >
            <div class="flex items-center gap-1.5">
              <Clock :size="11" class="text-text-muted" />
              <span class="text-[10px] font-bold text-text-muted uppercase tracking-widest">Timestamp</span>
            </div>
            <div v-for="col in tableColumns" :key="col" class="flex flex-col gap-0.5">
              <span class="text-[10px] font-bold text-text uppercase tracking-wide">{{ getSensorLabel(col) }}</span>
              <span class="text-[9px] text-text-muted font-medium">{{ getSensorUnit(col) || '—' }}</span>
            </div>
          </div>

          <!-- Scrollable rows -->
          <div class="max-h-[420px] overflow-y-auto overflow-x-auto divide-y divide-border/40">
            <div
              v-if="pivotTableData.length === 0"
              class="py-12 text-center text-sm text-text-secondary"
            >
              No records match the current filters
            </div>
            <div
              v-for="(row, i) in pivotTableData"
              :key="i"
              class="grid px-5 py-2.5 transition-colors hover:bg-primary/5 cursor-default"
              :class="i % 2 !== 0 ? 'bg-bg/30' : ''"
              :style="`grid-template-columns: 1.8fr repeat(${tableColumns.length}, 1fr)`"
            >
              <!-- Timestamp -->
              <span class="text-xs text-text-secondary font-medium whitespace-nowrap pr-3">
                {{ new Date(row.timestamp).toLocaleString() }}
              </span>
              <!-- One cell per sensor column -->
              <span
                v-for="col in tableColumns"
                :key="col"
                class="text-sm font-black tabular-nums"
                :class="row.values[col] != null ? 'text-text' : 'text-text-muted/40'"
              >
                {{ row.values[col] != null ? (row.values[col] as number).toFixed(2) : '—' }}
              </span>
            </div>
          </div>

          <!-- Footer -->
          <div class="px-5 py-2.5 border-t border-border/50 bg-bg/40 flex items-center justify-between text-[10px] text-text-muted">
            <span>{{ pivotTableData.length }} rows</span>
            <span v-if="pivotTableData.length >= 200" class="text-primary/70">Showing latest 200</span>
          </div>
        </div>
      </div>

    </template>
  </div>
</template>
