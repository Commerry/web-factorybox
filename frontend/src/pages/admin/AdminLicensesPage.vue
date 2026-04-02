<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { Search, BadgeCheck, Pencil, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { adminApi } from '@/api/admin.api'
import { useToast } from '@/composables/useToast'
import AppCard from '@/components/common/AppCard.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppInput from '@/components/common/AppInput.vue'
import AppBadge from '@/components/common/AppBadge.vue'
import AppLoader from '@/components/common/AppLoader.vue'
import AppModal from '@/components/common/AppModal.vue'
import { format, parseISO } from 'date-fns'
import { debounce } from 'lodash-es'

defineOptions({ layout: DashboardLayout })

const toast = useToast()
const licenses = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const limit = 20
const search = ref('')
const isLoading = ref(false)

const editTarget = ref<any>(null)
const editForm = ref({ plan: 'FREE', deviceLimit: 5, historyDays: 7, expiresAt: '' })
const saving = ref(false)

const totalPages = computed(() => Math.ceil(total.value / limit))

async function load() {
  isLoading.value = true
  try {
    const { data } = await adminApi.getUsers({ page: page.value, limit, search: search.value || undefined })
    if (data.success && data.data) {
      licenses.value = data.data.users.filter((u: any) => u.license)
      total.value = data.data.total
    }
  } catch {
    toast.error('Failed to load licenses')
  } finally {
    isLoading.value = false
  }
}

const debouncedLoad = debounce(load, 300)
watch(search, () => { page.value = 1; debouncedLoad() })
watch(page, load)

function openEdit(u: any) {
  editTarget.value = u
  editForm.value = {
    plan: u.license?.plan ?? 'FREE',
    deviceLimit: u.license?.deviceLimit ?? 5,
    historyDays: u.license?.historyDays ?? 7,
    expiresAt: u.license?.expiresAt ? format(parseISO(u.license.expiresAt), "yyyy-MM-dd") : '',
  }
}

async function saveLicense() {
  if (!editTarget.value) return
  saving.value = true
  try {
    await adminApi.updateLicense(editTarget.value.id, {
      plan: editForm.value.plan,
      deviceLimit: editForm.value.deviceLimit,
      historyDays: editForm.value.historyDays,
      expiresAt: editForm.value.expiresAt ? new Date(editForm.value.expiresAt).toISOString() : undefined,
    })
    toast.success('License updated')
    editTarget.value = null
    load()
  } catch {
    toast.error('Failed to update license')
  } finally {
    saving.value = false
  }
}

const planVariant: Record<string, any> = {
  FREE: 'default',
  STANDARD: 'info',
  PROFESSIONAL: 'warning',
  ENTERPRISE: 'success',
}

onMounted(load)
</script>

<template>
  <div class="p-6 space-y-6">
    <div class="flex items-center justify-between flex-wrap gap-3">
      <div>
        <h1 class="text-2xl font-bold text-text">Licenses</h1>
        <p class="text-sm text-text-secondary mt-1">Manage user plan limits and history retention</p>
      </div>
      <div class="w-56">
        <AppInput v-model="search" placeholder="Search users…">
          <template #prefix><Search :size="14" class="text-text-muted" /></template>
        </AppInput>
      </div>
    </div>

    <AppCard :padding="false">
      <div v-if="isLoading" class="flex justify-center py-12">
        <AppLoader size="lg" class="text-primary" />
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="border-b border-default">
            <tr class="text-left">
              <th class="px-4 py-3 font-medium text-text-secondary">User</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Plan</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Devices</th>
              <th class="px-4 py-3 font-medium text-text-secondary">History</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Expires</th>
              <th class="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="u in licenses"
              :key="u.id"
              class="border-b border-default/50 last:border-0 hover:bg-surface-active/30 transition-colors"
            >
              <td class="px-4 py-3">
                <div class="font-medium text-text">{{ u.name }}</div>
                <div class="text-xs text-text-muted">{{ u.email }}</div>
              </td>
              <td class="px-4 py-3">
                <AppBadge :variant="planVariant[u.license?.plan] ?? 'default'">{{ u.license?.plan }}</AppBadge>
              </td>
              <td class="px-4 py-3 text-text-secondary">{{ u.license?.deviceLimit }} devices</td>
              <td class="px-4 py-3 text-text-secondary">{{ u.license?.historyDays }} days</td>
              <td class="px-4 py-3 text-xs text-text-muted">
                {{ u.license?.expiresAt ? format(parseISO(u.license.expiresAt), 'dd MMM yyyy') : '—' }}
              </td>
              <td class="px-4 py-3">
                <button @click="openEdit(u)" class="p-1.5 rounded hover:bg-surface-active text-text-muted hover:text-text transition-colors">
                  <Pencil :size="14" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="totalPages > 1" class="flex items-center justify-between px-4 py-3 border-t border-default">
        <span class="text-xs text-text-muted">Page {{ page }} of {{ totalPages }}</span>
        <div class="flex gap-1">
          <button :disabled="page <= 1" @click="page--" class="p-1.5 rounded hover:bg-surface-active disabled:opacity-30 text-text-secondary">
            <ChevronLeft :size="15" />
          </button>
          <button :disabled="page >= totalPages" @click="page++" class="p-1.5 rounded hover:bg-surface-active disabled:opacity-30 text-text-secondary">
            <ChevronRight :size="15" />
          </button>
        </div>
      </div>
    </AppCard>

    <!-- Edit license modal -->
    <AppModal v-if="editTarget" :title="`License — ${editTarget.name}`" @close="editTarget = null">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">Plan</label>
            <select v-model="editForm.plan" class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary">
              <option value="FREE">FREE</option>
              <option value="STANDARD">STANDARD</option>
              <option value="PROFESSIONAL">PROFESSIONAL</option>
              <option value="ENTERPRISE">ENTERPRISE</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">Device Limit</label>
            <input v-model.number="editForm.deviceLimit" type="number" min="1" max="9999" class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">History Retention (days)</label>
            <input v-model.number="editForm.historyDays" type="number" min="1" max="365" class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">Expires At <span class="text-text-muted font-normal">(optional)</span></label>
            <input v-model="editForm.expiresAt" type="date" class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary" />
          </div>
        </div>
      </div>
      <template #footer>
        <AppButton variant="ghost" @click="editTarget = null">Cancel</AppButton>
        <AppButton variant="primary" :loading="saving" @click="saveLicense">Save</AppButton>
      </template>
    </AppModal>
  </div>
</template>
