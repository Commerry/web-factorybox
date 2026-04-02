<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import {
  Plus, FolderOpen, Key, Activity, TrendingUp, Shield,  
  Copy, RefreshCw, Trash2, Edit, Eye, EyeOff, AlertCircle,
  CheckCircle, XCircle, Clock, Globe
} from 'lucide-vue-next'
import { projectApi, type Project } from '@/api/project.api'
import { apiKeyApi, type ApiKey, type CreateApiKeyInput, type ApiKeyPermission } from '@/api/apikey.api'
import { useToast } from '@/composables/useToast'

const toast = useToast()

// State
const activeTab = ref<'projects' | 'api-keys' | 'analytics'>('projects')
const projects = ref<Project[]>([])
const apiKeys = ref<ApiKey[]>([])
const loading = ref(false)
const showCreateProjectModal = ref(false)
const showCreateApiKeyModal = ref(false)
const showApiKeyModal = ref(false)
const selectedApiKey = ref<ApiKey | null>(null)

// Form state
const newProject = ref({
  name: '',
  description: '',
  color: '#3B82F6',
})

const newApiKey = ref<CreateApiKeyInput>({
  name: '',
  projectId: undefined,
  permissions: ['READ_DEVICES', 'WRITE_DATA'] as ApiKeyPermission[],
  rateLimit: 1000,
  ipWhitelist: [],
  allowedOrigins: [],
  expiresAt: '',
  notes: '',
})

const ipWhitelistInput = ref('')
const allowedOriginInput = ref('')

// Computed
const activeProjects = computed(() => projects.value.filter((p) => p.isActive))
const activeApiKeys = computed(() => apiKeys.value.filter((k) => k.status === 'ACTIVE'))

// Load data
onMounted(async () => {
  await loadProjects()
  await loadApiKeys()
})

async function loadProjects() {
  loading.value = true
  try {
    projects.value = await projectApi.getProjects()
  } catch (error: any) {
    toast.error('Failed to load projects', error.message)
  } finally {
    loading.value = false
  }
}

async function loadApiKeys() {
  loading.value = true
  try {
    apiKeys.value = await apiKeyApi.getApiKeys()
  } catch (error: any) {
    toast.error('Failed to load API keys', error.message)
  } finally {
    loading.value = false
  }
}

// Project actions
async function createProject() {
  if (!newProject.value.name) {
    toast.error('Project name is required')
    return
  }

  try {
    await projectApi.createProject(newProject.value)
    toast.success('Project created successfully')
    showCreateProjectModal.value = false
    newProject.value = { name: '', description: '', color: '#3B82F6' }
    await loadProjects()
  } catch (error: any) {
    toast.error('Failed to create project', error.message)
  }
}

async function deleteProject(id: string, name: string) {
  if (!confirm(`Delete project "${name}"?\n\nAll API keys will be orphaned (project set to null).`)) {
    return
  }

  try {
    await projectApi.deleteProject(id)
    toast.success('Project deleted')
    await loadProjects()
  } catch (error: any) {
    toast.error('Failed to delete project', error.message)
  }
}

// API Key actions
function addIpWhitelist() {
  if (ipWhitelistInput.value && !newApiKey.value.ipWhitelist?.includes(ipWhitelistInput.value)) {
    newApiKey.value.ipWhitelist = [...(newApiKey.value.ipWhitelist || []), ipWhitelistInput.value]
    ipWhitelistInput.value = ''
  }
}

function removeIpWhitelist(ip: string) {
  newApiKey.value.ipWhitelist = newApiKey.value.ipWhitelist?.filter((i) => i !== ip)
}

function addAllowedOrigin() {
  if (allowedOriginInput.value && !newApiKey.value.allowedOrigins?.includes(allowedOriginInput.value)) {
    newApiKey.value.allowedOrigins = [...(newApiKey.value.allowedOrigins || []), allowedOriginInput.value]
    allowedOriginInput.value = ''
  }
}

function removeAllowedOrigin(origin: string) {
  newApiKey.value.allowedOrigins = newApiKey.value.allowedOrigins?.filter((o) => o !== origin)
}

