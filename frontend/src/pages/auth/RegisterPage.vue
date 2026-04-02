<script setup lang="ts">
import { ref, reactive } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { authApi } from '@/api/auth.api'
import { useToast } from '@/composables/useToast'
import AppInput from '@/components/common/AppInput.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppCard from '@/components/common/AppCard.vue'
import { CheckCircle } from 'lucide-vue-next'

const toast = useToast()
const loading = ref(false)
const success = ref(false)

const form = reactive({ name: '', email: '', password: '', confirm: '' })
const errors = reactive({ name: '', email: '', password: '', confirm: '', general: '' })

function validate(): boolean {
  Object.keys(errors).forEach((k) => { (errors as Record<string, string>)[k] = '' })
  if (!form.name) { errors.name = 'Name is required'; return false }
  if (!form.email) { errors.email = 'Email is required'; return false }
  if (!form.password) { errors.password = 'Password is required'; return false }
  if (form.password.length < 8) { errors.password = 'Min 8 characters'; return false }
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)) {
    errors.password = 'Must contain uppercase, lowercase and number'
    return false
  }
  if (form.password !== form.confirm) { errors.confirm = 'Passwords do not match'; return false }
  return true
}

async function handleRegister() {
  if (!validate()) return
  loading.value = true
  try {
    await authApi.register({ name: form.name, email: form.email, password: form.password })
    success.value = true
  } catch (err: unknown) {
    const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Registration failed'
    errors.general = message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AppCard>
    <!-- Success state -->
    <div v-if="success" class="text-center py-4">
      <div class="w-14 h-14 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-4">
        <CheckCircle :size="28" class="text-success" />
      </div>
      <h2 class="text-lg font-bold text-text mb-2">Check your email</h2>
      <p class="text-sm text-text-secondary">
        We sent a verification link to <strong>{{ form.email }}</strong>.
        Please verify before signing in.
      </p>
      <RouterLink to="/login" class="mt-5 block text-sm text-primary hover:underline">
        Back to Sign In
      </RouterLink>
    </div>

    <!-- Register form -->
    <template v-else>
      <h2 class="text-xl font-bold text-text mb-1">Create account</h2>
      <p class="text-sm text-text-secondary mb-6">Start monitoring your devices</p>

      <p v-if="errors.general" class="text-sm text-error bg-error-bg border border-error/20 rounded-lg px-3 py-2.5 mb-4">
        {{ errors.general }}
      </p>

      <form @submit.prevent="handleRegister" class="space-y-4">
        <AppInput v-model="form.name" label="Full name" placeholder="John Doe" :error="errors.name" required />
        <AppInput v-model="form.email" label="Email" type="email" placeholder="you@example.com" :error="errors.email" required />
        <AppInput v-model="form.password" label="Password" type="password" placeholder="Min 8 chars" :error="errors.password" hint="Must include uppercase, lowercase and number" required />
        <AppInput v-model="form.confirm" label="Confirm password" type="password" placeholder="Repeat password" :error="errors.confirm" required />

        <AppButton type="submit" :loading="loading" :block="true" size="lg">
          Create Account
        </AppButton>
      </form>

      <p class="text-center text-sm text-text-secondary mt-5">
        Already have an account?
        <RouterLink to="/login" class="text-primary font-medium hover:underline">Sign in</RouterLink>
      </p>
    </template>
  </AppCard>
</template>
