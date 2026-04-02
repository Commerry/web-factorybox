<script setup lang="ts">
import { ref, reactive } from 'vue'
import { RouterLink, useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { Eye, EyeOff, Mail, Lock, ArrowRight } from 'lucide-vue-next'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const form = reactive({ email: '', password: '' })
const errors = reactive({ email: '', password: '', general: '' })
const showPassword = ref(false)

async function handleLogin() {
  errors.email = ''
  errors.password = ''
  errors.general = ''

  if (!form.email) { errors.email = 'Email is required'; return }
  if (!form.password) { errors.password = 'Password is required'; return }

  try {
    await authStore.login(form.email, form.password)
    const redirect = route.query.redirect as string
    router.push(authStore.isAdmin ? (redirect || '/admin/dashboard') : (redirect || '/dashboard'))
  } catch (err: unknown) {
    const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Invalid credentials'
    errors.general = message
  }
}
</script>

<template>
  <div class="min-h-screen flex transition-theme">
    <!-- Left Panel - Branding -->
    <div class="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-primary/90 to-primary/80 relative overflow-hidden">
      <!-- Decorative shapes -->
      <div class="absolute inset-0 overflow-hidden">
        <div class="absolute top-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div class="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>
        <div class="absolute top-1/2 left-1/4 w-64 h-64 bg-white/10 rounded-full blur-2xl"></div>
      </div>

      <div class="relative z-10 flex flex-col justify-between p-12 text-white w-full">
        <!-- Logo -->
        <div>
          <div class="flex items-center gap-3 mb-16">
            <div class="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span class="text-2xl font-bold">FactoryBox</span>
          </div>

          <h1 class="text-4xl font-bold leading-tight mb-6">
            IoT Device<br />Monitoring Platform
          </h1>
          <p class="text-white/80 text-lg mb-12 max-w-md">
            Real-time monitoring and management for your ESP32 devices nationwide
          </p>

          <!-- Features -->
          <div class="space-y-4">
            <div class="flex items-start gap-3">
              <div class="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 class="font-semibold mb-1">Real-time Data</h3>
                <p class="text-white/70 text-sm">Monitor sensor values instantly via WebSocket</p>
              </div>
            </div>
            <div class="flex items-start gap-3">
              <div class="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 class="font-semibold mb-1">MQTT Integration</h3>
                <p class="text-white/70 text-sm">Secure communication with your devices</p>
              </div>
            </div>
            <div class="flex items-start gap-3">
              <div class="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 class="font-semibold mb-1">Data History</h3>
                <p class="text-white/70 text-sm">Access historical data with flexible retention</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="text-white/60 text-sm">
          © 2026 FactoryBox. All rights reserved.
        </div>
      </div>
    </div>

    <!-- Right Panel - Login Form -->
    <div class="w-full lg:w-1/2 flex items-center justify-center p-8 bg-bg relative">
      <!-- Theme toggle -->
      <div class="absolute top-6 right-6 z-10">
        <ThemeToggle />
      </div>

      <div class="w-full max-w-md">
        <!-- Mobile logo -->
        <div class="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
          <div class="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4.5 h-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span class="text-xl font-bold text-text">FactoryBox</span>
        </div>

        <div class="mb-8">
          <h2 class="text-2xl font-bold text-text mb-2">Welcome back</h2>
          <p class="text-text-secondary">Sign in to your account to continue</p>
        </div>

        <!-- Error message -->
        <div v-if="errors.general" class="mb-6 p-3.5 bg-error-bg border border-error/20 rounded-xl flex items-start gap-3">
          <svg class="w-5 h-5 text-error flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
          </svg>
          <div>
            <p class="text-sm font-medium text-error">Authentication failed</p>
            <p class="text-sm text-error/80 mt-0.5">{{ errors.general }}</p>
          </div>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          <!-- Email -->
          <div>
            <label class="block text-sm font-medium text-text mb-2">Email address</label>
            <div class="relative">
              <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted">
                <Mail :size="18" />
              </div>
              <input
                v-model="form.email"
                type="email"
                placeholder="Enter your email"
                :class="[
                  'w-full h-11 pl-11 pr-4 rounded-xl border bg-bg text-text text-sm',
                  errors.email ? 'border-error focus:border-error focus:ring-error/20' : 'border-default focus:border-primary focus:ring-primary/20',
                  'focus:outline-none focus:ring-2 transition-colors'
                ]"
              />
            </div>
            <p v-if="errors.email" class="mt-1.5 text-xs text-error">{{ errors.email }}</p>
          </div>

          <!-- Password -->
          <div>
            <label class="block text-sm font-medium text-text mb-2">Password</label>
            <div class="relative">
              <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted">
                <Lock :size="18" />
              </div>
              <input
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter your password"
                :class="[
                  'w-full h-11 pl-11 pr-11 rounded-xl border bg-bg text-text text-sm',
                  errors.password ? 'border-error focus:border-error focus:ring-error/20' : 'border-default focus:border-primary focus:ring-primary/20',
                  'focus:outline-none focus:ring-2 transition-colors'
                ]"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text transition-colors"
              >
                <EyeOff v-if="showPassword" :size="18" />
                <Eye v-else :size="18" />
              </button>
            </div>
            <p v-if="errors.password" class="mt-1.5 text-xs text-error">{{ errors.password }}</p>
          </div>

          <!-- Remember & Forgot -->
          <div class="flex items-center justify-between">
            <label class="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" class="w-4 h-4 rounded border-default text-primary focus:ring-primary focus:ring-offset-0" />
              <span class="text-sm text-text-secondary">Remember me</span>
            </label>
            <RouterLink to="/forgot-password" class="text-sm text-primary hover:underline font-medium">
              Forgot password?
            </RouterLink>
          </div>

          <!-- Submit -->
          <button
            type="submit"
            :disabled="authStore.isLoading"
            class="w-full h-11 bg-primary hover:bg-primary-hover text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span v-if="!authStore.isLoading">Sign in</span>
            <span v-else>Signing in...</span>
            <ArrowRight v-if="!authStore.isLoading" :size="18" />
            <svg v-else class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </button>
        </form>

        <!-- Contact admin message -->
        <p class="text-center text-sm text-text-secondary mt-6">
          Don't have an account? 
          <span class="text-text font-medium">Contact administrator to create your account</span>
        </p>
      </div>
    </div>
  </div>
</template>
