<script setup lang="ts">
import { ChevronUp, ChevronDown } from 'lucide-vue-next'

interface Column {
  key: string
  label: string
  sortable?: boolean
  width?: string
}

interface Props {
  columns: Column[]
  rows: Record<string, unknown>[]
  loading?: boolean
  sortKey?: string
  sortOrder?: 'asc' | 'desc'
  emptyText?: string
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  emptyText: 'No data available',
})

const emit = defineEmits<{
  sort: [key: string]
  rowClick: [row: Record<string, unknown>]
}>()
</script>

<template>
  <div class="w-full overflow-x-auto rounded-xl border border-default">
    <table class="w-full text-sm">
      <thead>
        <tr class="border-b border-default bg-bg-secondary">
          <th
            v-for="col in columns"
            :key="col.key"
            :style="col.width ? `width: ${col.width}` : ''"
            :class="[
              'px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide',
              col.sortable && 'cursor-pointer hover:text-text select-none',
            ]"
            @click="col.sortable && emit('sort', col.key)"
          >
            <div class="flex items-center gap-1">
              {{ col.label }}
              <span v-if="col.sortable" class="flex flex-col">
                <ChevronUp
                  :size="12"
                  :class="sortKey === col.key && sortOrder === 'asc' ? 'text-primary' : 'text-text-muted'"
                />
                <ChevronDown
                  :size="12"
                  :class="sortKey === col.key && sortOrder === 'desc' ? 'text-primary' : 'text-text-muted'"
                />
              </span>
            </div>
          </th>
        </tr>
      </thead>
      <tbody>
        <!-- Loading -->
        <tr v-if="loading">
          <td :colspan="columns.length" class="py-10 text-center text-text-muted">
            <div class="flex items-center justify-center gap-2">
              <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              Loading...
            </div>
          </td>
        </tr>
        <!-- Empty -->
        <tr v-else-if="!rows.length">
          <td :colspan="columns.length" class="py-10 text-center text-text-muted text-sm">
            {{ emptyText }}
          </td>
        </tr>
        <!-- Data rows -->
        <tr
          v-else
          v-for="(row, i) in rows"
          :key="i"
          class="border-b border-default last:border-0 hover:bg-surface-hover transition-colors duration-100 cursor-pointer"
          @click="emit('rowClick', row)"
        >
          <td
            v-for="col in columns"
            :key="col.key"
            class="px-4 py-3 text-text"
          >
            <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
              {{ row[col.key] }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
