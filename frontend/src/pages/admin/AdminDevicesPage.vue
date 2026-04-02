<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { Search, Cpu, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { adminApi } from '@/api/admin.api'
import { useToast } from '@/composables/useToast'
import AppCard from '@/components/common/AppCard.vue'
import AppInput from '@/components/common/AppInput.vue'
import AppBadge from '@/components/common/AppBadge.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { debounce } from 'lodash-es'

defineOptions({ layout: DashboardLayout })

const toast = useToast()
const devices = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const limit = 20
const search = ref('')
const statusFilter = ref('')
const isLoading = ref(false)

const totalPages = computed(() => Math.ceil(total.value / limit))

async function load() {
  isLoading.value = true
  try {
    const { data } = await adminApi.getDevices({
      page: page.value,
      limit,
      search: search.value || undefined,
      status: statusFilter.value || undefined,
    })
    if (data.success && data.data) {
      // Backend sends array directly in data, not { devices, total }
      devices.value = Array.isArray(data.data) ? data.data : []
      total.value = data.meta?.total ?? 0
    }
  } catch {
    toast.error('Failed to load devices')
  } finally {
    isLoading.value = false
  }
}

const debouncedLoad = debounce(load, 300)
watch(search, () => { page.value = 1; debouncedLoad() })
watch(statusFilter, () => { page.value = 1; load() })
watch(page, load)

onMounted(load)

const statusVariant: Record<string, any> = { ONLINE: 'success', ERROR: 'error', OFFLINE: 'default' }
</script>

<template>
  <div class="p-6 space-y-6">
    <div class="flex items-center justify-between flex-wrap gap-3">
      <div>
        <h1 class="text-2xl font-bold text-text">Devices</h1>
        <p class="text-sm text-text-secondary mt-1">{{ total }} total devices across all users</p>
      </div>
      <div class="flex items-center gap-2">
        <select
          v-model="statusFilter"
          class="h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary"
        >
          <option value="">All Statuses</option>
          <option value="ONLINE">Online</option>
          <option value="OFFLINE">Offline</option>
          <option value="ERROR">Error</option>
        </select>
        <div class="w-52">
          <AppInput v-model="search" placeholder="Search devices…">
            <template #prefix><Search :size="14" class="text-text-muted" /></template>
          </AppInput>
        </div>
      </div>
    </div>

    <AppCard :padding="false">
      <div v-if="isLoading" class="flex justify-center py-12">
        <AppLoader size="lg" class="text-primary" />
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="border-b border-default">
            <tr class="text-left">
              <th class="px-4 py-3 font-medium text-text-secondary">Device</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Owner</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Type</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Status</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Last Seen</th>
              <th class="px-4 py-3 font-medium text-text-secondary">MQTT Topic</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="d in devices"
              :key="d.id"
              class="border-b border-default/50 last:border-0 hover:bg-surface-active/30 transition-colors"
            >
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <Cpu :size="14" class="text-text-muted shrink-0" />
                  <div>
                    <div class="font-medium text-text">{{ d.name }}</div>
                    <div class="text-xs text-text-muted font-mono">{{ d.deviceId }}</div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="text-text-secondary">{{ d.user?.name ?? '—' }}</div>
                <div class="text-xs text-text-muted">{{ d.user?.email }}</div>
              </td>
              <td class="px-4 py-3 text-text-secondary">{{ d.type ?? '—' }}</td>
              <td class="px-4 py-3">
                <AppBadge :variant="statusVariant[d.status] ?? 'default'" :dot="true">{{ d.status }}</AppBadge>
              </td>
              <td class="px-4 py-3 text-xs text-text-muted">
                {{ d.lastSeenAt ? formatDistanceToNow(parseISO(d.lastSeenAt), { addSuffix: true }) : 'Never' }}
              </td>
              <td class="px-4 py-3">
                <code class="text-xs font-mono text-text-muted">{{ d.mqttTopic }}</code>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="totalPages > 1" class="flex items-center justify-between px-4 py-3 border-t border-default">
        <span class="text-xs text-text-muted">Page {{ page }} of {{ totalPages }}</span>
        <div class="flex gap-1">
          <button :disabled="page <= 1" @click="page--" class="p-1.5 rounded hover:bg-surface-active disabled:opacity-30 text-text-secondary">
            <ChevronLeft :size="15" />
          </button>
          <button :disabled="page >= totalPages" @click="page++" class="p-1.5 rounded hover:bg-surface-active disabled:opacity-30 text-text-secondary">
            <ChevronRight :size="15" />
          </button>
        </div>
      </div>
    </AppCard>
  </div>
</template>
