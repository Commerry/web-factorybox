<script setup lang="ts">
import { useRouter } from 'vue-router'
import { Home, AlertCircle } from 'lucide-vue-next'
import AppButton from '@/components/common/AppButton.vue'

const router = useRouter()
</script>

<template>
  <div class="min-h-screen bg-bg flex items-center justify-center px-4">
    <div class="text-center max-w-sm">
      <div class="w-16 h-16 rounded-2xl bg-surface-active flex items-center justify-center mx-auto mb-6">
        <AlertCircle :size="28" class="text-text-muted" />
      </div>
      <h1 class="text-6xl font-black text-text mb-3">404</h1>
      <p class="text-lg font-semibold text-text mb-1">Page not found</p>
      <p class="text-sm text-text-secondary mb-8">The page you are looking for doesn't exist or has been moved.</p>
      <AppButton variant="primary" @click="router.push('/dashboard')">
        <Home :size="15" />
        Back to Dashboard
      </AppButton>
    </div>
  </div>
</template>
