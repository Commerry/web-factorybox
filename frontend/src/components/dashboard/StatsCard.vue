<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  title: string
  value: string | number
  subtitle?: string
  icon?: unknown
  trend?: number
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error'
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
})

const variantStyles = {
  default: { bg: 'bg-surface-hover', icon: 'text-text-secondary' },
  primary: { bg: 'bg-primary-bg', icon: 'text-primary' },
  success: { bg: 'bg-success-bg', icon: 'text-success' },
  warning: { bg: 'bg-warning-bg', icon: 'text-warning' },
  error: { bg: 'bg-error-bg', icon: 'text-error' },
}

const style = computed(() => variantStyles[props.variant])
</script>

<template>
  <div class="rounded-xl bg-surface border border-default p-5 shadow-card dark:shadow-card-dark">
    <div class="flex items-start justify-between gap-4">
      <div class="flex-1 min-w-0">
        <p class="text-xs font-medium text-text-secondary uppercase tracking-wide mb-2">{{ title }}</p>
        <p class="text-2xl font-bold text-text leading-none">{{ value }}</p>
        <p v-if="subtitle" class="text-xs text-text-muted mt-1.5">{{ subtitle }}</p>
      </div>
      <div v-if="icon" :class="['w-10 h-10 rounded-xl flex items-center justify-center shrink-0', style.bg]">
        <component :is="icon" :size="20" :class="style.icon" />
      </div>
    </div>
    <div v-if="trend !== undefined" class="mt-3 flex items-center gap-1 text-xs">
      <span :class="trend >= 0 ? 'text-success' : 'text-error'">
        {{ trend >= 0 ? '+' : '' }}{{ trend }}%
      </span>
      <span class="text-text-muted">vs last period</span>
    </div>
  </div>
</template>
