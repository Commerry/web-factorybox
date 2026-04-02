<script setup lang="ts">
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { useThemeStore } from '@/stores/theme.store'

interface Props {
  value: number
  min?: number
  max?: number
  unit?: string
  label?: string
  height?: number
}

const props = withDefaults(defineProps<Props>(), {
  min: 0,
  max: 100,
  height: 220,
})

const themeStore = useThemeStore()

const percentage = computed(() =>
  Math.min(100, Math.max(0, ((props.value - props.min) / (props.max - props.min)) * 100))
)

const series = computed(() => [percentage.value])

const chartOptions = computed(() => ({
  chart: {
    type: 'radialBar',
    toolbar: { show: false },
    background: 'transparent',
    fontFamily: 'Inter, sans-serif',
  },
  theme: { mode: themeStore.isDark ? 'dark' : 'light' },
  plotOptions: {
    radialBar: {
      startAngle: -135,
      endAngle: 135,
      hollow: { size: '68%' },
      track: {
        background: themeStore.isDark ? '#252b40' : '#f1f5f9',
        strokeWidth: '90%',
      },
      dataLabels: {
        name: {
          show: !!props.label,
          fontSize: '11px',
          color: themeStore.isDark ? '#4b5675' : '#94a3b8',
          offsetY: 22,
        },
        value: {
          show: true,
          fontSize: '22px',
          fontWeight: 700,
          color: themeStore.isDark ? '#e2e8f0' : '#0f172a',
          offsetY: -10,
          formatter: () => `${props.value.toFixed(1)}${props.unit ? '' : ''}`,
        },
      },
    },
  },
  colors: ['var(--color-primary)'],
  labels: [props.label ?? ''],
  stroke: { lineCap: 'round' },
}))
</script>

<template>
  <div class="flex flex-col items-center">
    <VueApexCharts
      type="radialBar"
      :height="height"
      :options="chartOptions"
      :series="series"
    />
    <p v-if="unit" class="text-xs text-text-muted -mt-2">{{ unit }}</p>
  </div>
</template>
