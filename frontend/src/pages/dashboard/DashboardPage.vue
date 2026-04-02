<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { 
  Cpu, Wifi, WifiOff, Plus, RefreshCw, TrendingUp, Activity,
  Zap, Shield, Clock, Sparkles, ArrowRight, AlertTriangle
} from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useDeviceStore } from '@/stores/device.store'
import { useAuthStore } from '@/stores/auth.store'
import { dashboardApi, type DashboardStats } from '@/api/dashboard.api'
import DynamicDeviceCard from '@/components/dashboard/DynamicDeviceCard.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import { useToast } from '@/composables/useToast'

defineOptions({ layout: DashboardLayout })

const deviceStore = useDeviceStore()
const authStore = useAuthStore()
const toast = useToast()

const dashboardStats = ref<DashboardStats | null>(null)
const isLoading = ref(true)
const isRefreshing = ref(false)

async function loadStats() {
  try {
    const { data } = await dashboardApi.getStats()
    if (data.success && data.data) {
      dashboardStats.value = data.data
      
      // Also fetch devices for display
      await deviceStore.fetchDevices()
    }
  } catch (error) {
    console.error('Failed to load dashboard stats:', error)
    toast.error('Failed to load dashboard statistics')
  } finally {
    isLoading.value = false
  }
}

async function refresh() {
  isRefreshing.value = true
  await loadStats()
  isRefreshing.value = false
  toast.success('Dashboard refreshed')
}

onMounted(() => loadStats())

const devices = computed(() => deviceStore.devices)

const stats = computed(() => {
  if (!dashboardStats.value) return []
  
  return [
    {
      title: 'Total Devices',
      value: dashboardStats.value.devices.total,
      icon: Cpu,
      gradient: 'from-blue-500 to-cyan-500',
      bgGradient: 'from-blue-500/10 to-cyan-500/10',
      iconBg: 'bg-blue-500/10',
      iconColor: 'text-blue-500',
      description: dashboardStats.value.isAdmin ? 'Across all users' : 'Your devices'
    },
    {
      title: 'Online Now',
      value: dashboardStats.value.devices.online,
      icon: Wifi,
      gradient: 'from-green-500 to-emerald-500',
      bgGradient: 'from-green-500/10 to-emerald-500/10',
      iconBg: 'bg-green-500/10',
      iconColor: 'text-green-500',
      description: `${Math.round(dashboardStats.value.devices.uptime)}% uptime`,
      pulse: true
    },
    {
      title: 'Offline',
      value: dashboardStats.value.devices.offline,
      icon: WifiOff,
      gradient: 'from-orange-500 to-red-500',
      bgGradient: 'from-orange-500/10 to-red-500/10',
      iconBg: 'bg-orange-500/10',
      iconColor: 'text-orange-500',
      description: 'Need attention'
    },
    {
      title: 'License',
      value: dashboardStats.value.license.plan,
      icon: Shield,
      gradient: 'from-purple-500 to-pink-500',
      bgGradient: 'from-purple-500/10 to-pink-500/10',
      iconBg: 'bg-purple-500/10',
      iconColor: 'text-purple-500',
      description: `${dashboardStats.value.license.deviceUsed}/${dashboardStats.value.license.deviceLimit} used`
    }
  ]
})

// License warning
const licenseWarning = computed(() => {
  if (!dashboardStats.value) return null
  
  const license = dashboardStats.value.license
  if (license.expired) {
    return {
      type: 'error',
      message: 'Your license has expired. Please renew to continue using all features.'
    }
  }
  if (license.expiringSoon && license.daysUntilExpiry !== null) {
    return {
      type: 'warning',
      message: `Your license will expire in ${license.daysUntilExpiry} day${license.daysUntilExpiry !== 1 ? 's' : ''}. Please renew to avoid service interruption.`
    }
  }
  return null
})
</script>

