<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { User, Lock, Palette, BadgeCheck, Eye, EyeOff } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { useToast } from '@/composables/useToast'
import { authApi } from '@/api/auth.api'
import AppCard from '@/components/common/AppCard.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppInput from '@/components/common/AppInput.vue'
import AppBadge from '@/components/common/AppBadge.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'
import { format, parseISO } from 'date-fns'

defineOptions({ layout: DashboardLayout })

const authStore = useAuthStore()
const themeStore = useThemeStore()
const toast = useToast()

const profileForm = ref({ name: authStore.user?.name ?? '' })
const profileErrors = ref<Record<string, string>>({})
const savingProfile = ref(false)

const passwordForm = ref({ current: '', new: '', confirm: '' })
const passwordErrors = ref<Record<string, string>>({})
const savingPassword = ref(false)
const showPassword = ref({ current: false, new: false, confirm: false })

const ACCENT_OPTIONS = [
  { value: 'sky', label: 'Sky', color: '#0ea5e9' },
  { value: 'blue', label: 'Blue', color: '#3b82f6' },
  { value: 'violet', label: 'Violet', color: '#8b5cf6' },
  { value: 'emerald', label: 'Emerald', color: '#10b981' },
  { value: 'rose', label: 'Rose', color: '#f43f5e' },
]

const licencePlanLabel: Record<string, string> = {
  FREE: 'Free',
  STANDARD: 'Standard',
  PROFESSIONAL: 'Professional',
  ENTERPRISE: 'Enterprise',
}

async function saveProfile() {
  profileErrors.value = {}
  if (!profileForm.value.name.trim()) {
    profileErrors.value.name = 'Name is required'
    return
  }
  savingProfile.value = true
  try {
    const { data } = await authApi.updateProfile({ name: profileForm.value.name.trim() })
    if (data.success && data.data) authStore.user = data.data
    toast.success('Profile updated')
  } catch {
    toast.error('Failed to update profile')
  } finally {
    savingProfile.value = false
  }
}

async function changePassword() {
  passwordErrors.value = {}
  if (!passwordForm.value.current) passwordErrors.value.current = 'Current password required'
  if (passwordForm.value.new.length < 8) passwordErrors.value.new = 'Min 8 characters'
  if (passwordForm.value.new !== passwordForm.value.confirm) passwordErrors.value.confirm = 'Passwords do not match'
  if (Object.keys(passwordErrors.value).length) return

  savingPassword.value = true
  try {
    await authApi.changePassword({ currentPassword: passwordForm.value.current, newPassword: passwordForm.value.new })
    toast.success('Password changed', 'You will be redirected to login')
    setTimeout(() => authStore.logout(), 2000)
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? 'Failed to change password'
    if (msg.toLowerCase().includes('incorrect') || msg.toLowerCase().includes('wrong') || msg.toLowerCase().includes('invalid')) {
      passwordErrors.value.current = 'Incorrect password'
    } else {
      toast.error(msg)
    }
  } finally {
    savingPassword.value = false
  }
}
</script>

