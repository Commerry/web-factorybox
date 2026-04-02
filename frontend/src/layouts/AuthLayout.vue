<script setup lang="ts">
import { RouterView } from 'vue-router'
import ThemeToggle from '@/components/common/ThemeToggle.vue'
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-bg px-4 py-12 transition-theme">
    <!-- Background decorative blobs -->
    <div
      class="pointer-events-none fixed inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div
        class="absolute -top-40 -right-40 w-80 h-80 rounded-full opacity-[0.04] bg-primary blur-3xl"
      />
      <div
        class="absolute -bottom-40 -left-40 w-96 h-96 rounded-full opacity-[0.04] bg-primary blur-3xl"
      />
    </div>

    <!-- Theme toggle top-right -->
    <div class="fixed top-4 right-4 z-10">
      <ThemeToggle />
    </div>

    <!-- Card -->
    <div class="w-full max-w-sm animate-fade-in">\n      <!-- Logo -->
      <div class="text-center mb-6">
        <div class="inline-flex items-center gap-2">
          <div
            class="w-8 h-8 rounded-lg bg-primary flex items-center justify-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span class="text-lg font-bold tracking-tight text-text">FactoryBox</span>
        </div>
        <p class="mt-1.5 text-xs text-text-secondary">IoT Device Monitoring Platform</p>
      </div>

      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </div>
  </div>
</template>
