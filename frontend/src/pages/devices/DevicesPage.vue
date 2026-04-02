<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { 
  Plus, Search, Grid3x3, List, Sparkles, TrendingUp, TrendingDown,
  Activity, Zap, Clock, Settings, RefreshCw, Download, Tag,
  Wifi, WifiOff, Power, Star, Heart, MapPin, Cpu, Bell, AlertTriangle,
  BarChart3, Signal, Battery, BatteryCharging, ChevronRight, Filter,
  Thermometer, Droplets, Wind, Gauge
} from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useDeviceStore } from '@/stores/device.store'
import AppButton from '@/components/common/AppButton.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import EnhancedDeviceCard from '@/components/dashboard/EnhancedDeviceCard.vue'

defineOptions({ layout: DashboardLayout })

const deviceStore = useDeviceStore()
const search = ref('')
const viewMode = ref<'grid' | 'list'>('grid')
const filterStatus = ref<'all' | 'online' | 'offline' | 'favorites'>('all')
const filterLocation = ref<string>('all')
const sortBy = ref<'name' | 'status' | 'lastSeen' | 'health'>('name')
const favorites = ref<string[]>([]) // Device IDs marked as favorite
const hoveredDevice = ref<string | null>(null)

onMounted(() => deviceStore.fetchDevices())

// Mock data for demo - replace with real data from device store
const generateMockTrendData = () => {
  return Array.from({ length: 24 }, () => Math.random() * 100)
}

const getDeviceHealth = (device: any) => {
  // Calculate health score based on uptime, status, last seen
  if (device.status !== 'ONLINE') return 30
  const hoursAgo = device.lastSeenAt 
    ? (Date.now() - new Date(device.lastSeenAt).getTime()) / (1000 * 60 * 60)
    : 999
  if (hoursAgo < 0.1) return 100
  if (hoursAgo < 1) return 90
  if (hoursAgo < 24) return 70
  return 50
}

const getSignalStrength = (device: any) => {
  // Mock WiFi signal strength
  return device.status === 'ONLINE' ? Math.floor(Math.random() * 40) + 60 : 0
}

const filtered = computed(() => {
  let devices = deviceStore.devices

  // Filter by search
  if (search.value) {
    const q = search.value.toLowerCase()
    devices = devices.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.location?.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q)
    )
  }

  // Filter by status
  if (filterStatus.value === 'favorites') {
    devices = devices.filter(d => favorites.value.includes(d.id))
  } else if (filterStatus.value !== 'all') {
    devices = devices.filter(d => 
      filterStatus.value === 'online' ? d.status === 'ONLINE' : d.status !== 'ONLINE'
    )
  }

  // Filter by location
  if (filterLocation.value !== 'all') {
    devices = devices.filter(d => d.location === filterLocation.value)
  }

  // Sort
  devices = [...devices].sort((a, b) => {
    switch (sortBy.value) {
      case 'name':
        return a.name.localeCompare(b.name)
      case 'status':
        return a.status.localeCompare(b.status)
      case 'health':
        return getDeviceHealth(b) - getDeviceHealth(a)
      case 'lastSeen':
        return new Date(b.lastSeenAt || 0).getTime() - new Date(a.lastSeenAt || 0).getTime()
      default:
        return 0
    }
  })

  return devices
})

const favoriteDevices = computed(() => 
  deviceStore.devices.filter(d => favorites.value.includes(d.id))
)

const onlineDevices = computed(() => filtered.value.filter(d => d.status === 'ONLINE'))
const offlineDevices = computed(() => filtered.value.filter(d => d.status !== 'ONLINE'))
const needsAttention = computed(() => {
  return filtered.value.filter(d => {
    const health = getDeviceHealth(d)
    return health < 60 || d.status !== 'ONLINE'
  })
})

const locations = computed(() => {
  const locs = new Set(deviceStore.devices.map(d => d.location).filter(Boolean))
  return Array.from(locs)
})

const healthScore = computed(() => {
  if (deviceStore.totalDevices === 0) return 100
  return Math.round((deviceStore.onlineCount / deviceStore.totalDevices) * 100)
})

