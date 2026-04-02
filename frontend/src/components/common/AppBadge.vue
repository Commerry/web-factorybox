<script setup lang="ts">
import { computed } from 'vue'

type Variant = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
type Size = 'sm' | 'md'

interface Props {
  variant?: Variant
  size?: Size
  dot?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  size: 'md',
  dot: false,
})

const classes = computed(() => {
  const base = 'inline-flex items-center gap-1.5 font-medium rounded-full'

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  }

  const variants: Record<Variant, string> = {
    default: 'bg-surface-active text-text-secondary',
    primary: 'bg-primary-bg text-primary',
    success: 'bg-success-bg text-success',
    warning: 'bg-warning-bg text-warning',
    error: 'bg-error-bg text-error',
    info: 'bg-info-bg text-info',
  }

  return [base, sizes[props.size], variants[props.variant]]
})

const dotColors: Record<Variant, string> = {
  default: 'bg-text-muted',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  info: 'bg-info',
}
</script>

<template>
  <span :class="classes">
    <span
      v-if="dot"
      :class="['w-1.5 h-1.5 rounded-full shrink-0', dotColors[variant ?? 'default']]"
    />
    <slot />
  </span>
</template>
