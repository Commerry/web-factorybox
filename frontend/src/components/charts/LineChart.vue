<script setup lang="ts">
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { useThemeStore } from '@/stores/theme.store'
import type { SensorData } from '@/types'

interface Props {
  data: SensorData[]
  sensorType?: string
  height?: number
  title?: string
}

const props = withDefaults(defineProps<Props>(), {
  height: 280,
})

const themeStore = useThemeStore()

const series = computed(() => [
  {
    name: props.sensorType ?? 'Value',
    data: props.data.map((d) => ({
      x: new Date(d.timestamp).getTime(),
      y: d.value,
    })),
  },
])

const chartOptions = computed(() => ({
  chart: {
    type: 'area',
    toolbar: { show: false },
    zoom: { enabled: false },
    background: 'transparent',
    animations: { enabled: true, speed: 300 },
    fontFamily: 'Inter, sans-serif',
  },
  theme: { mode: themeStore.isDark ? 'dark' : 'light' },
  colors: ['var(--color-primary)'],
  stroke: { curve: 'smooth', width: 2 },
  fill: {
    type: 'gradient',
    gradient: {
      shade: 'light',
      type: 'vertical',
      shadeIntensity: 0.2,
      opacityFrom: 0.4,
      opacityTo: 0.02,
    },
  },
  dataLabels: { enabled: false },
  grid: {
    borderColor: themeStore.isDark ? '#252b40' : '#e2e8f0',
    strokeDashArray: 4,
    xaxis: { lines: { show: false } },
  },
  xaxis: {
    type: 'datetime',
    labels: {
      datetimeFormatter: { hour: 'HH:mm', day: 'MM/dd' },
      style: { colors: themeStore.isDark ? '#4b5675' : '#94a3b8', fontSize: '11px' },
    },
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: {
    labels: {
      style: { colors: themeStore.isDark ? '#4b5675' : '#94a3b8', fontSize: '11px' },
      formatter: (val: number) => val.toFixed(1),
    },
  },
  tooltip: {
    theme: themeStore.isDark ? 'dark' : 'light',
    x: { format: 'dd MMM HH:mm' },
  },
  markers: { size: 0, hover: { size: 4 } },
}))
</script>

<template>
  <div>
    <p v-if="title" class="text-sm font-medium text-text-secondary mb-2">{{ title }}</p>
    <VueApexCharts
      type="area"
      :height="height"
      :options="chartOptions"
      :series="series"
    />
  </div>
</template>
