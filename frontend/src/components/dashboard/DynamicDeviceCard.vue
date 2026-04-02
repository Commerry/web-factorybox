<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Wifi, WifiOff, AlertCircle, Clock, Cpu, TrendingUp, TrendingDown, Minus } from 'lucide-vue-next'
import { useDeviceStore } from '@/stores/device.store'
import type { Device } from '@/types'
import { formatDistanceToNow } from 'date-fns'

const props = defineProps<{ device: Device; featured?: boolean }>()

const deviceStore = useDeviceStore()

// Generate mock trend data for mini sparkline (would be real historical data in production)
const generateTrendData = () => {
  return Array.from({ length: 20 }, () => 20 + Math.random() * 60)
}

const trendData = computed(() => generateTrendData())

// Calculate trend direction
const trendDirection = computed(() => {
  const data = trendData.value
  const recent = data.slice(-5).reduce((a, b) => a + b, 0) / 5
  const previous = data.slice(-10, -5).reduce((a, b) => a + b, 0) / 5
  const change = ((recent - previous) / previous) * 100
  
  if (change > 2) return { direction: 'up', change: Math.abs(change) }
  if (change < -2) return { direction: 'down', change: Math.abs(change) }
  return { direction: 'stable', change: 0 }
})

// SVG sparkline path
const sparklinePath = computed(() => {
  const data = trendData.value
  const width = 100
  const height = 30
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1

  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * width
    const y = height - ((value - min) / range) * height
    return `${x},${y}`
  })

  return `M ${points.join(' L ')}`
})

// Get live sensors or latest sensor data
const liveSensors = computed(() => deviceStore.getLiveSensors(props.device.id))

