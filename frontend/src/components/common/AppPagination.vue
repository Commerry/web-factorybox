<script setup lang="ts">
interface Props {
  total: number
  page: number
  limit: number
  totalPages: number
}

defineProps<Props>()
const emit = defineEmits<{ change: [page: number] }>()
</script>

<template>
  <div class="flex items-center justify-between gap-4 text-sm">
    <span class="text-text-secondary">
      Showing {{ (page - 1) * limit + 1 }}–{{ Math.min(page * limit, total) }} of {{ total }}
    </span>
    <div class="flex items-center gap-1">
      <button
        class="px-3 py-1.5 rounded-lg border border-default text-text-secondary hover:text-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        :disabled="page <= 1"
        @click="emit('change', page - 1)"
      >
        Previous
      </button>
      <button
        v-for="p in totalPages"
        :key="p"
        :class="[
          'w-9 h-9 rounded-lg text-sm font-medium transition-colors',
          p === page
            ? 'bg-primary text-white'
            : 'border border-default text-text-secondary hover:text-text hover:bg-surface-hover',
        ]"
        @click="emit('change', p)"
      >
        {{ p }}
      </button>
      <button
        class="px-3 py-1.5 rounded-lg border border-default text-text-secondary hover:text-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        :disabled="page >= totalPages"
        @click="emit('change', page + 1)"
      >
        Next
      </button>
    </div>
  </div>
</template>