<template>
  <div class="relative min-h-screen">
    <!-- Subtle Background Gradient -->
    <div class="fixed inset-0 -z-10">
      <div class="absolute inset-0 bg-gradient-to-br from-bg via-bg to-bg" />
      <div class="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-br from-purple-500/8 via-pink-500/5 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 11s;" />
      <div class="absolute bottom-0 left-0 w-[350px] h-[350px] bg-gradient-to-tr from-blue-500/8 via-cyan-500/5 to-transparent rounded-full blur-3xl animate-pulse" style="animation-duration: 13s; animation-delay: 2s;" />
    </div>
    
    <div class="relative p-6 max-w-2xl mx-auto space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-text">Settings</h1>
      <p class="text-sm text-text-secondary mt-1">Manage your account and preferences</p>
    </div>

    <!-- Profile -->
    <AppCard>
      <div class="flex items-center gap-2 mb-4">
        <User :size="16" class="text-primary" />
        <h2 class="font-semibold text-text">Profile</h2>
      </div>

      <div class="mb-4 text-sm text-text-secondary">
        <span class="font-mono text-text-muted">{{ authStore.user?.email }}</span>
        <span class="ml-2 text-xs text-text-muted">(email cannot be changed)</span>
      </div>

      <form @submit.prevent="saveProfile" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">Display Name</label>
          <AppInput v-model="profileForm.name" placeholder="Your name" :error="profileErrors.name" />
        </div>
        <AppButton type="submit" variant="primary" size="sm" :loading="savingProfile">Save</AppButton>
      </form>
    </AppCard>

    <!-- Password -->
    <AppCard>
      <div class="flex items-center gap-2 mb-4">
        <Lock :size="16" class="text-primary" />
        <h2 class="font-semibold text-text">Change Password</h2>
      </div>
      <form @submit.prevent="changePassword" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">Current Password</label>
          <div class="relative">
            <AppInput
              v-model="passwordForm.current"
              :type="showPassword.current ? 'text' : 'password'"
              placeholder="Current password"
              :error="passwordErrors.current"
            />
            <button type="button" @click="showPassword.current = !showPassword.current" class="absolute right-3 top-2.5 text-text-muted hover:text-text">
              <EyeOff v-if="showPassword.current" :size="15" />
              <Eye v-else :size="15" />
            </button>
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">New Password</label>
          <div class="relative">
            <AppInput
              v-model="passwordForm.new"
              :type="showPassword.new ? 'text' : 'password'"
              placeholder="Min 8 characters"
              :error="passwordErrors.new"
            />
            <button type="button" @click="showPassword.new = !showPassword.new" class="absolute right-3 top-2.5 text-text-muted hover:text-text">
              <EyeOff v-if="showPassword.new" :size="15" />
              <Eye v-else :size="15" />
            </button>
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">Confirm New Password</label>
          <AppInput
            v-model="passwordForm.confirm"
            :type="showPassword.confirm ? 'text' : 'password'"
            placeholder="Repeat new password"
            :error="passwordErrors.confirm"
          />
        </div>
        <AppButton type="submit" variant="primary" size="sm" :loading="savingPassword">Change Password</AppButton>
      </form>
    </AppCard>

    <!-- Appearance -->
    <AppCard>
      <div class="flex items-center gap-2 mb-4">
        <Palette :size="16" class="text-primary" />
        <h2 class="font-semibold text-text">Appearance</h2>
      </div>

      <div class="space-y-5">
        <!-- Dark / Light -->
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-text">Theme Mode</p>
            <p class="text-xs text-text-muted mt-0.5">Toggle dark or light interface</p>
          </div>
          <ThemeToggle />
        </div>

        <!-- Accent color -->
        <div>
          <p class="text-sm font-medium text-text mb-2">Accent Color</p>
          <div class="flex gap-2">
            <button
              v-for="opt in ACCENT_OPTIONS"
              :key="opt.value"
              :title="opt.label"
              @click="themeStore.setAccent(opt.value as any)"
              :class="[
                'w-8 h-8 rounded-full transition-all ring-offset-2 ring-offset-bg',
                themeStore.accent === opt.value ? 'ring-2' : 'hover:scale-110'
              ]"
              :style="{ backgroundColor: opt.color, '--tw-ring-color': opt.color }"
            />
          </div>
        </div>
      </div>
    </AppCard>

    <!-- License -->
    <AppCard>
      <div class="flex items-center gap-2 mb-4">
        <BadgeCheck :size="16" class="text-primary" />
        <h2 class="font-semibold text-text">License</h2>
      </div>

      <div v-if="authStore.user?.license" class="space-y-3">
        <div class="flex items-center gap-2">
          <span class="text-sm text-text-secondary">Plan:</span>
          <AppBadge variant="info">{{ licencePlanLabel[authStore.user.license.plan] ?? authStore.user.license.plan }}</AppBadge>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div class="bg-bg-secondary rounded-xl p-3">
            <p class="text-xs text-text-muted">Device Limit</p>
            <p class="text-lg font-bold text-text mt-0.5">{{ authStore.user.license.deviceLimit }}</p>
          </div>
          <div class="bg-bg-secondary rounded-xl p-3">
            <p class="text-xs text-text-muted">History Retention</p>
            <p class="text-lg font-bold text-text mt-0.5">{{ authStore.user.license.historyDays }} days</p>
          </div>
          <div v-if="authStore.user.license.expiresAt" class="bg-bg-secondary rounded-xl p-3">
            <p class="text-xs text-text-muted">Expires</p>
            <p class="text-lg font-bold text-text mt-0.5">{{ format(parseISO(authStore.user.license.expiresAt as unknown as string), 'dd MMM yyyy') }}</p>
          </div>
        </div>
      </div>
      <p v-else class="text-sm text-text-muted">No license information available</p>
    </AppCard>
    </div>
  </div>
</template>
