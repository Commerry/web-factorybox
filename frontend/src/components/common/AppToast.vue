<script setup lang="ts">
import { TransitionGroup } from 'vue'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-vue-next'
import { useNotificationStore } from '@/stores/notification.store'
import type { Notification } from '@/types'

const store = useNotificationStore()

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

const styles = {
  success: 'border-success/30 bg-success-bg text-success',
  error: 'border-error/30 bg-error-bg text-error',
  warning: 'border-warning/30 bg-warning-bg text-warning',
  info: 'border-info/30 bg-info-bg text-info',
}
</script>

<template>
  <div
    class="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none max-w-sm w-full px-4"
    aria-live="polite"
  >
    <TransitionGroup name="toast-list">
      <div
        v-for="n in store.notifications"
        :key="n.id"
        :class="[
          'pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg bg-surface',
          'backdrop-blur-sm animate-fade-in',
          styles[n.type],
        ]"
      >
        <component :is="icons[n.type]" :size="18" class="shrink-0 mt-0.5" />
        <div class="flex-1 min-w-0">
          <p class="text-sm font-semibold text-text">{{ n.title }}</p>
          <p v-if="n.message" class="text-xs text-text-secondary mt-0.5">{{ n.message }}</p>
        </div>
        <button
          class="shrink-0 p-0.5 rounded text-text-muted hover:text-text transition-colors"
          @click="store.remove(n.id)"
        >
          <X :size="14" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-list-enter-active,
.toast-list-leave-active {
  transition: all 0.25s ease;
}
.toast-list-enter-from {
  opacity: 0;
  transform: translateX(20px);
}
.toast-list-leave-to {
  opacity: 0;
  transform: translateX(20px);
  max-height: 0;
  margin-bottom: 0;
}
</style>