<template>
  <div class="relative min-h-screen overflow-hidden">
    <!-- Animated Background Gradient Mesh -->
    <div class="fixed inset-0 -z-10">
      <div class="absolute inset-0 bg-gradient-to-br from-bg via-bg to-bg" />
      
      <!-- Floating gradient orbs for visual interest -->
      <div class="absolute top-0 right-[10%] w-[500px] h-[500px] bg-gradient-to-br from-blue-500/12 via-cyan-500/8 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 10s;" />
      <div class="absolute bottom-[10%] left-[5%] w-[450px] h-[450px] bg-gradient-to-tr from-purple-500/10 via-pink-500/6 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 12s; animation-delay: 2s;" />
      <div class="absolute top-1/3 right-[30%] w-[350px] h-[350px] bg-gradient-to-r from-green-500/8 via-emerald-500/6 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 14s; animation-delay: 4s;" />
      
      <!-- Subtle grid pattern -->
      <div class="absolute inset-0 opacity-[0.012]" style="background-image: radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0); background-size: 40px 40px;" />
    </div>

    <div class="relative p-4 md:p-6 lg:p-8 max-w-[2000px] mx-auto space-y-8">
      
      <!-- Premium Hero Header -->
      <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-transparent border border-primary/20 backdrop-blur-xl">
        <!-- Animated background -->
        <div class="absolute inset-0">
          <div class="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(var(--color-primary-rgb),0.1),transparent)]" />
          <div class="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div class="absolute bottom-0 left-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl animate-pulse delay-1000" />
        </div>

        <div class="relative p-6 md:p-8 lg:p-10">
          <div class="flex items-start justify-between gap-6 flex-wrap">
            <!-- Welcome section -->
            <div class="space-y-4">
              <div class="flex items-center gap-3">
                <div class="relative">
                  <div class="absolute inset-0 bg-primary/30 blur-xl animate-pulse" />
                  <div class="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-xl shadow-primary/25">
                    <Activity class="w-7 h-7 text-white" strokeWidth={2.5} />
                  </div>
                </div>
                <div>
                  <h1 class="text-3xl md:text-4xl font-bold bg-gradient-to-r from-text to-text/70 bg-clip-text">
                    Dashboard
                  </h1>
                  <p class="text-text-secondary flex items-center gap-2 mt-1.5">
                    <span>Welcome back,</span>
                    <span class="font-semibold text-text">{{ authStore.user?.name }}</span>
                  </p>
                </div>
              </div>
              
              <!-- Quick info -->
              <div class="flex items-center gap-3 flex-wrap">
                <div class="flex items-center gap-2 px-4 py-2 rounded-full bg-surface/50 backdrop-blur-sm border border-border/50">
                  <Clock :size="14" class="text-text-muted" />
                  <span class="text-sm text-text-secondary">
                    {{ new Date().toLocaleString('en-US', { 
                      weekday: 'short', 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) }}
                  </span>
                </div>
                <div class="flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20">
                  <div class="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span class="text-sm font-semibold text-green-600 dark:text-green-400">
                    System Online
                  </span>
                </div>
              </div>
            </div>

            <!-- Action buttons -->
            <div class="flex items-center gap-3">
              <button
                @click="refresh()"
                :disabled="isRefreshing"
                class="p-3 rounded-xl bg-surface/50 backdrop-blur-sm border border-border hover:border-primary/40 hover:bg-surface transition-all duration-300 disabled:opacity-50"
              >
                <RefreshCw 
                  :size="18" 
                  class="text-text-secondary"
                  :class="{ 'animate-spin': isRefreshing }"
                />
              </button>
              
              <RouterLink to="/devices/add">
                <button class="group relative overflow-hidden px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary/90 text-white font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 transition-all duration-300 hover:scale-105">
                  <div class="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <span class="relative flex items-center gap-2">
                    <Plus :size="18" />
                    Add Device
                  </span>
                </button>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>

      <!-- License Warning Banner -->
      <div
        v-if="licenseWarning"
        class="relative overflow-hidden rounded-2xl border transition-all duration-300"
        :class="{
          'bg-red-500/10 border-red-500/30': licenseWarning.type === 'error',
          'bg-orange-500/10 border-orange-500/30': licenseWarning.type === 'warning'
        }"
      >
        <div class="absolute inset-0">
          <div 
            class="absolute inset-0 blur-2xl"
            :class="{
              'bg-gradient-to-r from-red-500/20 to-red-600/10': licenseWarning.type === 'error',
              'bg-gradient-to-r from-orange-500/20 to-orange-600/10': licenseWarning.type === 'warning'
            }"
          />
        </div>
        
        <div class="relative p-5 flex items-center justify-between gap-4 flex-wrap">
          <div class="flex items-center gap-4">
            <div 
              class="w-12 h-12 rounded-xl flex items-center justify-center"
              :class="{
                'bg-red-500/20': licenseWarning.type === 'error',
                'bg-orange-500/20': licenseWarning.type === 'warning'
              }"
            >
              <AlertTriangle 
                :size="22"
                :class="{
                  'text-red-500': licenseWarning.type === 'error',
                  'text-orange-500': licenseWarning.type === 'warning'
                }"
              />
            </div>
            
            <div class="space-y-1">
              <p 
                class="font-semibold text-sm"
                :class="{
                  'text-red-600 dark:text-red-400': licenseWarning.type === 'error',
                  'text-orange-600 dark:text-orange-400': licenseWarning.type === 'warning'
                }"
              >
                {{ licenseWarning.type === 'error' ? 'License Expired' : 'License Expiring Soon' }}
              </p>
              <p class="text-text-secondary text-sm">
                {{ licenseWarning.message }}
              </p>
            </div>
          </div>
          
          <button 
            class="px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 hover:scale-105 shadow-lg"
            :class="{
              'bg-red-500 hover:bg-red-600 text-white shadow-red-500/25': licenseWarning.type === 'error',
              'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/25': licenseWarning.type === 'warning'
            }"
          >
            Renew License
          </button>
        </div>
      </div>

      <!-- Premium Stats Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div
          v-for="stat in stats"
          :key="stat.title"
          class="group relative overflow-hidden rounded-2xl border border-border hover:border-primary/40 transition-all duration-300 hover:scale-[1.02] hover:-translate-y-1"
        >
          <!-- Gradient background -->
          <div class="absolute inset-0 bg-gradient-to-br" :class="stat.bgGradient" />
          
          <!-- Content -->
          <div class="relative p-6 space-y-4">
            <div class="flex items-start justify-between">
              <div class="space-y-1">
                <p class="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  {{ stat.title }}
                </p>
                <div class="flex items-baseline gap-2">
                  <p class="text-3xl font-bold text-text tabular-nums">
                    {{ stat.value }}
                  </p>
                  <TrendingUp 
                    v-if="stat.pulse"
                    :size="16" 
                    class="text-green-500 animate-pulse" 
                  />
                </div>
              </div>
              
              <!-- Icon -->
              <div class="relative">
                <div 
                  v-if="stat.pulse"
                  class="absolute inset-0 blur-md animate-pulse"
                  :class="stat.iconBg"
                />
                <div 
                  class="relative w-12 h-12 rounded-xl flex items-center justify-center"
                  :class="stat.iconBg"
                >
                  <component :is="stat.icon" :size="22" :class="stat.iconColor" />
                </div>
              </div>
            </div>

            <!-- Mini bar chart visualization -->
            <div class="flex items-end gap-1 h-12 opacity-30 group-hover:opacity-60 transition-opacity">
              <div 
                v-for="i in 8" 
                :key="i" 
                class="flex-1 rounded-t transition-all duration-300"
                :class="[
                  stat.gradient,
                  'bg-gradient-to-t'
                ]"
                :style="{
                  height: `${30 + Math.random() * 70}%`,
                  animationDelay: `${i * 50}ms`
                }"
              />
            </div>

            <div class="pt-3 border-t border-border/50">
              <p class="text-xs text-text-muted font-medium">
                {{ stat.description }}
              </p>
            </div>
          </div>

          <!-- Shine effect on hover -->
          <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
        </div>
      </div>

      <!-- Quick Activity / Recent Events (if devices exist) -->
      <div v-if="devices.length > 0" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Recent Activity Timeline -->
        <div class="lg:col-span-2 rounded-2xl bg-gradient-to-br from-surface/60 to-surface/30 backdrop-blur-sm border border-border p-6">
          <div class="flex items-center gap-3 mb-6">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
              <Activity :size="20" class="text-primary" />
            </div>
            <div>
              <h3 class="text-lg font-bold text-text">Recent Activity</h3>
              <p class="text-xs text-text-secondary">Latest updates from your devices</p>
            </div>
          </div>

          <div class="space-y-3">
            <div 
              v-for="(device, idx) in devices.slice(0, 4)" 
              :key="device.id"
              class="group flex items-center gap-4 p-4 rounded-xl bg-surface/50 hover:bg-surface border border-border/50 hover:border-primary/30 transition-all duration-300"
            >
              <!-- Status dot -->
              <div class="relative shrink-0">
                <div 
                  class="w-3 h-3 rounded-full"
                  :class="device.status === 'ONLINE' ? 'bg-green-500' : 'bg-gray-400'"
                >
                  <span 
                    v-if="device.status === 'ONLINE'"
                    class="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-75"
                  />
                </div>
              </div>

              <!-- Device info -->
              <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold text-text truncate group-hover:text-primary transition-colors">
                  {{ device.name }}
                </p>
                <p class="text-xs text-text-secondary">
                  {{ device.status === 'ONLINE' ? 'Active now' : 'Inactive' }}
                  {{ device.location ? ` · ${device.location}` : '' }}
                </p>
              </div>

              <!-- Time -->
              <div class="shrink-0">
                <p class="text-xs text-text-muted">
                  {{ device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '--' }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- System Health Score -->
        <div class="rounded-2xl bg-gradient-to-br from-surface/60 to-surface/30 backdrop-blur-sm border border-border p-6">
          <div class="flex items-center gap-3 mb-6">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/10 flex items-center justify-center">
              <Shield :size="20" class="text-green-500" />
            </div>
            <div>
              <h3 class="text-lg font-bold text-text">System Health</h3>
              <p class="text-xs text-text-secondary">Overall status</p>
            </div>
          </div>

          <!-- Circular health indicator -->
          <div class="flex items-center justify-center py-8">
            <div class="relative w-40 h-40">
              <!-- Background circle -->
              <svg class="absolute inset-0 -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="12"
                  class="text-border"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  fill="none"
                  stroke="url(#healthGradient)"
                  stroke-width="12"
                  :stroke-dasharray="`${((deviceStore.onlineCount / deviceStore.totalDevices) || 0) * 440} 440`"
                  stroke-linecap="round"
                  class="transition-all duration-1000"
                />
                <defs>
                  <linearGradient id="healthGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="rgb(34, 197, 94)" />
                    <stop offset="100%" stop-color="rgb(16, 185, 129)" />
                  </linearGradient>
                </defs>
              </svg>

              <!-- Center text -->
              <div class="absolute inset-0 flex flex-col items-center justify-center">
                <p class="text-4xl font-black text-text tabular-nums">
                  {{ dashboardStats ? Math.round(dashboardStats.devices.uptime) : 0 }}%
                </p>
                <p class="text-xs text-text-secondary font-semibold">Uptime</p>
              </div>
            </div>
          </div>

          <!-- Health stats -->
          <div class="grid grid-cols-2 gap-3">
            <div class="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
              <p class="text-xs text-text-secondary font-semibold mb-1">Online</p>
              <p class="text-2xl font-bold text-green-600 dark:text-green-400">{{ dashboardStats?.devices.online ?? 0 }}</p>
            </div>
            <div class="p-3 rounded-xl bg-gray-500/10 border border-gray-500/20">
              <p class="text-xs text-text-secondary font-semibold mb-1">Offline</p>
              <p class="text-2xl font-bold text-gray-600 dark:text-gray-400">{{ dashboardStats?.devices.offline ?? 0 }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Devices Section -->
      <div class="space-y-6">
        <!-- Section header -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Cpu :size="20" class="text-primary" />
            </div>
            <div>
              <h2 class="text-xl font-bold text-text">Your Devices</h2>
              <p class="text-sm text-text-secondary">
                {{ devices.length }} device{{ devices.length !== 1 ? 's' : '' }} configured
              </p>
            </div>
          </div>

          <RouterLink 
            v-if="devices.length > 0"
            to="/devices"
            class="group flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            View all
            <ArrowRight :size="16" class="group-hover:translate-x-1 transition-transform" />
          </RouterLink>
        </div>

        <!-- Loading state -->
        <div v-if="isLoading" class="flex flex-col items-center justify-center py-24 rounded-2xl bg-surface/30 border border-dashed border-border">
          <div class="relative">
            <div class="absolute inset-0 bg-primary/20 blur-2xl animate-pulse" />
            <AppLoader size="lg" class="relative text-primary" />
          </div>
          <p class="mt-6 text-text-secondary font-medium">Loading your devices...</p>
        </div>

        <!-- Bento Magazine Grid Layout -->
        <div v-else-if="devices.length" class="space-y-4">
          <!-- Row 1: Featured device (wide) + second device stacked -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <!-- Featured card — 2 columns wide -->
            <div class="lg:col-span-2">
              <DynamicDeviceCard :device="devices[0]" :featured="true" />
            </div>
            <!-- Right column: second card + add widget -->
            <div class="flex flex-col gap-4">
              <DynamicDeviceCard v-if="devices[1]" :device="devices[1]" class="flex-1" />
              <!-- Add-device prompt when < 2 devices -->
              <RouterLink
                v-if="devices.length < 2"
                to="/devices/add"
                class="group flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 bg-surface/20 hover:bg-primary/5 transition-all duration-300 p-8 min-h-[160px]"
              >
                <div class="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <Plus :size="22" class="text-primary" />
                </div>
                <span class="text-sm font-semibold text-text-secondary group-hover:text-primary transition-colors">Connect Device</span>
              </RouterLink>
            </div>
          </div>

          <!-- Row 2+: Remaining devices in compact grid -->
          <div
            v-if="devices.length > 2"
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4"
          >
            <DynamicDeviceCard
              v-for="device in devices.slice(2)"
              :key="device.id"
              :device="device"
            />
          </div>
        </div>

        <!-- Premium empty state -->
        <div v-else class="relative overflow-hidden rounded-3xl border-2 border-dashed border-border py-20">
          <!-- Background decoration -->
          <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5" />
          <div class="absolute top-10 right-10 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
          <div class="absolute bottom-10 left-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl" />
          
          <div class="relative text-center">
            <!-- Icon with floating elements -->
            <div class="relative inline-block mb-8">
              <div class="absolute -top-6 -right-6 w-12 h-12 rounded-2xl bg-primary/10 rotate-12 animate-pulse" />
              <div class="absolute -bottom-4 -left-4 w-10 h-10 rounded-xl bg-primary/5 -rotate-12 animate-pulse delay-500" />
              
              <div class="relative w-28 h-28 rounded-3xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent flex items-center justify-center border-2 border-primary/20 shadow-2xl">
                <Sparkles class="w-14 h-14 text-primary" />
              </div>
            </div>

            <h3 class="text-2xl font-bold text-text mb-3">Ready to get started?</h3>
            <p class="text-text-secondary max-w-md mx-auto mb-8">
              Connect your first ESP32 device and start monitoring sensor data in real-time
            </p>

            <RouterLink to="/devices/add">
              <button class="group relative overflow-hidden px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-primary/90 text-white font-semibold shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/40 transition-all duration-300 hover:scale-105">
                <div class="absolute inset-0 bg-gradient-to-r from-white/0 via-white/30 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <span class="relative flex items-center gap-3">
                  <Zap :size="20" />
                  Add Your First Device
                  <ArrowRight :size="18" class="group-hover:translate-x-1 transition-transform" />
                </span>
              </button>
            </RouterLink>

            <!-- Quick features -->
            <div class="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <div class="relative group">
                <div class="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <div class="relative p-6 rounded-2xl bg-surface/50 backdrop-blur-sm border border-border group-hover:border-primary/30 transition-all">
                  <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/10 to-cyan-500/10 flex items-center justify-center mb-4">
                    <Activity :size="24" class="text-blue-500" />
                  </div>
                  <h4 class="font-semibold text-text mb-2">Real-time Data</h4>
                  <p class="text-sm text-text-secondary">Live sensor monitoring with instant updates</p>
                </div>
              </div>

              <div class="relative group">
                <div class="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <div class="relative p-6 rounded-2xl bg-surface/50 backdrop-blur-sm border border-border group-hover:border-primary/30 transition-all">
                  <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 flex items-center justify-center mb-4">
                    <TrendingUp :size="24" class="text-green-500" />
                  </div>
                  <h4 class="font-semibold text-text mb-2">Analytics</h4>
                  <p class="text-sm text-text-secondary">Visualize trends with interactive charts</p>
                </div>
              </div>

              <div class="relative group">
                <div class="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <div class="relative p-6 rounded-2xl bg-surface/50 backdrop-blur-sm border border-border group-hover:border-primary/30 transition-all">
                  <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 flex items-center justify-center mb-4">
                    <Zap :size="24" class="text-purple-500" />
                  </div>
                  <h4 class="font-semibold text-text mb-2">Smart Alerts</h4>
                  <p class="text-sm text-text-secondary">Get notified of critical events</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
