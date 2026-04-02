import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/auth.api'
import type { User } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const accessToken = ref<string | null>(null)
  const initialized = ref(false)
  const isLoading = ref(false)

  const isAuthenticated = computed(() => !!user.value && !!accessToken.value)
  const isAdmin = computed(() => user.value?.role === 'ADMIN')

  async function initAuth(): Promise<void> {
    const token = localStorage.getItem('access_token')
    if (token) {
      accessToken.value = token
      try {
        const { data } = await authApi.getMe()
        if (data.success && data.data) {
          user.value = data.data
        } else {
          clearAuth()
        }
      } catch {
        clearAuth()
      }
    }
    initialized.value = true
  }

  async function login(email: string, password: string): Promise<void> {
    isLoading.value = true
    try {
      const { data } = await authApi.login({ email, password })
      if (data.success && data.data) {
        accessToken.value = data.data.accessToken
        user.value = data.data.user
        localStorage.setItem('access_token', data.data.accessToken)
      } else {
        throw new Error(data.error ?? 'Login failed')
      }
    } finally {
      isLoading.value = false
    }
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } catch {
      // ignore
    }
    clearAuth()
    window.location.href = '/login'
  }

  async function refreshUser(): Promise<void> {
    try {
      const { data } = await authApi.getMe()
      if (data.success && data.data) {
        user.value = data.data
      }
    } catch {
      // ignore
    }
  }

  function setAccessToken(token: string): void {
    accessToken.value = token
    localStorage.setItem('access_token', token)
  }

  function clearAuth(): void {
    user.value = null
    accessToken.value = null
    localStorage.removeItem('access_token')
  }

  return {
    user,
    accessToken,
    initialized,
    isLoading,
    isAuthenticated,
    isAdmin,
    initAuth,
    login,
    logout,
    refreshUser,
    setAccessToken,
    clearAuth,
  }
})
