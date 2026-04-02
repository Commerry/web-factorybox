<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { MapPin, Cpu, Wifi, WifiOff, AlertCircle, Clock } from 'lucide-vue-next'
import { useDeviceStore } from '@/stores/device.store'
import type { Device, SensorReading } from '@/types'
import AppBadge from '@/components/common/AppBadge.vue'
import SensorValue from './SensorValue.vue'
import { formatDistanceToNow } from 'date-fns'

const props = defineProps<{ device: Device }>()

const deviceStore = useDeviceStore()

const liveSensors = computed(() => deviceStore.getLiveSensors(props.device.id))

const sensors = computed((): SensorReading[] => {
  if (liveSensors.value.length) return liveSensors.value
  return (props.device.sensorData?.slice(0, 4) ?? []).map((s) => ({
    type: s.sensorType,
    value: s.value,
    unit: s.unit ?? undefined,
  }))
})

const statusVariant = computed(() => {
  switch (props.device.status) {
    case 'ONLINE': return 'success'
    case 'ERROR': return 'error'
    default: return 'default'
  }
})

const statusIcon = computed(() => {
  switch (props.device.status) {
    case 'ONLINE': return Wifi
    case 'ERROR': return AlertCircle
    default: return WifiOff
  }
})

const lastSeen = computed(() => {
  if (!props.device.lastSeenAt) return 'Never'
  return formatDistanceToNow(new Date(props.device.lastSeenAt), { addSuffix: true })
})
</script>

<template>
  <RouterLink
    :to="`/devices/${device.id}`"
    class="block group"
  >
    <div
      class="rounded-xl bg-surface border border-default p-4 shadow-card dark:shadow-card-dark
             hover:border-primary/30 hover:shadow-card-hover transition-all duration-200"
    >
      <!-- Header -->
      <div class="flex items-start justify-between gap-2 mb-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <div
            :class="[
              'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
              device.status === 'ONLINE' ? 'bg-success-bg text-success' :
              device.status === 'ERROR' ? 'bg-error-bg text-error' :
              'bg-surface-active text-text-muted'
            ]"
          >
            <Cpu :size="18" />
          </div>
          <div class="min-w-0">
            <p class="text-sm font-semibold text-text truncate group-hover:text-primary transition-colors">
              {{ device.name }}
            </p>
            <p v-if="device.location" class="text-xs text-text-muted flex items-center gap-1 mt-0.5">
              <MapPin :size="10" />
              <span class="truncate">{{ device.location }}</span>
            </p>
          </div>
        </div>
        <AppBadge :variant="statusVariant" :dot="true" size="sm">
          {{ device.status }}
        </AppBadge>
      </div>

      <!-- Sensor values -->
      <div v-if="sensors.length" class="grid grid-cols-2 gap-2 mt-3">
        <SensorValue
          v-for="sensor in sensors.slice(0, 4)"
          :key="sensor.type"
          :type="sensor.type"
          :value="sensor.value"
          :unit="sensor.unit"
        />
      </div>
      <div v-else class="text-xs text-text-muted text-center py-3">
        No sensor data yet
      </div>

      <!-- Footer -->
      <div class="flex items-center gap-1 mt-3 pt-3 border-t border-default">
        <Clock :size="11" class="text-text-muted" />
        <span class="text-[11px] text-text-muted">{{ lastSeen }}</span>
      </div>
    </div>
  </RouterLink>
</template>