const groupedByLocation = computed(() => {
  const groups = new Map<string, any[]>()
  
  filtered.value.forEach(device => {
    const loc = device.location || 'Unassigned'
    if (!groups.has(loc)) {
      groups.set(loc, [])
    }
    groups.get(loc)!.push(device)
  })
  
  return Array.from(groups.entries()).map(([location, devices]) => ({
    location,
    devices,
    onlineCount: devices.filter(d => d.status === 'ONLINE').length
  }))
})

function toggleFavorite(deviceId: string) {
  const index = favorites.value.indexOf(deviceId)
  if (index > -1) {
    favorites.value.splice(index, 1)
  } else {
    favorites.value.push(deviceId)
  }
}

function exportData() {
  console.log('Exporting device data...')
}

const getSensorIcon = (type: string) => {
  switch (type.toLowerCase()) {
    case 'temperature': return Thermometer
    case 'humidity': return Droplets
    case 'pressure': return Gauge
    case 'wind': return Wind
    default: return Activity
  }
}
</script>

<template>
  <div class="relative min-h-screen overflow-hidden">
    <!-- Animated Background Gradient Mesh -->
    <div class="fixed inset-0 -z-10">
      <!-- Base gradient -->
      <div class="absolute inset-0 bg-gradient-to-br from-bg via-bg to-bg" />
      
      <!-- Floating gradient orbs -->
      <div class="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-primary/15 via-primary/8 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 8s;" />
      <div class="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-purple-500/10 via-blue-500/8 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 10s; animation-delay: 2s;" />
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-gradient-to-r from-green-500/8 via-cyan-500/8 to-blue-500/8 rounded-full blur-3xl animate-pulse" style="animation-duration: 12s; animation-delay: 4s;" />
      
      <!-- Subtle grid pattern -->
      <div class="absolute inset-0 opacity-[0.015]" style="background-image: radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0); background-size: 40px 40px;" />
    </div>

    <div class="relative p-4 md:p-6 lg:p-8 max-w-[2000px] mx-auto space-y-6">
      
      <!-- Ultra Premium Hero Header -->
      <div class="relative overflow-hidden rounded-3xl border border-primary/20 backdrop-blur-xl shadow-2xl">
        <!-- Multi-layer gradient background -->
        <div class="absolute inset-0">
          <div class="absolute inset-0 bg-gradient-to-br from-primary/20 via-purple-500/10 to-blue-500/20" />
          <div class="absolute inset-0 bg-gradient-to-tr from-transparent via-surface/50 to-surface/80" />
          <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(var(--color-primary-rgb),0.2),transparent_50%)]" />          
          <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(139,92,246,0.15),transparent_50%)]" />
          
          <!-- Animated shine effect -->
          <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer" 
               style="animation: shimmer 8s ease-in-out infinite; background-size: 200% 100%;" />
        </div>

        <div class="relative p-6 md:p-8 lg:p-10">
          <div class="flex items-start justify-between gap-6 flex-wrap">
            <!-- Title section with glow -->
            <div class="space-y-4">
              <div class="flex items-center gap-4">
                <div class="relative group">
                  <!-- Multi-layer glow effect -->
                  <div class="absolute -inset-4 bg-gradient-to-r from-primary/40 via-purple-500/40 to-blue-500/40 rounded-full blur-2xl opacity-75 group-hover:opacity-100 animate-pulse" />
                  <div class="absolute -inset-2 bg-gradient-to-r from-primary/30 via-purple-500/30 to-blue-500/30 rounded-full blur-xl" />
                  <div class="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-primary via-purple-500 to-blue-500 flex items-center justify-center shadow-2xl shadow-primary/50 group-hover:scale-110 transition-transform duration-500">
                    <Sparkles class="w-10 h-10 text-white animate-pulse" strokeWidth={2.5} />
                  </div>
                </div>
                <div>
                  <h1 class="text-4xl md:text-5xl font-black bg-gradient-to-r from-text via-primary to-purple-600 bg-clip-text text-transparent mb-2">
                    My Devices
                  </h1>
                  <p class="text-text-secondary flex items-center gap-2 text-lg">
                    <span class="relative flex h-3 w-3">
                      <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                      <span class="relative inline-flex rounded-full h-3 w-3 bg-primary" />
                    </span>
                    Live monitoring & intelligent control
                  </p>
                </div>
              </div>
              
              <!-- Enhanced stats badges with icons -->
              <div class="flex items-center gap-3 flex-wrap">
                <!-- Online badge -->
                <div class="group relative overflow-hidden px-5 py-2.5 rounded-full bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-green-500/30 hover:border-green-400/50 transition-all duration-300 hover:scale-105 shadow-lg shadow-green-500/10">
                  <div class="absolute inset-0 bg-gradient-to-r from-green-400/0 via-green-400/20 to-green-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                  <div class="relative flex items-center gap-2.5">
                    <div class="relative flex h-2.5 w-2.5">
                      <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                      <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500 shadow-lg shadow-green-500/50" />
                    </div>
                    <Wifi :size="16" class="text-green-500" />
                    <span class="text-sm font-bold text-green-600 dark:text-green-400">
                      {{ onlineDevices.length }} Online
                    </span>
                  </div>
                </div>
                
                <!-- Offline badge -->
                <div v-if="offlineDevices.length" class="group relative overflow-hidden px-5 py-2.5 rounded-full bg-gradient-to-r from-orange-500/20 to-red-500/20 backdrop-blur-sm border border-orange-500/30 hover:border-orange-400/50 transition-all duration-300 hover:scale-105 shadow-lg shadow-orange-500/10">
                  <div class="relative flex items-center gap-2.5">
                    <WifiOff :size="16" class="text-orange-500" />
                    <span class="text-sm font-bold text-orange-600 dark:text-orange-400">
                      {{ offlineDevices.length }} Offline
                    </span>
                  </div>
                </div>
                
                <!-- Health score badge -->
                <div class="group relative overflow-hidden px-5 py-2.5 rounded-full bg-gradient-to-r from-primary/20 to-blue-500/20 backdrop-blur-sm border border-primary/30 hover:border-primary/50 transition-all duration-300 hover:scale-105 shadow-lg shadow-primary/10">
                  <div class="relative flex items-center gap-2.5">
                    <Activity :size="16" class="text-primary" />
                    <span class="text-sm font-bold text-primary">
                      {{ healthScore }}% Health
                    </span>
                  </div>
                </div>
                
                <!-- Needs attention badge -->
                <div v-if="needsAttention.length" class="group relative overflow-hidden px-5 py-2.5 rounded-full bg-gradient-to-r from-yellow-500/20 to-amber-500/20 backdrop-blur-sm border border-yellow-500/30 hover:border-yellow-400/50 transition-all duration-300 hover:scale-105 shadow-lg shadow-yellow-500/10 animate-pulse">
                  <div class="relative flex items-center gap-2.5">
                    <AlertTriangle :size="16" class="text-yellow-500" />
                    <span class="text-sm font-bold text-yellow-600 dark:text-yellow-400">
                      {{ needsAttention.length }} Need Attention
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Quick actions with enhanced styling -->
            <div class="flex items-center gap-3">
              <button
                @click="deviceStore.fetchDevices()"
                :disabled="deviceStore.isLoading"
                class="group relative p-3 rounded-xl bg-surface/70 backdrop-blur-sm border border-border hover:border-primary/40 hover:bg-surface transition-all duration-300 disabled:opacity-50 shadow-lg hover:shadow-xl hover:shadow-primary/10 hover:scale-110"
                title="Refresh"
              >
                <div class="absolute inset-0 bg-gradient-to-br from-primary/0 to-primary/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <RefreshCw 
                  :size="20" 
                  class="relative text-text-secondary group-hover:text-primary transition-colors"
                  :class="{ 'animate-spin': deviceStore.isLoading }"
                />
              </button>

              <button
                @click="exportData"
                class="hidden md:flex items-center gap-2 px-5 py-3 rounded-xl bg-surface/70 backdrop-blur-sm border border-border hover:border-primary/40 hover:bg-surface transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-primary/10 group"
              >
                <Download :size="18" class="text-text-secondary group-hover:text-primary transition-colors" />
                <span class="text-sm font-semibold text-text">Export</span>
              </button>
              
              <RouterLink to="/devices/add">
                <button class="group relative overflow-hidden px-6 py-3 rounded-xl bg-gradient-to-r from-primary via-purple-500 to-blue-500 text-white font-bold shadow-2xl shadow-primary/40 hover:shadow-3xl hover:shadow-primary/60 transition-all duration-500 hover:scale-110 active:scale-95">
                  <!-- Animated shine -->
                  <div class="absolute inset-0 bg-gradient-to-r from-white/0 via-white/30 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                  <!-- Gradient border glow -->
                  <div class="absolute -inset-0.5 bg-gradient-to-r from-primary via-purple-500 to-blue-500 rounded-xl blur opacity-75 group-hover:opacity-100 transition-opacity" />
                  <span class="relative flex items-center gap-2.5">
                    <Plus :size="20" :stroke-width="3" />
                    Add Device
                  </span>
                </button>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Favorites Section (if any) -->
      <div v-if="favoriteDevices.length > 0" class="space-y-4">
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2">
            <Heart class="w-5 h-5 text-red-500 fill-red-500" />
            <h2 class="text-xl font-bold text-text">Favorite Devices</h2>
          </div>
          <div class="flex-1 h-px bg-gradient-to-r from-border via-primary/20 to-transparent" />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <RouterLink
            v-for="device in favoriteDevices"
            :key="device.id"
            :to="`/devices/${device.id}`"
            class="group"
          >
            <EnhancedDeviceCard :device="device" :is-favorite="true" @toggle-favorite="toggleFavorite" />
          </RouterLink>
        </div>
      </div>

      <!-- Advanced Filters -->
      <div class="space-y-4">
        <div class="flex items-center gap-4 flex-wrap">
          <!-- Premium Search with gradient border -->
          <div class="flex-1 min-w-[280px] max-w-xl relative group">
            <div class="absolute -inset-0.5 bg-gradient-to-r from-primary/50 via-purple-500/50 to-blue-500/50 rounded-2xl blur opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-all duration-500" />
            <div class="relative">
              <div class="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/10 to-blue-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div class="relative flex items-center">
                <Search class="absolute left-4 w-5 h-5 text-text-muted group-hover:text-primary group-focus-within:text-primary transition-colors z-10" />
                <input
                  v-model="search"
                  type="text"
                  placeholder="Search devices, locations, or types..."
                  class="w-full pl-12 pr-4 py-4 rounded-2xl bg-surface/90 backdrop-blur-sm border-2 border-border hover:border-primary/40 focus:border-primary focus:outline-none text-text placeholder:text-text-muted transition-all duration-300 font-medium shadow-lg"
                />
              </div>
            </div>
          </div>

          <!-- Filter buttons with gradients -->
          <div class="flex items-center gap-2 p-1.5 rounded-xl bg-surface/70 backdrop-blur-sm border border-border shadow-lg">
            <button
              v-for="status in [
                { key: 'all', label: 'All', icon: Activity, gradient: 'from-gray-500 to-gray-600' },
                { key: 'online', label: 'Online', icon: Wifi, gradient: 'from-green-500 to-emerald-500' },
                { key: 'offline', label: 'Offline', icon: WifiOff, gradient: 'from-orange-500 to-red-500' },
                { key: 'favorites', label: 'Favorites', icon: Heart, gradient: 'from-red-500 to-pink-500' }
              ]"
              :key="status.key"
              @click="filterStatus = status.key as any"
              :class="[
                'relative flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all duration-300 font-semibold text-sm overflow-hidden group',
                filterStatus === status.key
                  ? 'text-white shadow-lg'
                  : 'text-text-secondary hover:text-text hover:bg-surface-hover'
              ]"
            >
              <div
                v-if="filterStatus === status.key"
                :class="['absolute inset-0 bg-gradient-to-r', status.gradient]"
              />
              <component :is="status.icon" :size="16" class="relative z-10" />
              <span class="relative z-10">{{ status.label }}</span>
            </button>
          </div>

          <!-- Location filter -->
          <select
            v-if="locations.length > 0"
            v-model="filterLocation"
            class="px-4 py-3.5 rounded-xl bg-surface/70 backdrop-blur-sm border border-border hover:border-primary/40 focus:border-primary focus:outline-none text-text font-semibold transition-all shadow-lg"
          >
            <option value="all">All Locations</option>
            <option v-for="(loc, index) in locations" :key="loc || index" :value="loc">
              {{ loc }}
            </option>
          </select>

          <!-- View toggle -->
          <div class="flex items-center gap-2 p-1.5 rounded-xl bg-surface/70 backdrop-blur-sm border border-border shadow-lg">
            <button
              @click="viewMode = 'grid'"
              :class="[
                'p-3 rounded-lg transition-all duration-300',
                viewMode === 'grid'
                  ? 'bg-gradient-to-br from-primary to-purple-500 text-white shadow-lg shadow-primary/30'
                  : 'text-text-secondary hover:text-text hover:bg-surface-hover'
              ]"
            >
              <Grid3x3 :size="18" />
            </button>
            <button
              @click="viewMode = 'list'"
              :class="[
                'p-3 rounded-lg transition-all duration-300',
                viewMode === 'list'
                  ? 'bg-gradient-to-br from-primary to-purple-500 text-white shadow-lg shadow-primary/30'
                  : 'text-text-secondary hover:text-text hover:bg-surface-hover'
              ]"
            >
              <List :size="18" />
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State with premium animation -->
      <div v-if="deviceStore.isLoading" class="flex flex-col items-center justify-center py-32">
        <div class="relative">
          <!-- Multi-layer glow -->
          <div class="absolute inset-0 bg-gradient-to-r from-primary/30 via-purple-500/30 to-blue-500/30 blur-3xl animate-pulse" />
          <div class="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/20 to-blue-500/20 blur-2xl animate-pulse" style="animation-delay: 300ms;" />
          <AppLoader size="lg" class="relative text-primary" />
        </div>
        <p class="mt-8 text-lg text-text-secondary font-semibold">Loading your devices...</p>
        <div class="flex items-center gap-2 mt-3">
          <div class="w-2 h-2 rounded-full bg-primary animate-bounce" style="animation-delay: 0ms;" />
          <div class="w-2 h-2 rounded-full bg-purple-500 animate-bounce" style="animation-delay: 150ms;" />
          <div class="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style="animation-delay: 300ms;" />
        </div>
      </div>

      <!-- Devices Display -->
      <template v-else-if="filtered.length">
        <!-- Grid View -->
        <div
          v-if="viewMode === 'grid'"
          class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6"
        >
          <RouterLink
            v-for="device in filtered"
            :key="device.id"
            :to="`/devices/${device.id}`"
            class="group"
            @mouseenter="hoveredDevice = device.id"
            @mouseleave="hoveredDevice = null"
          >
            <EnhancedDeviceCard 
              :device="device" 
              :is-favorite="favorites.includes(device.id)"
              :is-hovered="hoveredDevice === device.id"
              @toggle-favorite="toggleFavorite"
            />
          </RouterLink>
        </div>

        <!-- List View with enhanced styling -->
        <div v-else class="space-y-4">
          <RouterLink
            v-for="device in filtered"
            :key="device.id"
            :to="`/devices/${device.id}`"
            class="group block"
          >
            <div class="relative overflow-hidden rounded-2xl border border-border hover:border-primary/50 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/10 bg-gradient-to-r from-surface to-surface/80 backdrop-blur-sm">
              <!-- Gradient accent on hover -->
              <div class="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div class="relative p-6 flex items-center gap-6">
                <!-- Device icon with animated ring -->
                <div class="relative shrink-0">
                  <svg class="absolute -inset-2 w-24 h-24" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      :stroke="device.status === 'ONLINE' ? 'rgb(34, 197, 94)' : 'rgb(156, 163, 175)'"
                      stroke-width="2"
                      :stroke-dasharray="`${getDeviceHealth(device) * 2.83} 283`"
                      stroke-linecap="round"
                      class="transition-all duration-1000"
                      :class="{ 'animate-pulse': device.status === 'ONLINE' }"
                      transform="rotate(-90 50 50)"
                    />
                  </svg>
                  
                  <div
                    class="relative w-20 h-20 rounded-2xl flex items-center justify-center border-2 transition-all duration-300 group-hover:scale-110"
                    :class="[
                      device.status === 'ONLINE'
                        ? 'bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-green-500/40'
                        : 'bg-gradient-to-br from-gray-500/20 to-gray-600/20 border-gray-500/30'
                    ]"
                  >
                    <Activity 
                      :size="32" 
                      :class="device.status === 'ONLINE' ? 'text-green-500' : 'text-gray-500'"
                    />
                  </div>
                  
                  <!-- Health percentage badge -->
                  <div class="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-surface border border-border text-xs font-bold text-text shadow-lg">
                    {{ getDeviceHealth(device) }}%
                  </div>
                </div>

                <!-- Device info -->
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-3 mb-2">
                    <h3 class="text-xl font-bold text-text group-hover:text-primary transition-colors truncate">
                      {{ device.name }}
                    </h3>
                    <button
                      @click.prevent="toggleFavorite(device.id)"
                      class="shrink-0"
                    >
                      <Heart 
                        :size="20" 
                        class="transition-all duration-300 hover:scale-125"
                        :class="favorites.includes(device.id) ? 'text-red-500 fill-red-500' : 'text-text-muted hover:text-red-500'"
                      />
                    </button>
                  </div>
                  <div class="flex items-center gap-4 text-sm text-text-secondary flex-wrap">
                    <span v-if="device.location" class="flex items-center gap-1.5">
                      <MapPin :size="14" />
                      {{ device.location }}
                    </span>
                    <span class="flex items-center gap-1.5">
                      <Cpu :size="14" />
                      {{ device.type || 'Generic' }}
                    </span>
                    <span class="flex items-center gap-1.5">
                      <Signal :size="14" :class="getSignalStrength(device) > 70 ? 'text-green-500' : 'text-yellow-500'" />
                      {{ getSignalStrength(device) }}%
                    </span>
                  </div>
                  
                  <!-- Mini sensors preview -->
                  <div v-if="device.sensorData && device.sensorData.length" class="mt-3 flex items-center gap-3 flex-wrap">
                    <div
                      v-for="sensor in device.sensorData.slice(0, 3)"
                      :key="sensor.sensorType"
                      class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-hover/50 border border-border"
                    >
                      <component :is="getSensorIcon(sensor.sensorType)" :size="14" class="text-primary" />
                      <span class="text-xs font-semibold text-text">{{ sensor.value }}{{ sensor.unit }}</span>
                    </div>
                    <span v-if="device.sensorData.length > 3" class="text-xs text-text-muted">
                      +{{ device.sensorData.length - 3 }} more
                    </span>
                  </div>
                </div>

                <!-- Status and actions -->
                <div class="flex flex-col items-end gap-3 shrink-0">
                  <!-- Status badge -->
                  <div
                    class="px-4 py-2 rounded-full text-sm font-bold border backdrop-blur-sm shadow-lg transition-all duration-300 group-hover:scale-105"
                    :class="[
                      device.status === 'ONLINE'
                        ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-green-500/40 text-green-600 dark:text-green-400'
                        : 'bg-gradient-to-r from-gray-500/20 to-gray-600/20 border-gray-500/30 text-gray-600 dark:text-gray-400'
                    ]"
                  >
                    {{ device.status }}
                  </div>

                  <!-- Quick action -->
                  <button
                    @click.prevent
                    class="p-2.5 rounded-lg bg-surface-hover hover:bg-primary/10 border border-border hover:border-primary/40 transition-all duration-300 group/btn"
                    title="Quick settings"
                  >
                    <Settings :size="18" class="text-text-secondary group-hover/btn:text-primary transition-colors" />
                  </button>
                </div>
              </div>
            </div>
          </RouterLink>
        </div>
      </template>

      <!-- Empty Search with premium styling -->
      <div v-else-if="search && deviceStore.devices.length" class="text-center py-24">
        <div class="relative inline-block mb-8">
          <div class="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/20 to-blue-500/20 blur-3xl" />
          <div class="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-surface via-surface/80 to-surface/60 border-2 border-dashed border-primary/30 flex items-center justify-center backdrop-blur-sm">
            <Search class="w-12 h-12 text-primary" />
          </div>
        </div>
        <h3 class="text-2xl font-bold text-text mb-3">No devices found</h3>
        <p class="text-text-secondary mb-8 max-w-md mx-auto">
          No devices match "<span class="font-bold text-text">{{ search }}</span>"
        </p>
        <button
          @click="search = ''"
          class="px-8 py-3 rounded-xl bg-gradient-to-r from-primary/10 to-purple-500/10 hover:from-primary hover:to-purple-500 border border-primary/30 hover:border-primary text-text hover:text-white font-semibold transition-all duration-300 hover:scale-105 shadow-lg"
        >
          Clear search
        </button>
      </div>

      <!-- Empty State with ultra-premium design -->
      <div v-else class="text-center py-24">
        <div class="relative inline-block mb-12">
          <!-- Floating decorative orbs -->
          <div class="absolute -top-6 -right-6 w-12 h-12 rounded-full bg-gradient-to-br from-primary/30 to-purple-500/30 animate-pulse blur-xl" />
          <div class="absolute -bottom-4 -left-4 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500/30 to-cyan-500/30 animate-pulse blur-xl" style="animation-delay: 1s;" />
          <div class="absolute top-1/2 -right-8 w-8 h-8 rounded-full bg-gradient-to-br from-purple-500/30 to-pink-500/30 animate-pulse blur-lg" style="animation-delay: 2s;" />
          
          <div class="relative w-32 h-32 rounded-3xl bg-gradient-to-br from-primary/30 via-purple-500/20 to-blue-500/30 flex items-center justify-center border-2 border-primary/30 shadow-2xl shadow-primary/20 backdrop-blur-sm">
            <Sparkles class="w-16 h-16 text-primary animate-pulse" strokeWidth={2} />
          </div>
        </div>
        
        <h3 class="text-3xl font-black bg-gradient-to-r from-text via-primary to-purple-600 bg-clip-text text-transparent mb-4">
          No devices yet
        </h3>
        <p class="text-text-secondary text-lg max-w-md mx-auto mb-10">
          Start your IoT journey by connecting your first device
        </p>
        
        <RouterLink to="/devices/add">
          <button class="group relative overflow-hidden px-10 py-5 rounded-2xl bg-gradient-to-r from-primary via-purple-500 to-blue-500 text-white font-bold text-lg shadow-2xl shadow-primary/40 hover:shadow-3xl hover:shadow-primary/60 transition-all duration-500 hover:scale-110 active:scale-95">
            <div class="absolute inset-0 bg-gradient-to-r from-white/0 via-white/30 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
            <div class="absolute -inset-1 bg-gradient-to-r from-primary via-purple-500 to-blue-500 rounded-2xl blur-lg opacity-75 group-hover:opacity-100 transition-opacity" />
            <span class="relative flex items-center gap-3">
              <Sparkles :size="24" strokeWidth={3} />
              Add Your First Device
            </span>
          </button>
        </RouterLink>

        <!-- Feature cards with gradients -->
        <div class="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div class="group relative overflow-hidden p-8 rounded-2xl bg-gradient-to-br from-surface via-surface/90 to-surface/80 border border-border hover:border-primary/40 transition-all duration-500 hover:scale-105 shadow-lg hover:shadow-2xl hover:shadow-green-500/10">
            <div class="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div class="relative">
              <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500 shadow-lg">
                <Activity :size="24" class="text-green-500" />
              </div>
              <h4 class="font-bold text-lg text-text mb-3">Real-time Monitoring</h4>
              <p class="text-sm text-text-secondary leading-relaxed">
                Live sensor data with instant WebSocket updates and smart notifications
              </p>
            </div>
          </div>

          <div class="group relative overflow-hidden p-8 rounded-2xl bg-gradient-to-br from-surface via-surface/90 to-surface/80 border border-border hover:border-primary/40 transition-all duration-500 hover:scale-105 shadow-lg hover:shadow-2xl hover:shadow-blue-500/10">
            <div class="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div class="relative">
              <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500 shadow-lg">
                <BarChart3 :size="24" class="text-blue-500" />
              </div>
              <h4 class="font-bold text-lg text-text mb-3">Advanced Analytics</h4>
              <p class="text-sm text-text-secondary leading-relaxed">
                Interactive charts, trend analysis, and predictive insights
              </p>
            </div>
          </div>

          <div class="group relative overflow-hidden p-8 rounded-2xl bg-gradient-to-br from-surface via-surface/90 to-surface/80 border border-border hover:border-primary/40 transition-all duration-500 hover:scale-105 shadow-lg hover:shadow-2xl hover:shadow-purple-500/10">
            <div class="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div class="relative">
              <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500 shadow-lg">
                <Zap :size="24" class="text-purple-500" />
              </div>
              <h4 class="font-bold text-lg text-text mb-3">Intelligent Control</h4>
              <p class="text-sm text-text-secondary leading-relaxed">
                Automated actions, bulk operations, and remote management
              </p>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
@keyframes shimmer {
  0%, 100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

/* Custom animations */
@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-20px);
  }
}

.animate-float {
  animation: float 6s ease-in-out infinite;
}
</style>
