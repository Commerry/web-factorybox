<script setup lang="ts">
import { computed } from 'vue'
import { Thermometer, Droplets, Wind, Flame, Zap, Gauge, Activity } from 'lucide-vue-next'

interface Props {
  type: string
  value: number | undefined
  unit?: string | null
  compact?: boolean
}

const props = defineProps<Props>()

const sensorConfig: Record<string, { label: string; icon: unknown; color: string }> = {
  temperature: { label: 'Temperature', icon: Thermometer, color: 'text-rose-500' },
  humidity: { label: 'Humidity', icon: Droplets, color: 'text-blue-500' },
  smoke: { label: 'Smoke', icon: Wind, color: 'text-amber-500' },
  gas: { label: 'Gas', icon: Flame, color: 'text-orange-500' },
  co2: { label: 'CO\u2082', icon: Wind, color: 'text-purple-500' },
  pressure: { label: 'Pressure', icon: Gauge, color: 'text-indigo-500' },
  voltage: { label: 'Voltage', icon: Zap, color: 'text-yellow-500' },
  current: { label: 'Current', icon: Zap, color: 'text-yellow-600' },
  pm25: { label: 'PM2.5', icon: Wind, color: 'text-teal-500' },
  pm10: { label: 'PM10', icon: Wind, color: 'text-cyan-500' },
}

const config = computed(() => {
  const key = props.type?.toLowerCase()
  return sensorConfig[key] ?? { label: props.type, icon: Activity, color: 'text-text-secondary' }
})

const formattedValue = computed(() => {
  if (props.value === undefined || props.value === null) return '—'
  return typeof props.value === 'number' ? props.value.toFixed(1) : props.value
})
</script>

<template>
  <div class="bg-bg-secondary rounded-lg p-2.5 flex items-center gap-2">
    <component :is="config.icon" :size="14" :class="['shrink-0', config.color]" />
    <div class="min-w-0">
      <p class="text-[10px] text-text-muted truncate">{{ config.label }}</p>
      <p class="text-sm font-semibold text-text leading-tight">
        {{ formattedValue }}
        <span class="text-[11px] font-normal text-text-muted ml-0.5">{{ unit }}</span>
      </p>
    </div>
  </div>
</template>
