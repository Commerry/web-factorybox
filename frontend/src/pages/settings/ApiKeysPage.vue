<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { Copy, RefreshCw, Key, Calendar, Activity, AlertCircle } from 'lucide-vue-next'
import { deviceApi, type Device } from '@/api/device.api'
import { useToast } from '@/composables/useToast'

const { showToast } = useToast()
const devices = ref<Device[]>([])
const loading = ref(false)
const regenerating = ref<string | null>(null)

const hasDevices = computed(() => devices.value.length > 0)

onMounted(async () => {
  await loadDevices()
})

async function loadDevices() {
  loading.value = true
  try {
    devices.value = await deviceApi.getDevices()
  } catch (error: any) {
    showToast(error.message || 'Failed to load devices', 'error')
  } finally {
    loading.value = false
  }
}

async function copyApiKey(apiKey: string, deviceName: string) {
  try {
    await navigator.clipboard.writeText(apiKey)
    showToast(`API Key copied for ${deviceName}`, 'success')
  } catch (error) {
    showToast('Failed to copy API Key', 'error')
  }
}

async function regenerateApiKey(deviceId: string, deviceName: string) {
  if (!confirm(`Are you sure you want to regenerate the API Key for "${deviceName}"?\n\nThe old key will stop working immediately.`)) {
    return
  }

  regenerating.value = deviceId
  try {
    await deviceApi.regenerateApiKey(deviceId)
    showToast(`API Key regenerated for ${deviceName}`, 'success')
    await loadDevices()
  } catch (error: any) {
    showToast(error.message || 'Failed to regenerate API Key', 'error')
  } finally {
    regenerating.value = null
  }
}

function maskApiKey(key: string): string {
  if (key.length <= 12) return key
  return `${key.substring(0, 8)}...${key.substring(key.length - 4)}`
}

function formatDate(date: string | Date): string {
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
    <div>
      <h1 class="text-2xl font-bold text-text">API Keys Management</h1>
      <p class="mt-1 text-sm text-text/60">
        Manage API keys for your devices. Each device has a unique API key for authentication.
      </p>
    </div>

    <!-- Info Alert -->
    <div class="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
      <AlertCircle class="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
      <div class="text-sm">
        <p class="font-medium text-text">Security Notice</p>
        <p class="mt-1 text-text/70">
          Keep your API keys secure. Never share them publicly or commit them to version control.
          Use environment variables or secure configuration management.
        </p>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="flex items-center gap-3 text-text/60">
        <div class="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <span>Loading devices...</span>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="!hasDevices"
      class="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-bg py-12"
    >
      <Key class="h-12 w-12 text-text/20 mb-4" />
      <h3 class="text-lg font-medium text-text">No devices yet</h3>
      <p class="mt-1 text-sm text-text/60 max-w-sm text-center">
        Create a device first to get an API key for integration with your ESP32 or other IoT devices.
      </p>
      <router-link
        to="/devices"
        class="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
      >
        Go to Devices
      </router-link>
    </div>

    <!-- Devices Table -->
    <div v-else class="overflow-hidden rounded-lg border border-border bg-surface">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="border-b border-border bg-bg">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">
                Device
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">
                API Key
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">
                Status
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">
                Last Active
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-text/70">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="device in devices"
              :key="device.id"
              class="hover:bg-bg/50 transition-colors"
            >
              <!-- Device Info -->
              <td class="px-6 py-4">
                <div>
                  <div class="font-medium text-text">{{ device.name }}</div>
                  <div class="text-sm text-text/60">{{ device.type || 'ESP32' }}</div>
                </div>
              </td>

              <!-- API Key -->
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                  <code class="rounded bg-bg px-2 py-1 text-sm text-text/80 font-mono">
                    {{ maskApiKey(device.apiKey) }}
                  </code>
                  <button
                    @click="copyApiKey(device.apiKey, device.name)"
                    class="rounded p-1.5 hover:bg-bg transition-colors"
                    title="Copy API Key"
                  >
                    <Copy class="h-4 w-4 text-text/60" />
                  </button>
                </div>
              </td>

              <!-- Status -->
              <td class="px-6 py-4">
                <span
                  class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
                  :class="
                    device.status === 'online'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
                  "
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="device.status === 'online' ? 'bg-green-500' : 'bg-gray-500'"
                  ></span>
                  {{ device.status || 'offline' }}
                </span>
              </td>

              <!-- Last Active -->
              <td class="px-6 py-4 text-sm text-text/70">
                <div class="flex items-center gap-1.5">
                  <Activity class="h-4 w-4" />
                  {{ device.lastSeen ? formatDate(device.lastSeen) : 'Never' }}
                </div>
              </td>

              <!-- Actions -->
              <td class="px-6 py-4">
                <button
                  @click="regenerateApiKey(device.id, device.name)"
                  :disabled="regenerating === device.id"
                  class="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text hover:bg-bg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    class="h-4 w-4"
                    :class="{ 'animate-spin': regenerating === device.id }"
                  />
                  Regenerate
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Usage Guide -->
    <div v-if="hasDevices" class="rounded-lg border border-border bg-surface p-6">
      <h3 class="flex items-center gap-2 text-lg font-semibold text-text mb-4">
        <Key class="h-5 w-5 text-primary" />
        How to Use API Keys
      </h3>
      
      <div class="space-y-4 text-sm text-text/70">
        <div>
          <h4 class="font-medium text-text mb-2">1. MQTT Integration</h4>
          <p>
            Include your API key in the JSON payload when publishing data to MQTT:
          </p>
          <pre class="mt-2 rounded-lg bg-bg p-3 overflow-x-auto"><code>{
  "api_key": "fbx_your_device_api_key_here",
  "timestamp": "2026-03-31T10:00:00Z",
  "sensors": [
    {"type": "temperature", "value": 25.5, "unit": "°C"}
  ]
}</code></pre>
        </div>

        <div>
          <h4 class="font-medium text-text mb-2">2. HTTP API Integration</h4>
          <p>
            Send a POST request to <code class="text-primary">/api/devices/data</code> with your API key:
          </p>
          <pre class="mt-2 rounded-lg bg-bg p-3 overflow-x-auto"><code>curl -X POST http://localhost:3000/api/devices/data \
  -H "Content-Type: application/json" \
  -d '{"api_key": "fbx_xxx", "sensors": [...]}'</code></pre>
        </div>

        <div class="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3 border border-amber-200 dark:border-amber-800">
          <AlertCircle class="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p class="text-amber-800 dark:text-amber-200">
              <strong>Important:</strong> Regenerating an API key will immediately invalidate the old key.
              Update all devices using that key to prevent disruption.
            </p>
          </div>
        </div>

        <div>
          <router-link
            to="/mqtt-settings"
            class="inline-flex items-center gap-2 text-primary hover:underline"
          >
            View complete integration guide →
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>