const displaySensors = computed(() => {
  if (liveSensors.value.length) {
    return liveSensors.value.map(s => ({
      type: s.type,
      value: s.value,
      unit: s.unit || '',
    }))
  }
  
  // Group by sensor type and get latest value for each
  const grouped = new Map()
  props.device.sensorData?.forEach(s => {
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

const isOnline = computed(() => props.device.status === 'ONLINE')
const isError = computed(() => props.device.status === 'ERROR')

const lastSeenText = computed(() => {
  if (!props.device.lastSeenAt) return 'Never connected'
  const diffMs = Date.now() - new Date(props.device.lastSeenAt).getTime()
  const minutes = Math.floor(diffMs / 60000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (days > 0) return `${days}d ${hours % 24}h ago`
  if (hours > 0) return `${hours}h ${minutes % 60}m ago`
  return `${minutes}m ago`
})

const getSensorLabel = (type: string) => {
  const labels: Record<string, string> = {
    temperature: 'TEMPERATURE',
    humidity: 'HUMIDITY',
    pressure: 'PRESSURE',
    altitude: 'ALTITUDE',
    light: 'LIGHT',
    motion: 'MOTION',
    distance: 'DISTANCE',
    co2: 'CO2',
    tvoc: 'TVOC',
    pm25: 'PM2.5',
    pm10: 'PM10',
  }
  return labels[type.toLowerCase()] || type.toUpperCase()
}

const formatValue = (value: number, unit: string) => {
  // Handle null/undefined
  if (value === null || value === undefined) return '--'
  
  // Format based on unit
  if (unit === '%') return value.toFixed(1)
  if (unit === '°C' || unit === '°F') return value.toFixed(1)
  if (unit === 'hPa' || unit === 'Pa') return value.toFixed(0)
  if (unit === 'ppm' || unit === 'ppb') return value.toFixed(0)
  
  // Default: 1 decimal place
  return value.toFixed(1)
}
</script>

<template>
  <RouterLink :to="`/devices/${device.id}`" class="block group h-full">

    <!-- ══════════════════════════════════════════════ -->
    <!--  FEATURED VARIANT — wide horizontal card       -->
    <!-- ══════════════════════════════════════════════ -->
    <div
      v-if="featured"
      class="relative rounded-2xl overflow-hidden border-2 transition-all duration-300 h-full hover:-translate-y-1"
      :class="[
        isOnline
          ? 'from-green-500/10 via-emerald-500/5 to-teal-500/10 bg-gradient-to-br border-green-500/30 hover:border-green-400/60 hover:shadow-2xl hover:shadow-green-500/20'
          : isError
          ? 'from-red-500/10 via-rose-500/5 to-orange-500/10 bg-gradient-to-br border-red-500/30 hover:border-red-400/60 hover:shadow-2xl hover:shadow-red-500/20'
          : 'bg-gradient-to-br from-surface via-surface/80 to-surface/60 border-border hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/10'
      ]"
    >
      <!-- Accent bar -->
      <div class="absolute top-0 left-0 right-0 h-1.5 shadow-lg"
           :class="[
             isOnline ? 'bg-gradient-to-r from-green-400 via-emerald-500 to-teal-400' :
             isError ? 'bg-gradient-to-r from-red-400 via-rose-500 to-orange-400' :
             'bg-gradient-to-r from-gray-400 via-gray-500 to-gray-400'
           ]"
      />

      <!-- Hover glow -->
      <div v-if="isOnline"
           class="absolute -inset-1 bg-gradient-to-r from-green-500/0 via-green-500/20 to-green-500/0 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10"
      />

      <!-- Shine sweep -->
      <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none" />

      <div class="relative flex flex-col md:flex-row h-full">
        
        <!-- LEFT — device identity + status + sparkline -->
        <div class="md:w-2/5 p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-border/40">
          <!-- Header -->
          <div class="flex items-start justify-between gap-3 mb-4">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                <span
                  class="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
                  :class="[
                    isOnline ? 'bg-green-500/15 text-green-600 dark:text-green-400' :
                    isError ? 'bg-red-500/15 text-red-600 dark:text-red-400' :
                    'bg-gray-500/15 text-gray-500'
                  ]"
                >
                  {{ device.status }}
                </span>
                <span v-if="isOnline" class="relative flex h-2 w-2">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span class="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                </span>
              </div>
              <h3 class="text-xl font-black text-text group-hover:text-primary transition-colors truncate leading-tight">
                {{ device.name }}
              </h3>
              <p v-if="device.location" class="text-xs text-text-secondary mt-1 flex items-center gap-1">
                <span class="w-1 h-1 rounded-full"
                      :class="isOnline ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-gray-500'" />
                {{ device.location }}
              </p>
            </div>

            <!-- Large status icon -->
            <div class="relative shrink-0">
              <div class="absolute inset-0 rounded-full blur-md animate-pulse"
                   :class="[isOnline ? 'bg-green-500/40' : isError ? 'bg-red-500/40' : 'bg-gray-500/20']" />
              <div class="relative flex items-center justify-center w-14 h-14 rounded-2xl backdrop-blur-sm border-2 shadow-lg"
                   :class="[
                     isOnline ? 'bg-green-500/20 border-green-400/50' :
                     isError ? 'bg-red-500/20 border-red-400/50' :
                     'bg-gray-500/10 border-gray-400/30'
                   ]">
                <Wifi v-if="isOnline" class="w-6 h-6 text-green-400" />
                <AlertCircle v-else-if="isError" class="w-6 h-6 text-red-400" />
                <WifiOff v-else class="w-6 h-6 text-gray-400" />
              </div>
            </div>
          </div>

          <!-- Primary value + sparkline chart -->
          <div class="relative overflow-hidden rounded-2xl bg-surface/40 backdrop-blur-sm border border-border/50 p-4">
            <!-- Sparkline bg -->
            <svg class="absolute inset-0 w-full h-full opacity-20 group-hover:opacity-40 transition-opacity duration-300"
                 viewBox="0 0 100 40" preserveAspectRatio="none">
              <defs>
                <linearGradient id="featGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" :stop-color="isOnline ? 'rgb(34,197,94)' : 'rgb(156,163,175)'" stop-opacity="0.5"/>
                  <stop offset="100%" :stop-color="isOnline ? 'rgb(34,197,94)' : 'rgb(156,163,175)'" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <path :d="sparklinePath" fill="none"
                    :stroke="isOnline ? 'rgb(34,197,94)' : 'rgb(156,163,175)'"
                    stroke-width="2" />
              <path :d="sparklinePath + ' L 100,40 L 0,40 Z'" fill="url(#featGrad)" />
            </svg>

            <div class="relative flex items-end justify-between">
              <div>
                <p class="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-0.5">
                  {{ displaySensors[0] ? getSensorLabel(displaySensors[0].type) : 'Activity' }}
                </p>
                <div class="flex items-baseline gap-2">
                  <span class="text-4xl font-black text-text tabular-nums leading-none">
                    {{ displaySensors[0] ? formatValue(displaySensors[0].value, displaySensors[0].unit) : '--' }}
                  </span>
                  <span class="text-base font-bold text-text-secondary">
                    {{ displaySensors[0]?.unit ?? '' }}
                  </span>
                </div>
              </div>

              <!-- Trend badge -->
              <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border shadow-lg backdrop-blur-sm"
                   :class="{
                     'bg-green-500/20 border-green-400/40 text-green-600 dark:text-green-400': trendDirection.direction === 'up',
                     'bg-red-500/20 border-red-400/40 text-red-600 dark:text-red-400': trendDirection.direction === 'down',
                     'bg-gray-500/20 border-gray-400/30 text-gray-500': trendDirection.direction === 'stable'
                   }">
                <TrendingUp v-if="trendDirection.direction === 'up'" :size="14" />
                <TrendingDown v-else-if="trendDirection.direction === 'down'" :size="14" />
                <Minus v-else :size="14" />
                <span>{{ trendDirection.change > 0 ? trendDirection.change.toFixed(1)+'%' : 'Stable' }}</span>
              </div>
            </div>
          </div>

          <!-- Last seen footer -->
          <div class="flex items-center gap-2 mt-4">
            <Clock class="w-3.5 h-3.5 text-text-muted" />
            <span class="text-xs text-text-secondary font-medium">{{ lastSeenText }}</span>
          </div>
        </div>

        <!-- RIGHT — all sensor values grid -->
        <div class="md:flex-1 p-6 flex flex-col justify-center">
          <p class="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-4">
            All Sensors ({{ displaySensors.length }})
          </p>

          <div
            v-if="displaySensors.length > 1"
            class="grid gap-3"
            :class="[
              displaySensors.length <= 2 ? 'grid-cols-2' :
              displaySensors.length <= 4 ? 'grid-cols-2' :
              'grid-cols-3'
            ]"
          >
            <div
              v-for="(sensor, idx) in displaySensors.slice(1, 9)"
              :key="sensor.type"
              class="relative bg-bg/60 rounded-xl px-3 py-2.5 border border-border/50 hover:border-primary/40 transition-all duration-200 overflow-hidden group/s"
            >
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover/s:opacity-100 transition-opacity duration-200" />
              <div class="relative">
                <p class="text-[9px] font-bold text-text-muted uppercase tracking-wide mb-1">
                  {{ getSensorLabel(sensor.type) }}
                </p>
                <div class="flex items-baseline gap-1">
                  <span class="text-xl font-black text-text tabular-nums group-hover/s:text-primary transition-colors">
                    {{ formatValue(sensor.value, sensor.unit) }}
                  </span>
                  <span class="text-xs font-semibold text-text-secondary">{{ sensor.unit }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- No extra sensors -->
          <div v-else-if="!displaySensors.length" class="text-center py-6">
            <Cpu class="w-8 h-8 text-text/20 mx-auto mb-2" />
            <p class="text-xs text-text-secondary">No sensor data</p>
          </div>

          <!-- Device type tag -->
          <div class="mt-4 flex items-center gap-2">
            <span class="px-2.5 py-1 rounded-lg bg-surface/50 border border-border/50 text-[10px] font-bold uppercase tracking-wider text-text-muted">
              {{ device.type || 'Generic' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════ -->
    <!--  NORMAL VARIANT — compact vertical card        -->
    <!-- ══════════════════════════════════════════════ -->
    <div
      v-else
      class="relative rounded-2xl bg-gradient-to-br overflow-hidden border-2 transition-all duration-300 hover:scale-[1.02] hover:-translate-y-1 h-full"
      :class="[
        isOnline
          ? 'from-green-500/10 via-emerald-500/5 to-teal-500/10 border-green-500/30 hover:border-green-400/60 hover:shadow-xl hover:shadow-green-500/20'
          : isError
          ? 'from-red-500/10 via-rose-500/5 to-orange-500/10 border-red-500/30 hover:border-red-400/60 hover:shadow-xl hover:shadow-red-500/20'
          : 'from-surface via-surface/80 to-surface/60 border-border hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10'
      ]"
    >
      <!-- Gradient overlay on hover -->
      <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
           :class="[
             isOnline ? 'bg-gradient-to-br from-green-400/10 via-transparent to-emerald-400/10' :
             isError ? 'bg-gradient-to-br from-red-400/10 via-transparent to-rose-400/10' :
             'bg-gradient-to-br from-primary/5 via-transparent to-primary/10'
           ]"
      />
      <!-- Accent bar -->
      <div class="absolute top-0 left-0 right-0 h-1.5 shadow-lg"
           :class="[
             isOnline ? 'bg-gradient-to-r from-green-400 via-emerald-500 to-teal-400' :
             isError ? 'bg-gradient-to-r from-red-400 via-rose-500 to-orange-400' :
             'bg-gradient-to-r from-gray-400 via-gray-500 to-gray-400'
           ]"
      />
      <!-- Glow -->
      <div v-if="isOnline"
           class="absolute -inset-1 bg-gradient-to-r from-green-500/0 via-green-500/30 to-green-500/0 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10"
      />

      <div class="relative p-6">
        <!-- Header -->
        <div class="flex items-start justify-between gap-3 mb-5">
          <div class="flex-1 min-w-0">
            <h3 class="text-lg font-bold text-text truncate group-hover:text-primary transition-colors">
              {{ device.name }}
            </h3>
            <p v-if="device.location" class="text-sm text-text-secondary mt-1 truncate flex items-center gap-1.5">
              <span class="w-1 h-1 rounded-full" :class="isOnline ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-gray-500'" />
              {{ device.location }}
            </p>
          </div>
          <div class="relative shrink-0">
            <div class="absolute inset-0 rounded-full blur-md"
                 :class="[isOnline ? 'bg-green-500/40 animate-pulse' : isError ? 'bg-red-500/40 animate-pulse' : 'bg-gray-500/20']"
            />
            <div class="relative flex items-center justify-center w-12 h-12 rounded-full backdrop-blur-sm border-2"
                 :class="[
                   isOnline ? 'bg-green-500/20 border-green-400/50' :
                   isError ? 'bg-red-500/20 border-red-400/50' :
                   'bg-gray-500/10 border-gray-400/30'
                 ]">
              <Wifi v-if="isOnline" class="w-5 h-5 text-green-400" />
              <AlertCircle v-else-if="isError" class="w-5 h-5 text-red-400" />
              <WifiOff v-else class="w-5 h-5 text-gray-400" />
            </div>
          </div>
        </div>

        <!-- Mini Sparkline with primary value -->
        <div v-if="displaySensors.length && isOnline"
             class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-surface/60 to-surface/30 backdrop-blur-sm border border-border/50 p-4 mb-5 group-hover:border-primary/30 transition-all duration-300">
          <svg class="absolute bottom-0 right-0 w-full h-full opacity-10 group-hover:opacity-20 transition-opacity duration-300"
               viewBox="0 0 100 30" preserveAspectRatio="none">
            <defs>
              <linearGradient id="sparkGradient2" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" :stop-color="isOnline ? 'rgb(34,197,94)' : 'rgb(156,163,175)'" stop-opacity="0.5"/>
                <stop offset="100%" :stop-color="isOnline ? 'rgb(34,197,94)' : 'rgb(156,163,175)'" stop-opacity="0"/>
              </linearGradient>
            </defs>
            <path :d="sparklinePath" fill="none" :stroke="isOnline ? 'rgb(34,197,94)' : 'rgb(156,163,175)'" stroke-width="2" />
            <path :d="sparklinePath + ' L 100,30 L 0,30 Z'" fill="url(#sparkGradient2)" />
          </svg>
          <div class="relative flex items-center justify-between">
            <div>
              <span class="text-xs font-semibold text-text-muted uppercase tracking-wide block mb-1">Activity Trend</span>
              <div class="flex items-baseline gap-2">
                <span class="text-2xl font-black text-text tabular-nums">
                  {{ displaySensors[0] ? formatValue(displaySensors[0].value, displaySensors[0].unit) : '--' }}
                </span>
                <span class="text-sm font-semibold text-text-secondary">{{ displaySensors[0]?.unit || '' }}</span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-sm border shadow-lg"
                 :class="{
                   'bg-green-500/20 border-green-400/40 text-green-600 dark:text-green-400': trendDirection.direction === 'up',
                   'bg-red-500/20 border-red-400/40 text-red-600 dark:text-red-400': trendDirection.direction === 'down',
                   'bg-gray-500/20 border-gray-400/30 text-gray-600 dark:text-gray-400': trendDirection.direction === 'stable'
                 }">
              <TrendingUp v-if="trendDirection.direction === 'up'" :size="16" class="animate-pulse" />
              <TrendingDown v-else-if="trendDirection.direction === 'down'" :size="16" class="animate-pulse" />
              <Minus v-else :size="16" />
              <span>{{ trendDirection.change > 0 ? trendDirection.change.toFixed(1)+'%' : 'Stable' }}</span>
            </div>
          </div>
        </div>

        <!-- Sensor grid -->
        <div v-if="displaySensors.length" class="grid gap-2 mb-5"
             :class="[
               displaySensors.length <= 2 ? 'grid-cols-2' :
               displaySensors.length <= 4 ? 'grid-cols-2' :
               'grid-cols-3'
             ]">
          <div v-for="sensor in displaySensors.slice(0, 6)" :key="sensor.type"
               class="relative bg-bg/80 rounded-xl p-2.5 border border-border/50 hover:border-primary/40 transition-all duration-200 overflow-hidden group/s">
            <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover/s:opacity-100 transition-opacity" />
            <div class="relative">
              <span class="text-[9px] font-bold text-text-secondary uppercase tracking-wide block mb-1">
                {{ getSensorLabel(sensor.type) }}
              </span>
              <div class="flex items-baseline gap-1">
                <span class="text-lg font-black text-text tabular-nums group-hover/s:text-primary transition-colors">
                  {{ formatValue(sensor.value, sensor.unit) }}
                </span>
                <span class="text-[11px] font-semibold text-text-secondary">{{ sensor.unit }}</span>
              </div>
              <div v-if="isOnline" class="absolute top-0 right-0">
                <span class="relative flex h-1.5 w-1.5">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500" />
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- No data -->
        <div v-else class="bg-bg/50 rounded-xl p-6 text-center border border-dashed border-border/50 mb-5">
          <Cpu class="w-8 h-8 text-text/20 mx-auto mb-2" />
          <p class="text-xs text-text-secondary font-medium">No sensor data</p>
        </div>

        <!-- Footer -->
        <div class="pt-4 border-t border-border/50 flex items-center justify-between">
          <div class="flex items-center gap-1.5">
            <Clock class="w-3.5 h-3.5 text-text-secondary" />
            <span class="text-xs text-text-secondary font-medium">{{ lastSeenText }}</span>
          </div>
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm border"
               :class="[
                 isOnline ? 'bg-green-500/10 border-green-400/30 text-green-600 dark:text-green-400' :
                 isError ? 'bg-red-500/10 border-red-400/30 text-red-600 dark:text-red-400' :
                 'bg-gray-500/10 border-gray-400/20 text-gray-600 dark:text-gray-400'
               ]">
            <span class="relative flex h-1.5 w-1.5">
              <span v-if="isOnline" class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span class="relative inline-flex rounded-full h-1.5 w-1.5"
                    :class="[isOnline ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-gray-500']" />
            </span>
            {{ device.status }}
          </div>
        </div>
      </div>
    </div>

  </RouterLink>
</template>
