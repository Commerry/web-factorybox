<script setup lang="ts">
import { computed } from 'vue'
import AppLoader from './AppLoader.vue'

interface Props {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  loading?: boolean
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  block?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  loading: false,
  disabled: false,
  type: 'button',
  block: false,
})

const classes = computed(() => {
  const base = [
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg',
    'transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    props.block ? 'w-full' : '',
  ]

  const sizes = {
    xs: 'text-xs px-2.5 py-1.5',
    sm: 'text-sm px-3.5 py-2',
    md: 'text-sm px-4 py-2.5',
    lg: 'text-base px-5 py-3',
  }

  const variants = {
    primary: 'bg-primary text-white hover:bg-primary-dark shadow-sm hover:shadow-md',
    secondary: 'bg-surface text-text border border-default hover:bg-surface-hover shadow-sm',
    ghost: 'text-text-secondary hover:text-text hover:bg-surface-hover',
    danger: 'bg-error text-white hover:opacity-90 shadow-sm',
    success: 'bg-success text-white hover:opacity-90 shadow-sm',
  }

  return [...base, sizes[props.size], variants[props.variant]]
})
</script>

<template>
  <button
    :class="classes"
    :type="type"
    :disabled="disabled || loading"
  >
    <AppLoader v-if="loading" size="sm" class="text-current" />
    <slot />
  </button>
</template>
