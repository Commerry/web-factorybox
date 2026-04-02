<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { RouterView, useRoute, RouterLink } from 'vue-router'
import {
  LayoutDashboard, Cpu, History, Settings, LogOut,
  Menu, X, ChevronRight, Bell, User as UserIcon,
  MonitorCheck, ShieldCheck, Search, ChevronDown, Circle,
  Key, Wifi, FolderKey
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { useWebSocket } from '@/composables/useWebSocket'
import ThemeToggle from '@/components/common/ThemeToggle.vue'
import AppBadge from '@/components/common/AppBadge.vue'

const authStore = useAuthStore()
const themeStore = useThemeStore()
const route = useRoute()
const { connected, connect } = useWebSocket()

connect()

const mobileSidebarOpen = ref(false)
const showUserDropdown = ref(false)

// Close mobile sidebar on route change
watch(() => route.path, () => { 
  mobileSidebarOpen.value = false 
  showUserDropdown.value = false
})

interface NavSection {
  label?: string
  items: Array<{
    name: string
    path: string
    icon: any
    badge?: string
  }>
}

// Icon gradient colors for premium look
const iconGradients: Record<string, string> = {
  Dashboard: 'from-blue-500 to-cyan-500',
  'My Devices': 'from-purple-500 to-pink-500',
  'All Devices': 'from-green-500 to-emerald-500',
  Users: 'from-orange-500 to-red-500',
  Licenses: 'from-yellow-500 to-orange-500',
  'API Management': 'from-indigo-500 to-purple-500',
  History: 'from-teal-500 to-cyan-500',
  Settings: 'from-gray-500 to-slate-500',
  Devices: 'from-purple-500 to-pink-500',
}

const navigation = computed<NavSection[]>(() => {
  const userNav: NavSection[] = [
    {
      label: 'MENU',
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Devices', path: '/devices', icon: Cpu },
        { name: 'History', path: '/history', icon: History },
        { name: 'Settings', path: '/settings', icon: Settings },
      ]
    }
  ]

  const adminNav: NavSection[] = [
    {
      label: 'TOOLS',
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'My Devices', path: '/devices', icon: Cpu },
        { name: 'All Devices', path: '/admin/devices', icon: MonitorCheck },
        { name: 'Users', path: '/admin/users', icon: UserIcon },
        { name: 'Licenses', path: '/admin/licenses', icon: ShieldCheck },
        { name: 'API Management', path: '/admin/api-management', icon: FolderKey },
        { name: 'History', path: '/history', icon: History },
        { name: 'Settings', path: '/settings', icon: Settings },
      ]
    }
  ]

  return authStore.isAdmin ? adminNav : userNav
})

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(path + '/')
}

const pageTitle = computed(() => {
  for (const section of navigation.value) {
    const item = section.items.find((n) => isActive(n.path))
    if (item) return item.name
  }
  return 'FactoryBox'
})

function handleLogout() {
  authStore.logout()
}
</script>

