<script setup lang="ts">
import { ref, reactive } from 'vue'
import { RouterLink } from 'vue-router'
import { authApi } from '@/api/auth.api'
import AppInput from '@/components/common/AppInput.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppCard from '@/components/common/AppCard.vue'
import { MailCheck } from 'lucide-vue-next'

const loading = ref(false)
const sent = ref(false)
const form = reactive({ email: '' })
const error = ref('')

async function handleSubmit() {
  if (!form.email) { error.value = 'Email is required'; return }
  loading.value = true
  error.value = ''
  try {
    await authApi.forgotPassword(form.email)
    sent.value = true
  } catch {
    error.value = 'Something went wrong. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AppCard>
    <div v-if="sent" class="text-center py-4">
      <div class="w-14 h-14 rounded-full bg-primary-bg flex items-center justify-center mx-auto mb-4">
        <MailCheck :size="28" class="text-primary" />
      </div>
      <h2 class="text-lg font-bold text-text mb-2">Check your inbox</h2>
      <p class="text-sm text-text-secondary">
        If <strong>{{ form.email }}</strong> is registered, you'll receive a reset link shortly.
      </p>
      <RouterLink to="/login" class="mt-5 block text-sm text-primary hover:underline">
        Back to Sign In
      </RouterLink>
    </div>

    <template v-else>
      <h2 class="text-xl font-bold text-text mb-1">Forgot password?</h2>
      <p class="text-sm text-text-secondary mb-6">We'll send you a reset link</p>

      <p v-if="error" class="text-sm text-error bg-error-bg border border-error/20 rounded-lg px-3 py-2.5 mb-4">{{ error }}</p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <AppInput v-model="form.email" label="Email" type="email" placeholder="you@example.com" required />
        <AppButton type="submit" :loading="loading" :block="true" size="lg">Send Reset Link</AppButton>
      </form>

      <p class="text-center text-sm text-text-secondary mt-5">
        <RouterLink to="/login" class="text-primary hover:underline">Back to Sign In</RouterLink>
      </p>
    </template>
  </AppCard>
</template>
