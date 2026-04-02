<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Copy, Server, Code, BookOpen, Wifi, Zap } from 'lucide-vue-next'
import { settingsApi, type MqttConfig, type HttpApiConfig, type SensorType } from '@/api/settings.api'
import { useToast } from '@/composables/useToast'

const { showToast } = useToast()
const mqttConfig = ref<MqttConfig | null>(null)
const httpConfig = ref<HttpApiConfig | null>(null)
const sensorTypes = ref<SensorType[]>([])
const loading = ref(false)
const activeTab = ref<'mqtt' | 'http' | 'sensors'>('mqtt')

onMounted(async () => {
  await loadConfigs()
})

async function loadConfigs() {
  loading.value = true
  try {
    const [mqtt, http, sensors] = await Promise.all([
      settingsApi.getMqttConfig(),
      settingsApi.getHttpApiConfig(),
      settingsApi.getSensorTypes(),
    ])
    mqttConfig.value = mqtt
    httpConfig.value = http
    sensorTypes.value = sensors
  } catch (error: any) {
    showToast(error.message || 'Failed to load configuration', 'error')
  } finally {
    loading.value = false
  }
}

async function copyToClipboard(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    showToast(`${label} copied to clipboard`, 'success')
  } catch (error) {
    showToast('Failed to copy to clipboard', 'error')
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold text-text">Device Integration</h1>
      <p class="mt-1 text-sm text-text/60">
        Complete guide for integrating ESP32 and other IoT devices with FactoryBox
      </p>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="flex items-center gap-3 text-text/60">
        <div class="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <span>Loading configuration...</span>
      </div>
    </div>

    <template v-else>
      <!-- Tabs -->
      <div class="border-b border-border">
        <div class="flex gap-4">
          <button
            @click="activeTab = 'mqtt'"
            class="relative px-4 py-3 text-sm font-medium transition-colors"
            :class="
              activeTab === 'mqtt'
                ? 'text-primary border-b-2 border-primary'
                : 'text-text/60 hover:text-text'
            "
          >
            <div class="flex items-center gap-2">
              <Wifi class="h-4 w-4" />
              MQTT Protocol
            </div>
          </button>
          <button
            @click="activeTab = 'http'"
            class="relative px-4 py-3 text-sm font-medium transition-colors"
            :class="
              activeTab === 'http'
                ? 'text-primary border-b-2 border-primary'
                : 'text-text/60 hover:text-text'
            "
          >
            <div class="flex items-center gap-2">
              <Zap class="h-4 w-4" />
              HTTP API
            </div>
          </button>
          <button
            @click="activeTab = 'sensors'"
            class="relative px-4 py-3 text-sm font-medium transition-colors"
            :class="
              activeTab === 'sensors'
                ? 'text-primary border-b-2 border-primary'
                : 'text-text/60 hover:text-text'
            "
          >
            <div class="flex items-center gap-2">
              <Server class="h-4 w-4" />
              Sensor Types
            </div>
          </button>
        </div>
      </div>

      <!-- MQTT Tab -->
      <div v-if="activeTab === 'mqtt' && mqttConfig" class="space-y-6">
        <!-- Broker Settings -->
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <Server class="h-5 w-5 text-primary" />
              MQTT Broker Settings
            </h3>
          </div>
          <div class="p-6 space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="text-sm font-medium text-text/70">Host</label>
                <div class="mt-1 flex items-center gap-2">
                  <code class="flex-1 rounded bg-bg px-3 py-2 text-sm text-text font-mono">
                    {{ mqttConfig.broker.host }}
                  </code>
                  <button
                    @click="copyToClipboard(mqttConfig.broker.host, 'Host')"
                    class="rounded p-2 hover:bg-bg transition-colors"
                  >
                    <Copy class="h-4 w-4 text-text/60" />
                  </button>
                </div>
              </div>
              <div>
                <label class="text-sm font-medium text-text/70">Port</label>
                <div class="mt-1 flex items-center gap-2">
                  <code class="flex-1 rounded bg-bg px-3 py-2 text-sm text-text font-mono">
                    {{ mqttConfig.broker.port }}
                  </code>
                  <button
                    @click="copyToClipboard(String(mqttConfig.broker.port), 'Port')"
                    class="rounded p-2 hover:bg-bg transition-colors"
                  >
                    <Copy class="h-4 w-4 text-text/60" />
                  </button>
                </div>
              </div>
            </div>

            <div v-if="mqttConfig.auth.requiresAuth">
              <label class="text-sm font-medium text-text/70">Authentication</label>
              <div class="mt-1 rounded bg-bg px-3 py-2 text-sm text-text">
                Username: <code class="text-primary">{{ mqttConfig.auth.username }}</code>
                <br />
                Password: <span class="text-text/60">{{ mqttConfig.auth.password }}</span>
              </div>
            </div>
            <div v-else class="rounded bg-green-50 dark:bg-green-900/20 px-3 py-2 text-sm text-green-800 dark:text-green-200">
              No authentication required
            </div>
          </div>
        </div>

        <!-- Topic Structure -->
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <BookOpen class="h-5 w-5 text-primary" />
              Topic Structure
            </h3>
          </div>
          <div class="p-6 space-y-3">
            <div>
              <label class="text-sm font-medium text-text/70">Data Topic</label>
              <div class="mt-1 flex items-center gap-2">
                <code class="flex-1 rounded bg-bg px-3 py-2 text-sm text-text font-mono">
                  {{ mqttConfig.topics.data }}
                </code>
                <button
                  @click="copyToClipboard(mqttConfig.topics.data, 'Data topic')"
                  class="rounded p-2 hover:bg-bg transition-colors"
                >
                  <Copy class="h-4 w-4 text-text/60" />
                </button>
              </div>
            </div>
            <div>
              <label class="text-sm font-medium text-text/70">Status Topic</label>
              <div class="mt-1 flex items-center gap-2">
                <code class="flex-1 rounded bg-bg px-3 py-2 text-sm text-text font-mono">
                  {{ mqttConfig.topics.status }}
                </code>
                <button
                  @click="copyToClipboard(mqttConfig.topics.status, 'Status topic')"
                  class="rounded p-2 hover:bg-bg transition-colors"
                >
                  <Copy class="h-4 w-4 text-text/60" />
                </button>
              </div>
            </div>
            <div>
              <label class="text-sm font-medium text-text/70">Command Topic (Subscribe)</label>
              <div class="mt-1 flex items-center gap-2">
                <code class="flex-1 rounded bg-bg px-3 py-2 text-sm text-text font-mono">
                  {{ mqttConfig.topics.command }}
                </code>
                <button
                  @click="copyToClipboard(mqttConfig.topics.command, 'Command topic')"
                  class="rounded p-2 hover:bg-bg transition-colors"
                >
                  <Copy class="h-4 w-4 text-text/60" />
                </button>
              </div>
            </div>
            <p class="text-sm text-text/60">
              Replace <code class="text-primary">{`{deviceId}`}</code> with your actual device ID
            </p>
          </div>
        </div>

        <!-- Example Payload -->
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4 flex items-center justify-between">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <Code class="h-5 w-5 text-primary" />
              Example Data Payload
            </h3>
            <button
              @click="copyToClipboard(JSON.stringify(mqttConfig.examples.publishData.payload, null, 2), 'Example payload')"
              class="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text hover:bg-bg transition-colors"
            >
              <Copy class="h-4 w-4" />
              Copy JSON
            </button>
          </div>
          <div class="p-6">
            <pre class="rounded-lg bg-bg p-4 overflow-x-auto text-sm"><code>{{ JSON.stringify(mqttConfig.examples.publishData.payload, null, 2) }}</code></pre>
          </div>
        </div>

        <!-- Arduino Code -->
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4 flex items-center justify-between">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <Code class="h-5 w-5 text-primary" />
              Arduino Code Example
            </h3>
            <button
              @click="copyToClipboard(mqttConfig.arduinoCode, 'Arduino code')"
              class="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text hover:bg-bg transition-colors"
            >
              <Copy class="h-4 w-4" />
              Copy Code
            </button>
          </div>
          <div class="p-6">
            <pre class="rounded-lg bg-bg p-4 overflow-x-auto text-xs"><code>{{ mqttConfig.arduinoCode }}</code></pre>
          </div>
        </div>
      </div>

      <!-- HTTP Tab -->
      <div v-if="activeTab === 'http' && httpConfig" class="space-y-6">
        <!-- Endpoint -->
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <Zap class="h-5 w-5 text-primary" />
              API Endpoint
            </h3>
          </div>
          <div class="p-6 space-y-4">
            <div>
              <label class="text-sm font-medium text-text/70">Endpoint URL</label>
              <div class="mt-1 flex items-center gap-2">
                <code class="flex-1 rounded bg-bg px-3 py-2 text-sm text-text font-mono">
                  {{ httpConfig.endpoint }}
                </code>
                <button
                  @click="copyToClipboard(httpConfig.endpoint, 'Endpoint URL')"
                  class="rounded p-2 hover:bg-bg transition-colors"
                >
                  <Copy class="h-4 w-4 text-text/60" />
                </button>
              </div>
            </div>
            <div>
              <label class="text-sm font-medium text-text/70">Method</label>
              <div class="mt-1">
                <span class="inline-block rounded bg-green-100 dark:bg-green-900/30 px-2.5 py-1 text-sm font-medium text-green-800 dark:text-green-200">
                  {{ httpConfig.method }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- cURL Example -->
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4 flex items-center justify-between">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <Code class="h-5 w-5 text-primary" />
              cURL Example
            </h3>
            <button
              @click="copyToClipboard(httpConfig.curlExample, 'cURL command')"
              class="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text hover:bg-bg transition-colors"
            >
              <Copy class="h-4 w-4" />
              Copy Command
            </button>
          </div>
          <div class="p-6">
            <pre class="rounded-lg bg-bg p-4 overflow-x-auto text-sm"><code>{{ httpConfig.curlExample }}</code></pre>
          </div>
        </div>

        <!-- Arduino Code -->
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4 flex items-center justify-between">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <Code class="h-5 w-5 text-primary" />
              Arduino Code Example
            </h3>
            <button
              @click="copyToClipboard(httpConfig.arduinoCode, 'Arduino code')"
              class="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text hover:bg-bg transition-colors"
            >
              <Copy class="h-4 w-4" />
              Copy Code
            </button>
          </div>
          <div class="p-6">
            <pre class="rounded-lg bg-bg p-4 overflow-x-auto text-xs"><code>{{ httpConfig.arduinoCode }}</code></pre>
          </div>
        </div>
      </div>

      <!-- Sensors Tab -->
      <div v-if="activeTab === 'sensors'" class="space-y-6">
        <div class="rounded-lg border border-border bg-surface">
          <div class="border-b border-border px-6 py-4">
            <h3 class="flex items-center gap-2 text-lg font-semibold text-text">
              <Server class="h-5 w-5 text-primary" />
              Supported Sensor Types
            </h3>
            <p class="mt-1 text-sm text-text/60">
              {{ sensorTypes.length }} sensor types supported
            </p>
          </div>
          <div class="p-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div
                v-for="sensor in sensorTypes"
                :key="sensor.type"
                class="flex items-start gap-3 rounded-lg border border-border bg-bg p-4 hover:border-primary/50 transition-colors"
              >
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <code class="text-sm font-medium text-primary">{{ sensor.type }}</code>
                    <span class="text-xs text-text/60">{{ sensor.unit }}</span>
                  </div>
                  <p class="mt-1 text-sm text-text/70">{{ sensor.description }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
