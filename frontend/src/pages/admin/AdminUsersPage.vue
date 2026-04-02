<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { Search, UserCog, Trash2, CheckCircle, XCircle, ChevronLeft, ChevronRight } from 'lucide-vue-next'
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
const users = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const limit = 20
const search = ref('')
const isLoading = ref(false)

const editUser = ref<any>(null)
const editForm = ref({ role: 'USER', isActive: true, deviceLimit: 5, historyDays: 7, plan: 'FREE' })
const saving = ref(false)
const showDeleteModal = ref(false)
const deleteTarget = ref<any>(null)
const deleting = ref(false)

const totalPages = computed(() => Math.ceil(total.value / limit))

async function load() {
  isLoading.value = true
  try {
    const { data } = await adminApi.getUsers({ page: page.value, limit, search: search.value || undefined })
    if (data.success && data.data) {
      // Backend sends array directly in data, not { users, total }
      users.value = Array.isArray(data.data) ? data.data : []
      total.value = data.meta?.total ?? 0
    }
  } catch {
    toast.error('Failed to load users')
  } finally {
    isLoading.value = false
  }
}

const debouncedLoad = debounce(load, 300)

watch(search, () => { page.value = 1; debouncedLoad() })
watch(page, load)

function openEdit(u: any) {
  editUser.value = u
  editForm.value = {
    role: u.role,
    isActive: u.isActive,
    deviceLimit: u.license?.deviceLimit ?? 5,
    historyDays: u.license?.historyDays ?? 7,
    plan: u.license?.plan ?? 'FREE',
  }
}

async function saveEdit() {
  if (!editUser.value) return
  saving.value = true
  try {
    await adminApi.updateUser(editUser.value.id, {
      role: editForm.value.role,
      isActive: editForm.value.isActive,
    })
    await adminApi.updateLicense(editUser.value.id, {
      plan: editForm.value.plan,
      deviceLimit: editForm.value.deviceLimit,
      historyDays: editForm.value.historyDays,
    })
    toast.success('User updated')
    editUser.value = null
    load()
  } catch {
    toast.error('Failed to update user')
  } finally {
    saving.value = false
  }
}

async function toggleActive(u: any) {
  try {
    await adminApi.updateUser(u.id, { isActive: !u.isActive })
    u.isActive = !u.isActive
    toast.success(u.isActive ? 'User activated' : 'User deactivated')
  } catch {
    toast.error('Failed to update user')
  }
}

function confirmDelete(u: any) {
  deleteTarget.value = u
  showDeleteModal.value = true
}

async function deleteUser() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminApi.deleteUser(deleteTarget.value.id)
    toast.success('User deleted')
    showDeleteModal.value = false
    deleteTarget.value = null
    load()
  } catch {
    toast.error('Failed to delete user')
  } finally {
    deleting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="p-6 space-y-6">
    <div class="flex items-center justify-between flex-wrap gap-3">
      <div>
        <h1 class="text-2xl font-bold text-text">Users</h1>
        <p class="text-sm text-text-secondary mt-1">{{ total }} registered users</p>
      </div>
      <div class="w-64">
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
              <th class="px-4 py-3 font-medium text-text-secondary">Role</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Plan</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Devices</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Status</th>
              <th class="px-4 py-3 font-medium text-text-secondary">Joined</th>
              <th class="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="u in users"
              :key="u.id"
              class="border-b border-default/50 last:border-0 hover:bg-surface-active/30 transition-colors"
            >
              <td class="px-4 py-3">
                <div class="font-medium text-text">{{ u.name }}</div>
                <div class="text-xs text-text-muted">{{ u.email }}</div>
              </td>
              <td class="px-4 py-3">
                <AppBadge :variant="u.role === 'ADMIN' ? 'warning' : 'default'">{{ u.role }}</AppBadge>
              </td>
              <td class="px-4 py-3 text-text-secondary capitalize">{{ u.license?.plan ?? '—' }}</td>
              <td class="px-4 py-3 text-text-secondary">{{ u._count?.devices ?? 0 }} / {{ u.license?.deviceLimit ?? '?' }}</td>
              <td class="px-4 py-3">
                <AppBadge :variant="u.isActive ? 'success' : 'error'" :dot="true">
                  {{ u.isActive ? 'Active' : 'Inactive' }}
                </AppBadge>
              </td>
              <td class="px-4 py-3 text-xs text-text-muted">{{ format(parseISO(u.createdAt), 'dd MMM yyyy') }}</td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-1 justify-end">
                  <button @click="toggleActive(u)" :title="u.isActive ? 'Deactivate' : 'Activate'" class="p-1.5 rounded hover:bg-surface-active text-text-muted hover:text-text transition-colors">
                    <CheckCircle v-if="u.isActive" :size="14" class="text-success" />
                    <XCircle v-else :size="14" class="text-error" />
                  </button>
                  <button @click="openEdit(u)" class="p-1.5 rounded hover:bg-surface-active text-text-muted hover:text-text transition-colors">
                    <UserCog :size="14" />
                  </button>
                  <button @click="confirmDelete(u)" class="p-1.5 rounded hover:bg-error-bg text-text-muted hover:text-error transition-colors">
                    <Trash2 :size="14" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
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

    <!-- Edit modal -->
    <AppModal v-if="editUser" :title="`Edit — ${editUser.name}`" @close="editUser = null">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">Role</label>
            <select v-model="editForm.role" class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary">
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">Status</label>
            <select v-model="editForm.isActive" class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary">
              <option :value="true">Active</option>
              <option :value="false">Inactive</option>
            </select>
          </div>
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
            <label class="block text-xs font-medium text-text-secondary mb-1">History Days</label>
            <input v-model.number="editForm.historyDays" type="number" min="1" max="365" class="w-full h-9 px-3 rounded-lg border border-default bg-bg text-text text-sm focus:outline-none focus:border-primary" />
          </div>
        </div>
      </div>
      <template #footer>
        <AppButton variant="ghost" @click="editUser = null">Cancel</AppButton>
        <AppButton variant="primary" :loading="saving" @click="saveEdit">Save</AppButton>
      </template>
    </AppModal>

    <!-- Delete modal -->
    <AppModal v-if="showDeleteModal" title="Delete User" @close="showDeleteModal = false">
      <p class="text-sm text-text-secondary">
        Delete <strong class="text-text">{{ deleteTarget?.name }}</strong>? All their devices and data will be permanently removed.
      </p>
      <template #footer>
        <AppButton variant="ghost" @click="showDeleteModal = false">Cancel</AppButton>
        <AppButton variant="danger" :loading="deleting" @click="deleteUser">Delete</AppButton>
      </template>
    </AppModal>
  </div>
</template>