async function createApiKey() {
  if (!newApiKey.value.name) {
    toast.error('API key name is required')
    return
  }

  try {
    const created = await apiKeyApi.createApiKey({
      ...newApiKey.value,
      expiresAt: newApiKey.value.expiresAt || undefined,
    })
    
    // Show the full key (only shown once!)
    selectedApiKey.value = created
    showApiKeyModal.value = true
    showCreateApiKeyModal.value = false
    
    toast.success('API key created!', 'Save it now - it won\'t be shown again.')
    
    newApiKey.value = {
      name: '',
      projectId: undefined,
      permissions: ['READ_DEVICES', 'WRITE_DATA'],
      rateLimit: 1000,
      ipWhitelist: [],
      allowedOrigins: [],
      expiresAt: '',
      notes: '',
    }
    
    await loadApiKeys()
  } catch (error: any) {
    toast.error('Failed to create API key', error.message)
  }
}

async function copyApiKey(key: string, name: string) {
  try {
    await navigator.clipboard.writeText(key)
    toast.success(`API key copied for ${name}`)
  } catch (error) {
    toast.error('Failed to copy API key')
  }
}

async function regenerateKey(id: string, name: string) {
  if (!confirm(`Regenerate API key for "${name}"?\n\nThe old key will stop working immediately!`)) {
    return
  }

  try {
    const regenerated = await apiKeyApi.regenerateApiKey(id)
    selectedApiKey.value = regenerated
    showApiKeyModal.value = true
    toast.success('API key regenerated!', 'Save the new key now.')
    await loadApiKeys()
  } catch (error: any) {
    toast.error('Failed to regenerate API key', error.message)
  }
}

async function revokeKey(id: string, name: string) {
  if (!confirm(`Revoke API key "${name}"?\n\nThis cannot be undone.`)) {
    return
  }

  try {
    await apiKeyApi.revokeApiKey(id)
    toast.success('API key revoked')
    await loadApiKeys()
  } catch (error: any) {
    toast.error('Failed to revoke API key', error.message)
  }
}

async function deleteKey(id: string, name: string) {
  if (!confirm(`Delete API key "${name}"?\n\nThis will also delete all request logs.`)) {
    return
  }

  try {
    await apiKeyApi.deleteApiKey(id)
    toast.success('API key deleted')
    await loadApiKeys()
  } catch (error: any) {
    toast.error('Failed to delete API key', error.message)
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'ACTIVE':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    case 'EXPIRED':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
    case 'REVOKED':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
  }
}

