<script setup lang="ts">
interface Props {
  padding?: boolean
  hover?: boolean
  noBorder?: boolean
}

withDefaults(defineProps<Props>(), {
  padding: true,
  hover: false,
  noBorder: false,
})
</script>

<template>
  <div
    :class="[
      'rounded-xl bg-surface transition-theme',
      !noBorder && 'border border-default',
      padding && 'p-5',
      hover && 'hover:shadow-card-hover hover:border-primary/30 cursor-pointer transition-shadow duration-200',
      'shadow-card dark:shadow-card-dark',
    ]"
  >
    <slot />
  </div>
</template>
