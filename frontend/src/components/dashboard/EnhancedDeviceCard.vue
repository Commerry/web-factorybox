<script setup lang="ts">
import { computed } from 'vue'
import {
  Activity, Wifi, WifiOff, Heart, Signal, MapPin, Cpu,
  TrendingUp, TrendingDown, Minus, AlertTriangle, Clock,
  Thermometer, Droplets, Wind, Gauge
} from 'lucide-vue-next'
import { useDeviceStore } from '@/stores/device.store'

interface Props {
  device: any
  isFavorite?: boolean
  isHovered?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isFavorite: false,
  isHovered: false
})

const emit = defineEmits<{
  toggleFavorite: [deviceId: string]
}>()

const deviceStore = useDeviceStore()

// Generate mock trend data for mini chart
const trendData = computed(() => {
  return Array.from({ length: 20 }, () => 20 + Math.random() * 60)
})

const deviceHealth = computed(() => {
  if (props.device.status !== 'ONLINE') return 30
  const hoursAgo = props.device.lastSeenAt 
    ? (Date.now() - new Date(props.device.lastSeenAt).getTime()) / (1000 * 60 * 60)
    : 999
  if (hoursAgo < 0.1) return 100
  if (hoursAgo < 1) return 90
  if (hoursAgo < 24) return 70
  return 50
})

const signalStrength = computed(() => {
  return props.device.status === 'ONLINE' ? Math.floor(Math.random() * 40) + 60 : 0
})

const trendDirection = computed(() => {
  const recent = trendData.value.slice(-5).reduce((a, b) => a + b, 0) / 5
  const previous = trendData.value.slice(-10, -5).reduce((a, b) => a + b, 0) / 5
  const change = ((recent - previous) / previous) * 100
  
  if (change > 2) return { direction: 'up', change: Math.abs(change) }
  if (change < -2) return { direction: 'down', change: Math.abs(change) }
  return { direction: 'stable', change: 0 }
})

// SVG path for mini sparkline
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

