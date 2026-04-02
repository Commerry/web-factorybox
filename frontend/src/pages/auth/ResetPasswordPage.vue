<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { authApi } from '@/api/auth.api'
import AppInput from '@/components/common/AppInput.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppCard from '@/components/common/AppCard.vue'
import { CheckCircle } from 'lucide-vue-next'

const route = useRoute()
const loading = ref(false)
const success = ref(false)
const form = reactive({ password: '', confirm: '' })
const errors = reactive({ password: '', confirm: '', general: '' })

async function handleReset() {
  errors.password = ''; errors.confirm = ''; errors.general = ''
  if (!form.password || form.password.length < 8) { errors.password = 'Min 8 characters'; return }
  if (form.password !== form.confirm) { errors.confirm = 'Passwords do not match'; return }
  loading.value = true
  try {
    await authApi.resetPassword(route.params.token as string, form.password)
    success.value = true
  } catch (err: unknown) {
    errors.general = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Reset failed'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AppCard>
    <div v-if="success" class="text-center py-4">
      <div class="w-14 h-14 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-4">
        <CheckCircle :size="28" class="text-success" />
      </div>
      <h2 class="text-xl font-bold text-text mb-2">Password Reset!</h2>
      <p class="text-sm text-text-secondary mb-5">Your password has been updated.</p>
      <RouterLink to="/login" class="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors">
        Sign In
      </RouterLink>
    </div>

    <template v-else>
      <h2 class="text-xl font-bold text-text mb-1">Set new password</h2>
      <p class="text-sm text-text-secondary mb-6">Choose a strong password</p>
      <p v-if="errors.general" class="text-sm text-error bg-error-bg border border-error/20 rounded-lg px-3 py-2.5 mb-4">{{ errors.general }}</p>
      <form @submit.prevent="handleReset" class="space-y-4">
        <AppInput v-model="form.password" label="New password" type="password" :error="errors.password" hint="Min 8 chars with uppercase, lowercase, number" required />
        <AppInput v-model="form.confirm" label="Confirm password" type="password" :error="errors.confirm" required />
        <AppButton type="submit" :loading="loading" :block="true" size="lg">Reset Password</AppButton>
      </form>
    </template>
  </AppCard>
</template>
