<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { BarChart2, Download, Filter, CalendarDays, Layers } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useDeviceStore } from '@/stores/device.store'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { dataApi } from '@/api/data.api'
import type { SensorData, Device } from '@/types'
import AppCard from '@/components/common/AppCard.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import AppTable from '@/components/common/AppTable.vue'
import LineChart from '@/components/charts/LineChart.vue'
import { format, subDays, parseISO } from 'date-fns'

defineOptions({ layout: DashboardLayout })

const deviceStore = useDeviceStore()
const authStore = useAuthStore()
const toast = useToast()

const selectedDeviceId = ref('')
const selectedSensor = ref('')
const dateFrom = ref(format(subDays(new Date(), 1), "yyyy-MM-dd'T'HH:mm"))
const dateTo = ref(format(new Date(), "yyyy-MM-dd'T'HH:mm"))
const isLoading = ref(false)
const historyRows = ref<SensorData[]>([])
const exporting = ref(false)

const maxHistoryDays = computed(() => authStore.user?.license?.historyDays ?? 7)

const devices = computed(() => deviceStore.devices)

const sensorTypes = computed(() => {
  const types = new Set<string>()
  historyRows.value.forEach((r) => types.add(r.sensorType))
  return Array.from(types)
})

const filteredRows = computed(() =>
  selectedSensor.value
    ? historyRows.value.filter((r) => r.sensorType === selectedSensor.value)
    : historyRows.value
)

const chartData = computed(() => filteredRows.value)

const tableColumns = [
  { key: 'timestamp', label: 'Time' },
  { key: 'sensorType', label: 'Sensor' },
  { key: 'value', label: 'Value' },
  { key: 'unit', label: 'Unit' },
]

const tableRows = computed(() =>
  filteredRows.value.slice(0, 500).map((r) => ({
    timestamp: format(parseISO(r.timestamp as unknown as string), 'dd MMM yyyy HH:mm:ss'),
    sensorType: r.sensorType,
    value: r.value,
    unit: r.unit ?? '—',
  }))
)

async function query() {
  if (!selectedDeviceId.value) return
  isLoading.value = true
  historyRows.value = []
  try {
    const { data } = await dataApi.getHistory(selectedDeviceId.value, {
      sensorType: selectedSensor.value || undefined,
      from: new Date(dateFrom.value).toISOString(),
      to: new Date(dateTo.value).toISOString(),
      limit: 1000,
    })
    if (data.success && data.data) {
      historyRows.value = data.data.data
    }
  } catch {
    toast.error('Failed to load history data')
  } finally {
    isLoading.value = false
  }
}

async function exportData(fmt: 'json' | 'csv') {
  if (!selectedDeviceId.value) return
  exporting.value = true
  try {
    const url = dataApi.exportUrl(selectedDeviceId.value, {
      sensorType: selectedSensor.value || undefined,
      from: new Date(dateFrom.value).toISOString(),
      to: new Date(dateTo.value).toISOString(),
      format: fmt,
    })
    window.open(url, '_blank')
  } finally {
    exporting.value = false
  }
}

function resetDateRange(days: number) {
  dateTo.value = format(new Date(), "yyyy-MM-dd'T'HH:mm")
  dateFrom.value = format(subDays(new Date(), days), "yyyy-MM-dd'T'HH:mm")
}

onMounted(async () => {
  await deviceStore.fetchDevices()
  if (devices.value.length) selectedDeviceId.value = devices.value[0].id
})

watch(selectedDeviceId, () => {
  historyRows.value = []
  selectedSensor.value = ''
})
</script>