const getSensorIcon = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'temperature': return Thermometer
    case 'humidity': return Droplets
    case 'pressure': return Gauge
    case 'wind': return Wind
    default: return Activity
  }
}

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
  props.device.sensorData?.forEach((s: any) => {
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

const primarySensor = computed(() => {
  return displaySensors.value.length > 0 ? displaySensors.value[0] : null
})

const isOnline = computed(() => props.device.status === 'ONLINE')

const formatValue = (value: any, unit: string) => {
  const num = typeof value === 'number' ? value : parseFloat(value)
  if (isNaN(num)) return '--'
  return num.toFixed(1)
}

function handleFavoriteClick(e: Event) {
  e.preventDefault()
  e.stopPropagation()
  emit('toggleFavorite', props.device.id)
}
</script>

<template>
  <div 
    class="group relative overflow-hidden rounded-3xl border-2 transition-all duration-500 hover:scale-[1.02] hover:-translate-y-1"
    :class="[
      device.status === 'ONLINE'
        ? 'border-green-500/30 hover:border-green-400/60 hover:shadow-2xl hover:shadow-green-500/20 bg-gradient-to-br from-green-500/10 via-emerald-500/5 to-teal-500/10'
        : 'border-gray-500/20 hover:border-gray-400/40 hover:shadow-xl hover:shadow-gray-500/10 bg-gradient-to-br from-gray-500/10 via-gray-600/5 to-gray-700/10'
    ]"
  >
    <!-- Animated background gradient on hover -->
    <div class="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-700"
         :class="device.status === 'ONLINE' ? 'from-green-500/5 via-emerald-500/10 to-teal-500/5' : 'from-gray-500/5 via-gray-600/10 to-gray-700/5'" />
    
    <!-- Animated shine effect -->
    <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

    <!-- Gradient accent bar -->
    <div 
      class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r transition-opacity duration-300"
      :class="device.status === 'ONLINE' 
        ? 'from-green-400 via-emerald-500 to-teal-500 opacity-100' 
        : 'from-gray-400 via-gray-500 to-gray-600 opacity-50'"
    />

    <div class="relative p-6">
      <!-- Header with status and favorite -->
      <div class="flex items-start justify-between mb-6">
        <!-- Status indicator with glow -->
        <div class="relative">
          <div 
            v-if="device.status === 'ONLINE'"
            class="absolute -inset-2 bg-green-500/30 blur-xl animate-pulse"
          />
          <div 
            class="relative flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-sm border shadow-lg transition-all duration-300 group-hover:scale-105"
            :class="[
              device.status === 'ONLINE'
                ? 'bg-green-500/20 border-green-500/40 text-green-600 dark:text-green-400'
                : 'bg-gray-500/20 border-gray-500/30 text-gray-600 dark:text-gray-400'
            ]"
          >
            <div 
              v-if="device.status === 'ONLINE'"
              class="relative flex h-2 w-2"
            >
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span class="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </div>
            <component 
              :is="device.status === 'ONLINE' ? Wifi : WifiOff" 
              :size="14" 
            />
            <span class="text-xs font-bold uppercase tracking-wide">{{ device.status }}</span>
          </div>
        </div>

        <!-- Favorite button -->
        <button
          @click="handleFavoriteClick"
          class="relative p-2 rounded-full bg-surface/50 backdrop-blur-sm border border-border hover:border-red-500/50 transition-all duration-300 hover:scale-110 group/fav"
        >
          <Heart 
            :size="18" 
            class="transition-all duration-300"
            :class="isFavorite 
              ? 'text-red-500 fill-red-500' 
              : 'text-text-muted group-hover/fav:text-red-500'"
          />
        </button>
      </div>

      <!-- Device icon with circular health indicator -->
      <div class="flex items-center gap-4 mb-6">
        <div class="relative">
          <!-- Circular health progress -->
          <svg class="absolute inset-0 w-16 h-16 -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              :stroke="device.status === 'ONLINE' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(156, 163, 175, 0.2)'"
              stroke-width="4"
            />
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              :stroke="device.status === 'ONLINE' ? 'rgb(34, 197, 94)' : 'rgb(156, 163, 175)'"
              stroke-width="4"
              :stroke-dasharray="`${deviceHealth * 1.76} 176`"
              stroke-linecap="round"
              class="transition-all duration-1000"
            />
          </svg>
          
          <div class="relative w-16 h-16 rounded-2xl bg-gradient-to-br flex items-center justify-center transition-transform duration-500 group-hover:scale-110"
               :class="device.status === 'ONLINE' ? 'from-green-500/30 to-emerald-500/30' : 'from-gray-500/30 to-gray-600/30'">
            <Activity 
              :size="28" 
              :class="device.status === 'ONLINE' ? 'text-green-500' : 'text-gray-500'"
            />
          </div>
        </div>

        <!-- Device name and location -->
        <div class="flex-1 min-w-0">
          <h3 class="text-lg font-bold text-text mb-1 truncate group-hover:text-primary transition-colors">
            {{ device.name }}
          </h3>
          <div class="flex items-center gap-2 text-xs text-text-secondary">
            <MapPin :size="12" />
            <span class="truncate">{{ device.location || 'No location' }}</span>
          </div>
        </div>
      </div>

      <!-- Primary sensor with mini chart -->
      <div v-if="displaySensors.length && isOnline" class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-surface/60 to-surface/30 backdrop-blur-sm border border-border p-4 mb-4 group-hover:border-primary/30 transition-all duration-300 shadow-lg">
        <!-- Mini sparkline chart as background -->
        <svg 
          class="absolute bottom-0 right-0 w-full h-full opacity-30 group-hover:opacity-50 transition-opacity duration-300"
          viewBox="0 0 100 30"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="sparkGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" :stop-color="device.status === 'ONLINE' ? 'rgb(34, 197, 94)' : 'rgb(156, 163, 175)'" stop-opacity="0.5"/>
              <stop offset="100%" :stop-color="device.status === 'ONLINE' ? 'rgb(34, 197, 94)' : 'rgb(156, 163, 175)'" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <path
            :d="sparklinePath"
            fill="none"
            :stroke="device.status === 'ONLINE' ? 'rgb(34, 197, 94)' : 'rgb(156, 163, 175)'"
            stroke-width="2"
            class="transition-all duration-300"
          />
          <path
            :d="sparklinePath + ' L 100,30 L 0,30 Z'"
            fill="url(#sparkGradient)"
          />
        </svg>

        <div class="relative flex items-start justify-between">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <component :is="getSensorIcon(primarySensor.type)" :size="16" class="text-primary" />
              <span class="text-xs font-semibold text-text-muted uppercase tracking-wide">
                Activity Trend
              </span>
            </div>
            <div class="flex items-baseline gap-2">
              <span class="text-3xl font-black text-text tabular-nums">
                {{ formatValue(primarySensor.value, primarySensor.unit) }}
              </span>
              <span class="text-sm font-semibold text-text-secondary">
                {{ primarySensor.unit }}
              </span>
            </div>
          </div>

          <!-- Trend indicator -->
          <div 
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-sm border shadow-lg"
            :class="{
              'bg-green-500/20 border-green-400/40 text-green-600 dark:text-green-400': trendDirection.direction === 'up',
              'bg-red-500/20 border-red-400/40 text-red-600 dark:text-red-400': trendDirection.direction === 'down',
              'bg-gray-500/20 border-gray-400/30 text-gray-600 dark:text-gray-400': trendDirection.direction === 'stable'
            }"
          >
            <TrendingUp v-if="trendDirection.direction === 'up'" :size="16" class="animate-pulse" />
            <TrendingDown v-else-if="trendDirection.direction === 'down'" :size="16" class="animate-pulse" />
            <Minus v-else :size="16" />
            <span v-if="trendDirection.change > 0">
              {{ trendDirection.change.toFixed(1) }}%
            </span>
            <span v-else>Stable</span>
          </div>
        </div>
      </div>

      <!-- Stats grid -->
      <div class="grid grid-cols-3 gap-3 mb-4">
        <!-- Health score -->
        <div class="text-center p-3 rounded-xl bg-surface/30 backdrop-blur-sm border border-border hover:border-primary/30 transition-all">
          <p class="text-xs text-text-muted mb-1 font-semibold">Health</p>
          <p class="text-lg font-bold" :class="deviceHealth > 80 ? 'text-green-500' : deviceHealth > 50 ? 'text-yellow-500' : 'text-red-500'">
            {{ deviceHealth }}%
          </p>
        </div>

        <!-- Signal strength -->
        <div class="text-center p-3 rounded-xl bg-surface/30 backdrop-blur-sm border border-border hover:border-primary/30 transition-all">
          <p class="text-xs text-text-muted mb-1 font-semibold">Signal</p>
          <p class="text-lg font-bold flex items-center justify-center gap-1" :class="signalStrength > 70 ? 'text-green-500' : 'text-yellow-500'">
            <Signal :size="14" />
            {{ signalStrength }}%
          </p>
        </div>

        <!-- Sensors count -->
        <div class="text-center p-3 rounded-xl bg-surface/30 backdrop-blur-sm border border-border hover:border-primary/30 transition-all">
          <p class="text-xs text-text-muted mb-1 font-semibold">Sensors</p>
          <p class="text-lg font-bold text-primary">
            {{ device.sensorData?.length || 0 }}
          </p>
        </div>
      </div>

      <!-- Footer with last seen -->
      <div class="flex items-center justify-between text-xs text-text-muted pt-3 border-t border-border/50">
        <div class="flex items-center gap-1.5">
          <Clock :size="12" />
          <span>
            Updated {{ device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleTimeString() : 'Never' }}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <Cpu :size="12" />
          <span>{{ device.type || 'Generic' }}</span>
        </div>
      </div>

      <!-- Hover overlay with quick actions -->
      <div class="absolute inset-0 bg-gradient-to-t from-surface/95 via-surface/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center p-6 pointer-events-none">
        <div class="flex items-center gap-2 pointer-events-auto">
          <button class="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-all hover:scale-105">
            View Details
          </button>
        </div>
      </div>
    </div>

    <!-- Alert badge (if needs attention) -->
    <div 
      v-if="deviceHealth < 60 || device.status !== 'ONLINE'"
      class="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-gradient-to-r from-yellow-500/90 to-amber-500/90 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg animate-pulse"
    >
      <AlertTriangle :size="14" />
      Attention
    </div>
  </div>
</template>

<style scoped>
/* Shimmer animation for gradient shine */
@keyframes shimmer {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
}
</style>
