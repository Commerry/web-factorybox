<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useThemeStore } from '@/stores/theme.store'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import AppToast from '@/components/common/AppToast.vue'

const themeStore = useThemeStore()
const route = useRoute()

// Determine which layout to use based on route path
const useDashboardLayout = computed(() => {
  const authRoutes = ['/login', '/register', '/verify-email', '/forgot-password', '/reset-password']
  const notFoundRoute = route.matched.some(r => r.name === 'not-found')
  
  // Don't use dashboard layout for auth pages and 404
  if (notFoundRoute || authRoutes.some(path => route.path.startsWith(path))) {
    return false
  }

  // Use dashboard layout for all authenticated pages
  return route.meta.requiresAuth === true
})

onMounted(() => {
  themeStore.init()
})
</script>

<template>
  <DashboardLayout v-if="useDashboardLayout">
    <RouterView />
  </DashboardLayout>
  <RouterView v-else />
  <AppToast />
</template>
