<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Users, Monitor, Database, TrendingUp, Activity } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { adminApi } from '@/api/admin.api'
import { useToast } from '@/composables/useToast'
import AppCard from '@/components/common/AppCard.vue'
import AppBadge from '@/components/common/AppBadge.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import { format, parseISO } from 'date-fns'

defineOptions({ layout: DashboardLayout })

const toast = useToast()
const stats = ref<any>(null)
const recentUsers = ref<any[]>([])
const isLoading = ref(true)

async function load() {
  isLoading.value = true
  try {
    const [statsRes, usersRes] = await Promise.all([
      adminApi.getStats(),
      adminApi.getUsers({ page: 1, limit: 10 }),
    ])
    if (statsRes.data.success) stats.value = statsRes.data.data
    if (usersRes.data.success) recentUsers.value = usersRes.data.data?.users ?? []
  } catch {
    toast.error('Failed to load admin data')
  } finally {
    isLoading.value = false
  }
}

const statCards = computed(() => [
  { label: 'Total Users', value: stats.value?.totalUsers ?? 0, icon: Users, color: 'text-primary' },
  { label: 'Total Devices', value: stats.value?.totalDevices ?? 0, icon: Monitor, color: 'text-success' },
  { label: 'Online Devices', value: stats.value?.onlineDevices ?? 0, icon: Activity, color: 'text-warning' },
  { label: 'Data Points (24h)', value: stats.value?.dataPointsToday ?? 0, icon: Database, color: 'text-info' },
])

onMounted(load)
</script>

<template>
  <div class="p-6 space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-text">Admin Dashboard</h1>
      <p class="text-sm text-text-secondary mt-1">Platform overview and system health</p>
    </div>

    <div v-if="isLoading" class="flex justify-center py-16">
      <AppLoader size="lg" class="text-primary" />
    </div>

    <template v-else>
      <!-- Stats -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AppCard v-for="s in statCards" :key="s.label" :padding="false" class="p-4">
          <div class="flex items-center gap-3">
            <div :class="['w-9 h-9 rounded-xl bg-surface-active flex items-center justify-center shrink-0', s.color]">
              <component :is="s.icon" :size="18" />
            </div>
            <div>
              <p class="text-xl font-bold text-text">{{ s.value.toLocaleString() }}</p>
              <p class="text-xs text-text-muted">{{ s.label }}</p>
            </div>
          </div>
        </AppCard>
      </div>

      <!-- Recent users -->
      <AppCard>
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-semibold text-text">Recent Users</h2>
          <router-link to="/admin/users" class="text-xs text-primary hover:underline">View all</router-link>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left border-b border-default">
                <th class="pb-2 pr-4 font-medium text-text-secondary">Name</th>
                <th class="pb-2 pr-4 font-medium text-text-secondary">Email</th>
                <th class="pb-2 pr-4 font-medium text-text-secondary">Role</th>
                <th class="pb-2 pr-4 font-medium text-text-secondary">Devices</th>
                <th class="pb-2 font-medium text-text-secondary">Joined</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in recentUsers" :key="u.id" class="border-b border-default/50 last:border-0">
                <td class="py-2.5 pr-4 text-text">{{ u.name }}</td>
                <td class="py-2.5 pr-4 text-text-secondary">{{ u.email }}</td>
                <td class="py-2.5 pr-4">
                  <AppBadge :variant="u.role === 'ADMIN' ? 'warning' : 'default'">{{ u.role }}</AppBadge>
                </td>
                <td class="py-2.5 pr-4 text-text-secondary">{{ u._count?.devices ?? 0 }}</td>
                <td class="py-2.5 text-text-muted text-xs">{{ format(parseISO(u.createdAt), 'dd MMM yyyy') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </AppCard>
    </template>
  </div>
</template>
