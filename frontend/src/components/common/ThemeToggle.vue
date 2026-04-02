<script setup lang="ts">
import { Moon, Sun, Monitor } from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme.store'

const themeStore = useThemeStore()
</script>

<template>
  <button
    class="p-2 rounded-lg text-text-secondary hover:text-text hover:bg-surface-hover transition-colors"
    :title="themeStore.isDark ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="themeStore.toggle()"
  >
    <Sun v-if="themeStore.isDark" :size="18" />
    <Moon v-else :size="18" />
  </button>
</template>
