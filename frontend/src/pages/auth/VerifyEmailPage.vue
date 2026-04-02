<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { authApi } from '@/api/auth.api'
import AppCard from '@/components/common/AppCard.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import { CheckCircle, XCircle } from 'lucide-vue-next'

const route = useRoute()
const status = ref<'loading' | 'success' | 'error'>('loading')
const message = ref('')

onMounted(async () => {
  const token = route.params.token as string
  try {
    const { data } = await authApi.verifyEmail(token)
    status.value = 'success'
    message.value = data.message ?? 'Email verified successfully!'
  } catch (err: unknown) {
    status.value = 'error'
    message.value = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Verification failed'
  }
})
</script>

<template>
  <AppCard>
    <div class="text-center py-4">
      <div v-if="status === 'loading'" class="flex flex-col items-center gap-4">
        <AppLoader size="lg" class="text-primary" />
        <p class="text-text-secondary">Verifying your email...</p>
      </div>

      <div v-else-if="status === 'success'">
        <div class="w-14 h-14 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-4">
          <CheckCircle :size="28" class="text-success" />
        </div>
        <h2 class="text-xl font-bold text-text mb-2">Email Verified!</h2>
        <p class="text-sm text-text-secondary mb-5">{{ message }}</p>
        <RouterLink
          to="/login"
          class="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors"
        >
          Sign In Now
        </RouterLink>
      </div>

      <div v-else>
        <div class="w-14 h-14 rounded-full bg-error-bg flex items-center justify-center mx-auto mb-4">
          <XCircle :size="28" class="text-error" />
        </div>
        <h2 class="text-xl font-bold text-text mb-2">Verification Failed</h2>
        <p class="text-sm text-text-secondary mb-5">{{ message }}</p>
        <RouterLink to="/login" class="text-sm text-primary hover:underline">
          Back to Sign In
        </RouterLink>
      </div>
    </div>
  </AppCard>
</template>