<template>
  <div class="flex h-screen bg-bg overflow-hidden transition-theme">
    <!-- ─── Mobile sidebar overlay ──────────────────── -->
    <Transition name="fade">
      <div
        v-if="mobileSidebarOpen"
        class="fixed inset-0 z-40 bg-black/50 lg:hidden"
        @click="mobileSidebarOpen = false"
      />
    </Transition>

    <!-- ─── Sidebar ─────────────────────────────────── -->
    <aside
      :class="[
        'fixed lg:relative z-50 lg:z-auto flex flex-col h-full bg-surface border-r border-default transition-all duration-300',
        mobileSidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0 w-64',
      ]"
    >
      <!-- Logo -->
      <div class="flex items-center h-16 px-5 border-b border-default shrink-0">
        <div class="flex items-center gap-3">
          <!-- Premium Gradient Logo Icon -->
          <div class="relative group">
            <!-- Glow effect -->
            <div class="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 opacity-75 blur-md group-hover:opacity-100 transition-opacity duration-300"></div>
            <!-- Icon container -->
            <div class="relative w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center shrink-0 shadow-lg shadow-purple-500/50 group-hover:shadow-purple-500/80 group-hover:scale-110 transition-all duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-white drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
          <!-- Premium Text -->
          <div>
            <div class="relative">
              <!-- Gradient text with animation -->
              <span class="text-lg font-black tracking-tight bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent animate-gradient bg-300% font-display">
                FactoryBox
              </span>
            </div>
            <p class="text-xs font-semibold text-text-muted tracking-wide">IoT Monitor</p>
          </div>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 py-4 overflow-y-auto overflow-x-hidden px-3">
        <div v-for="(section, idx) in navigation" :key="idx" class="mb-5">
          <!-- Section label -->
          <div v-if="section.label" class="px-3 mb-2">
            <p class="text-xs font-semibold text-text-muted uppercase tracking-wider">
              {{ section.label }}
            </p>
          </div>

          <!-- Section items -->
          <div class="space-y-0.5">
            <RouterLink
              v-for="item in section.items"
              :key="item.path"
              :to="item.path"
              :class="[
                'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 overflow-hidden',
                isActive(item.path)
                  ? 'bg-gradient-to-r ' + (iconGradients[item.name] || 'from-primary to-primary/80') + ' text-white shadow-lg hover:shadow-xl'
                  : 'text-text-secondary hover:text-text hover:bg-surface-hover',
              ]"
            >
              <!-- Shine effect on active -->
              <div 
                v-if="isActive(item.path)"
                class="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"
              ></div>
              
              <!-- Icon with gradient background wrapper (inactive state) -->
              <div 
                v-if="!isActive(item.path)"
                class="relative shrink-0"
              >
                <!-- Gradient glow effect on hover -->
                <div 
                  :class="[
                    'absolute -inset-1 rounded-lg bg-gradient-to-br opacity-0 blur-md',
                    'group-hover:opacity-40 transition-all duration-300',
                    iconGradients[item.name] || 'from-primary to-primary/80'
                  ]"
                ></div>
                <!-- Icon -->
                <component 
                  :is="item.icon" 
                  :size="18" 
                  class="relative transition-all duration-300 group-hover:scale-110 group-hover:rotate-3"
                />
              </div>
              
              <!-- Icon (active state - white with drop shadow) -->
              <component 
                v-if="isActive(item.path)"
                :is="item.icon" 
                :size="18" 
                class="relative shrink-0 text-white z-10 drop-shadow-lg transition-transform duration-300 group-hover:scale-110"
              />
              
              <span class="relative flex-1 z-10">{{ item.name }}</span>
              <span 
                v-if="item.badge" 
                class="relative z-10 px-1.5 py-0.5 text-xs rounded bg-white/20 text-white font-semibold"
              >
                {{ item.badge }}
              </span>
            </RouterLink>
          </div>
        </div>
      </nav>

      <!-- Bottom: Connection + User -->
      <div class="border-t border-default p-4 shrink-0 space-y-3">
        <!-- Connection indicator -->
        <div class="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-bg">
          <span
            :class="[
              'w-2 h-2 rounded-full shrink-0',
              connected ? 'bg-success animate-pulse' : 'bg-error'
            ]"
          />
          <span class="text-xs font-medium text-text-secondary">
            {{ connected ? 'Live connected' : 'Disconnected' }}
          </span>
        </div>

        <!-- User card -->
        <div class="px-3 py-2.5 rounded-lg bg-bg">
          <div class="flex items-center gap-3 mb-3">
            <div class="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0 text-white font-bold text-sm">
              {{ authStore.user?.name?.charAt(0).toUpperCase() }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-text truncate">{{ authStore.user?.name }}</p>
              <p class="text-xs text-text-muted truncate">{{ authStore.user?.email }}</p>
            </div>
          </div>
          <button
            @click="handleLogout"
            class="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-sm font-medium text-error hover:bg-error-bg transition-colors"
          >
            <LogOut :size="16" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- ─── Main content ────────────────────────────── -->
    <div class="flex flex-col flex-1 overflow-hidden min-w-0">
      <!-- Header -->
      <header class="h-16 flex items-center gap-4 px-4 lg:px-6 border-b border-default bg-surface shrink-0">
        <!-- Mobile menu toggle -->
        <button
          class="lg:hidden p-2 rounded-lg text-text-secondary hover:text-text hover:bg-surface-hover transition-colors"
          @click="mobileSidebarOpen = true"
        >
          <Menu :size="20" />
        </button>

        <!-- Page title -->
        <div class="flex-1 min-w-0 flex items-center gap-3">
          <h1 class="text-lg font-bold text-text truncate">{{ pageTitle }}</h1>
          <AppBadge v-if="authStore.isAdmin" variant="primary" size="sm">Admin</AppBadge>
        </div>

        <!-- Right actions -->
        <div class="flex items-center gap-2">
          <!-- Search (placeholder) -->
          <button class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-default hover:border-primary/50 text-text-muted hover:text-text transition-colors">
            <Search :size="16" />
            <span class="text-sm">Search...</span>
          </button>

          <!-- Notifications -->
          <button class="relative p-2 rounded-lg text-text-secondary hover:text-text hover:bg-surface-hover transition-colors">
            <Bell :size="18" />
            <span class="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"></span>
          </button>

          <!-- Theme toggle -->
          <ThemeToggle />
        </div>
      </header>

      <!-- Page content -->
      <main class="flex-1 overflow-y-auto bg-bg p-4 lg:p-6">
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<style scoped>
/* Page transitions */
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* Fade transition for mobile overlay */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