function formatDate(date: string | null): string {
  if (!date) return 'Never'
  return new Date(date).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-text">Advanced API Management</h1>
        <p class="mt-1 text-sm text-text/60">
          Enterprise-grade API key management with projects, permissions, and security controls
        </p>
      </div>
      <div class="flex items-center gap-3">
        <button
          @click="showCreateProjectModal = true"
          class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
        >
          <FolderOpen class="h-4 w-4" />
          New Project
        </button>
        <button
          @click="showCreateApiKeyModal = true"
          class="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition-colors"
        >
          <Key class="h-4 w-4" />
          New API Key
        </button>
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-text/60">Total Projects</p>
            <p class="mt-1 text-2xl font-bold text-text">{{ projects.length }}</p>
          </div>
          <FolderOpen class="h-8 w-8 text-primary/50" />
        </div>
      </div>
      
      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-text/60">Active API Keys</p>
            <p class="mt-1 text-2xl font-bold text-text">{{ activeApiKeys.length }}</p>
          </div>
          <Key class="h-8 w-8 text-green-500/50" />
        </div>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-text/60">Total Requests (24h)</p>
            <p class="mt-1 text-2xl font-bold text-text">-</p>
          </div>
          <Activity class="h-8 w-8 text-blue-500/50" />
        </div>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-text/60">Security Score</p>
            <p class="mt-1 text-2xl font-bold text-green-600">95%</p>
          </div>
          <Shield class="h-8 w-8 text-green-500/50" />
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="border-b border-border">
      <div class="flex gap-4">
        <button
          @click="activeTab = 'projects'"
          class="relative px-4 py-3 text-sm font-medium transition-colors"
          :class="
            activeTab === 'projects'
              ? 'text-primary border-b-2 border-primary'
              : 'text-text/60 hover:text-text'
          "
        >
          <div class="flex items-center gap-2">
            <FolderOpen class="h-4 w-4" />
            Projects
          </div>
        </button>
        <button
          @click="activeTab = 'api-keys'"
          class="relative px-4 py-3 text-sm font-medium transition-colors"
          :class="
            activeTab === 'api-keys'
              ? 'text-primary border-b-2 border-primary'
              : 'text-text/60 hover:text-text'
          "
        >
          <div class="flex items-center gap-2">
            <Key class="h-4 w-4" />
            API Keys
          </div>
        </button>
        <button
          @click="activeTab = 'analytics'"
          class="relative px-4 py-3 text-sm font-medium transition-colors"
          :class="
            activeTab === 'analytics'
              ? 'text-primary border-b-2 border-primary'
              : 'text-text/60 hover:text-text'
          "
        >
          <div class="flex items-center gap-2">
            <TrendingUp class="h-4 w-4" />
            Analytics
          </div>
        </button>
      </div>
    </div>

    <!-- Projects Tab -->
    <div v-if="activeTab === 'projects'" class="space-y-4">
      <div v-if="projects.length === 0" class="rounded-lg border-2 border-dashed border-border bg-bg py-12 text-center">
        <FolderOpen class="mx-auto h-12 w-12 text-text/20 mb-4" />
        <p class="text-text/60">No projects yet. Create one to organize your devices.</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="project in projects"
          :key="project.id"
          class="rounded-lg border border-border bg-surface p-5 hover:shadow-lg transition-shadow"
        >
          <div class="flex items-start justify-between mb-3">
            <div class="flex items-center gap-3">
              <div
                class="h-10 w-10 rounded-lg flex items-center justify-center"
                :style="{ backgroundColor: project.color + '20', color: project.color }"
              >
                <FolderOpen class="h-5 w-5" />
              </div>
              <div>
                <h3 class="font-semibold text-text">{{ project.name }}</h3>
                <p class="text-xs text-text/60">{{ project.description || 'No description' }}</p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 mb-4 text-sm">
            <div class="rounded bg-bg p-2">
              <p class="text-text/60 text-xs">Devices</p>
              <p class="font-semibold text-text">{{ project._count?.devices || 0 }}</p>
            </div>
            <div class="rounded bg-bg p-2">
              <p class="text-text/60 text-xs">API Keys</p>
              <p class="font-semibold text-text">{{ project._count?.apiKeys || 0 }}</p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button
              class="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text hover:bg-bg transition-colors"
            >
              <Eye class="h-4 w-4" />
              View
            </button>
            <button
              @click="deleteProject(project.id, project.name)"
              class="inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 dark:border-red-800 bg-surface px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- API Keys Tab -->
    <div v-if="activeTab === 'api-keys'" class="space-y-4">
      <div v-if="apiKeys.length === 0" class="rounded-lg border-2 border-dashed border-border bg-bg py-12 text-center">
        <Key class="mx-auto h-12 w-12 text-text/20 mb-4" />
        <p class="text-text/60">No API keys yet. Create one to start integrating devices.</p>
      </div>

      <div v-else class="rounded-lg border border-border bg-surface overflow-hidden">
        <table class="w-full">
          <thead class="border-b border-border bg-bg">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">Name</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">Key</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">Status</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">Rate Limit</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">Last Used</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="apiKey in apiKeys" :key="apiKey.id" class="hover:bg-bg/50 transition-colors">
              <td class="px-6 py-4">
                <div>
                  <div class="font-medium text-text">{{ apiKey.name }}</div>
                  <div v-if="apiKey.project" class="text-xs text-text/60">
                    <span class="inline-block w-2 h-2 rounded-full mr-1" :style="{ backgroundColor: apiKey.project.color }"></span>
                    {{ apiKey.project.name }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                  <code class="text-xs text-text/80 font-mono">{{ apiKey.key }}</code>
                  <button
                    @click="copyApiKey(apiKey.key, apiKey.name)"
                    class="rounded p-1 hover:bg-bg transition-colors"
                  >
                    <Copy class="h-3 w-3 text-text/60" />
                  </button>
                </div>
              </td>
              <td class="px-6 py-4">
                <span
                  class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="getStatusColor(apiKey.status)"
                >
                  {{ apiKey.status }}
                </span>
              </td>
              <td class="px-6 py-4 text-sm text-text">
                {{ apiKey.requestCount }} / {{ apiKey.rateLimit }}
              </td>
              <td class="px-6 py-4 text-sm text-text/70">
                {{ formatDate(apiKey.lastUsedAt) }}
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-1">
                  <button
                    @click="regenerateKey(apiKey.id, apiKey.name)"
                    class="rounded p-1.5 hover:bg-bg transition-colors"
                    title="Regenerate"
                  >
                    <RefreshCw class="h-4 w-4 text-text/60" />
                  </button>
                  <button
                    @click="revokeKey(apiKey.id, apiKey.name)"
                    class="rounded p-1.5 hover:bg-bg transition-colors"
                    title="Revoke"
                  >
                    <XCircle class="h-4 w-4 text-amber-600" />
                  </button>
                  <button
                    @click="deleteKey(apiKey.id, apiKey.name)"
                    class="rounded p-1.5 hover:bg-bg transition-colors"
                    title="Delete"
                  >
                    <Trash2 class="h-4 w-4 text-red-600" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Analytics Tab -->
    <div v-if="activeTab === 'analytics'" class="space-y-6">
      <div class="rounded-lg border border-border bg-surface p-6 text-center">
        <TrendingUp class="mx-auto h-12 w-12 text-text/20 mb-4" />
        <p class="text-text/60">Analytics dashboard coming soon...</p>
        <p class="mt-2 text-sm text-text/40">Usage metrics, request logs, and performance analytics</p>
      </div>
    </div>

    <!-- Create Project Modal -->
    <div
      v-if="showCreateProjectModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="showCreateProjectModal = false"
    >
      <div class="w-full max-w-md rounded-lg border border-border bg-surface p-6">
        <h3 class="text-lg font-semibold text-text mb-4">Create New Project</h3>
        
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-text mb-1">Project Name</label>
            <input
              v-model="newProject.name"
              type="text"
              placeholder="Production System"
              class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text placeholder-text/40 focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-text mb-1">Description</label>
            <textarea
              v-model="newProject.description"
              placeholder="Main production IoT devices..."
              rows="3"
              class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text placeholder-text/40 focus:border-primary focus:outline-none"
            ></textarea>
          </div>

          <div>
            <label class="block text-sm font-medium text-text mb-1">Color</label>
            <input
              v-model="newProject.color"
              type="color"
              class="w-20 h-10 rounded-lg border border-border bg-bg cursor-pointer"
            />
          </div>

          <div class="flex items-center gap-3 pt-4">
            <button
              @click="createProject"
              class="flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
            >
              Create Project
            </button>
            <button
              @click="showCreateProjectModal = false"
              class="flex-1 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-bg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Create API Key Modal -->
    <div
      v-if="showCreateApiKeyModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      @click.self="showCreateApiKeyModal = false"
    >
      <div class="w-full max-w-2xl rounded-lg border border-border bg-surface p-6 my-8">
        <h3 class="text-lg font-semibold text-text mb-4">Create New API Key</h3>
        
        <div class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-text mb-1">Key Name</label>
              <input
                v-model="newApiKey.name"
                type="text"
                placeholder="ESP32 Production Fleet"
                class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text placeholder-text/40 focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-text mb-1">Project (Optional)</label>
              <select
                v-model="newApiKey.projectId"
                class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text focus:border-primary focus:outline-none"
              >
                <option :value="undefined">No Project</option>
                <option v-for="project in projects" :key="project.id" :value="project.id">
                  {{ project.name }}
                </option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text mb-1">Permissions</label>
            <div class="grid grid-cols-2 gap-2">
              <label v-for="perm in ['READ_DEVICES', 'WRITE_DEVICES', 'READ_DATA', 'WRITE_DATA', 'DELETE_DATA', 'MANAGE_ALERTS']" :key="perm" class="flex items-center gap-2">
                <input
                  type="checkbox"
                  :value="perm"
                  v-model="newApiKey.permissions"
                  class="rounded border-border text-primary focus:ring-primary"
                />
                <span class="text-sm text-text">{{ perm.replace(/_/g, ' ') }}</span>
              </label>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text mb-1">Rate Limit (requests/hour)</label>
            <input
              v-model.number="newApiKey.rateLimit"
              type="number"
              min="100"
              max="100000"
              class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-text mb-1">IP Whitelist (Optional)</label>
            <div class="flex items-center gap-2 mb-2">
              <input
                v-model="ipWhitelistInput"
                type="text"
                placeholder="192.168.1.100"
                @keydown.enter.prevent="addIpWhitelist"
                class="flex-1 rounded-lg border border-border bg-bg px-3 py-2 text-text placeholder-text/40 focus:border-primary focus:outline-none"
              />
              <button
                @click="addIpWhitelist"
                class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
              >
                Add
              </button>
            </div>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="ip in newApiKey.ipWhitelist"
                :key="ip"
                class="inline-flex items-center gap-1 rounded-full bg-bg px-3 py-1 text-sm text-text"
              >
                {{ ip }}
                <button @click="removeIpWhitelist(ip)" class="hover:text-red-600">
                  <XCircle class="h-3 w-3" />
                </button>
              </span>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text mb-1">Notes</label>
            <textarea
              v-model="newApiKey.notes"
              placeholder="Internal notes about this API key..."
              rows="2"
              class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text placeholder-text/40 focus:border-primary focus:outline-none"
            ></textarea>
          </div>

          <div class="flex items-center gap-3 pt-4">
            <button
              @click="createApiKey"
              class="flex-1 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition-colors"
            >
              Generate API Key
            </button>
            <button
              @click="showCreateApiKeyModal = false"
              class="flex-1 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-bg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Show API Key Modal (after creation/regeneration) -->
    <div
      v-if="showApiKeyModal && selectedApiKey"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="showApiKeyModal = false"
    >
      <div class="w-full max-w-2xl rounded-lg border border-red-500 bg-surface p-6">
        <div class="flex items-start gap-3 mb-4">
          <AlertCircle class="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 class="text-lg font-semibold text-text">⚠️ Save Your API Key Now!</h3>
            <p class="mt-1 text-sm text-text/70">
              This is your only chance to see the full API key. It will not be shown again!
            </p>
          </div>
        </div>

        <div class="rounded-lg bg-bg border border-border p-4">
          <div class="flex items-center justify-between mb-2">
            <label class="text-sm font-medium text-text">API Key</label>
            <button
              @click="copyApiKey(selectedApiKey.key, selectedApiKey.name)"
              class="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary/90"
            >
              <Copy class="h-4 w-4" />
              Copy Key
            </button>
          </div>
          <code class="block bg-black/20 rounded px-3 py-2 text-sm text-primary font-mono break-all">
            {{ selectedApiKey.key }}
          </code>
        </div>

        <div class="mt-6 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
          <p class="text-sm text-amber-800 dark:text-amber-200">
            <strong>Security Tips:</strong>
          </p>
          <ul class="mt-2 text-sm text-amber-700 dark:text-amber-300 list-disc list-inside space-y-1">
            <li>Store this key in a secure location (password manager, secure vault)</li>
            <li>Never commit this key to version control (Git)</li>
            <li>Use environment variables in your code</li>
            <li>Regenerate the key if compromised</li>
          </ul>
        </div>

        <div class="flex justify-end pt-4">
          <button
            @click="showApiKeyModal = false; selectedApiKey = null"
            class="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
          >
            I Have Saved The Key
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