<template>
  <div class="relative min-h-screen">
    <!-- Subtle Background Gradient -->
    <div class="fixed inset-0 -z-10">
      <div class="absolute inset-0 bg-gradient-to-br from-bg via-bg to-bg" />
      <div class="absolute top-[10%] left-[5%] w-[450px] h-[450px] bg-gradient-to-br from-green-500/10 via-emerald-500/6 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 10s;" />
      <div class="absolute bottom-[15%] right-[10%] w-[400px] h-[400px] bg-gradient-to-tr from-orange-500/8 via-yellow-500/5 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 12s; animation-delay: 1.5s;" />
    </div>
    
    <div class="relative p-6 space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-text">History</h1>
      <p class="text-sm text-text-secondary mt-1">
        Query historical sensor data (up to {{ maxHistoryDays }} days on your plan)
      </p>
    </div>

    <!-- Filters -->
    <AppCard>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Device -->
        <div>
          <label class="block text-xs font-medium text-text-secondary mb-1.5">Device</label>
          <div class="relative">
            <select
              v-model="selectedDeviceId"
              class="w-full h-9 pl-8 pr-3 rounded-lg border border-default bg-bg text-text text-sm appearance-none focus:outline-none focus:border-primary"
            >
              <option value="" disabled>Select device…</option>
              <option v-for="d in devices" :key="d.id" :value="d.id">{{ d.name }}</option>
            </select>
            <Layers :size="13" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          </div>
        </div>

        <!-- Sensor type -->
        <div>
          <label class="block text-xs font-medium text-text-secondary mb-1.5">Sensor Type</label>
          <div class="relative">
            <select
              v-model="selectedSensor"
              class="w-full h-9 pl-8 pr-3 rounded-lg border border-default bg-bg text-text text-sm appearance-none focus:outline-none focus:border-primary"
            >
              <option value="">All sensors</option>
              <option v-for="t in sensorTypes" :key="t" :value="t">{{ t }}</option>
            </select>
            <Filter :size="13" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          </div>
        </div>

        <!-- From -->
        <div>
          <label class="block text-xs font-medium text-text-secondary mb-1.5">From</label>
          <input
            v-model="dateFrom"
            type="datetime-local"
            class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <!-- To -->
        <div>
          <label class="block text-xs font-medium text-text-secondary mb-1.5">To</label>
          <input
            v-model="dateTo"
            type="datetime-local"
            class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      <!-- Quick range + actions -->
      <div class="mt-4 flex items-center justify-between flex-wrap gap-3">
        <div class="flex gap-2 flex-wrap">
          <button
            v-for="r in [{ label: '1h', hours: 1/24 }, { label: '6h', hours: 6/24 }, { label: '24h', hours: 1 }, { label: '3d', hours: 3 }, { label: '7d', hours: 7 }]"
            :key="r.label"
            @click="resetDateRange(r.hours)"
            class="px-2.5 py-1 rounded-lg text-xs border border-default text-text-secondary hover:border-primary hover:text-primary transition-colors"
          >
            {{ r.label }}
          </button>
        </div>
        <div class="flex gap-2">
          <AppButton variant="ghost" size="sm" :loading="exporting" @click="exportData('csv')">
            <Download :size="13" />CSV
          </AppButton>
          <AppButton variant="ghost" size="sm" :loading="exporting" @click="exportData('json')">
            <Download :size="13" />JSON
          </AppButton>
          <AppButton variant="primary" size="sm" :loading="isLoading" :disabled="!selectedDeviceId" @click="query">
            <BarChart2 :size="13" />Query
          </AppButton>
        </div>
      </div>
    </AppCard>

    <!-- Chart -->
    <AppCard v-if="isLoading || chartData.length">
      <div v-if="isLoading" class="flex justify-center py-12">
        <AppLoader size="lg" class="text-primary" />
      </div>
      <LineChart
        v-else-if="chartData.length"
        :data="chartData"
        :sensorType="selectedSensor || 'value'"
        :title="selectedSensor || 'Sensor Data'"
        :height="300"
      />
    </AppCard>

    <!-- Table -->
    <AppCard v-if="!isLoading && tableRows.length">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-sm font-semibold text-text">
          Records
          <span class="ml-1.5 text-xs font-normal text-text-muted">({{ filteredRows.length }} total, showing {{ tableRows.length }})</span>
        </h2>
      </div>
      <AppTable :columns="tableColumns" :rows="tableRows" />
    </AppCard>

    <!-- Empty -->
    <div v-if="!isLoading && selectedDeviceId && !historyRows.length && !isLoading" class="text-center py-12 text-text-muted">
      <CalendarDays :size="40" class="mx-auto mb-3 opacity-30" />
      <p class="text-sm">No data in selected range. Try querying first.</p>
    </div>
    </div>
  </div>
</template>
