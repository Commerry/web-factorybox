<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Cpu, MapPin, Tag, Info, Copy, Check } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useDeviceStore } from '@/stores/device.store'
import { useToast } from '@/composables/useToast'
import AppCard from '@/components/common/AppCard.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppInput from '@/components/common/AppInput.vue'

defineOptions({ layout: DashboardLayout })

const router = useRouter()
const deviceStore = useDeviceStore()
const toast = useToast()

const form = ref({ name: '', type: 'ESP32', location: '', description: '' })
const errors = ref<Record<string, string>>({})
const submitting = ref(false)
const created = ref<{ apiKey: string; mqttTopic: string; deviceId: string } | null>(null)
const copiedField = ref('')

const deviceTypes = ['ESP32', 'ESP8266', 'ESP32-S2', 'ESP32-S3', 'ESP32-C3', 'Custom']

function validate() {
  errors.value = {}
  if (!form.value.name.trim()) errors.value.name = 'Device name is required'
  else if (form.value.name.length < 2) errors.value.name = 'Name must be at least 2 characters'
  return !Object.keys(errors.value).length
}

async function submit() {
  if (!validate()) return
  submitting.value = true
  try {
    const device = await deviceStore.createDevice({
      name: form.value.name.trim(),
      type: form.value.type,
      location: form.value.location.trim() || undefined,
      description: form.value.description.trim() || undefined,
    })
    created.value = { apiKey: device.apiKey, mqttTopic: device.mqttTopic, deviceId: device.deviceId }
    toast.success('Device created', 'Configure your ESP32 with the credentials below')
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? 'Failed to create device'
    if (msg.toLowerCase().includes('limit')) {
      errors.value.name = 'Device limit reached. Upgrade your license to add more devices.'
    } else {
      toast.error(msg)
    }
  } finally {
    submitting.value = false
  }
}

async function copy(text: string, field: string) {
  await navigator.clipboard.writeText(text)
  copiedField.value = field
  setTimeout(() => { copiedField.value = '' }, 2000)
}

const payloadExample = computed(() => {
  if (!created.value) return ''
  return JSON.stringify({
    api_key: created.value.apiKey,
    sensors: [
      { type: 'temperature', value: 25.5, unit: '°C' },
      { type: 'humidity', value: 60.2, unit: '%' },
    ],
  }, null, 2)
})
</script>

<template>
  <div class="p-6 max-w-2xl mx-auto space-y-6">
    <!-- Back -->
    <button @click="router.push('/devices')" class="flex items-center gap-1.5 text-sm text-text-secondary hover:text-text transition-colors">
      <ArrowLeft :size="16" />
      Back to devices
    </button>

    <div>
      <h1 class="text-2xl font-bold text-text">Add Device</h1>
      <p class="text-sm text-text-secondary mt-1">Register a new ESP32/ESP8266 device to start monitoring</p>
    </div>

    <!-- Success panel -->
    <template v-if="created">
      <AppCard class="border-success/30 bg-success-bg/20">
        <div class="flex items-start gap-3 mb-4">
          <div class="w-8 h-8 rounded-lg bg-success/20 flex items-center justify-center text-success shrink-0">
            <Cpu :size="16" />
          </div>
          <div>
            <p class="font-semibold text-text">Device created</p>
            <p class="text-sm text-text-secondary">Use these credentials in your ESP32 firmware</p>
          </div>
        </div>

        <div class="space-y-3">
          <!-- Device ID -->
          <div>
            <p class="text-xs text-text-muted mb-1">Device ID</p>
            <div class="flex items-center gap-2">
              <code class="flex-1 text-sm font-mono bg-bg-secondary text-text px-3 py-2 rounded-lg truncate">{{ created.deviceId }}</code>
              <button @click="copy(created.deviceId, 'did')" class="p-2 rounded-lg hover:bg-surface-active text-text-muted hover:text-text transition-colors">
                <Check v-if="copiedField === 'did'" :size="15" class="text-success" />
                <Copy v-else :size="15" />
              </button>
            </div>
          </div>

          <!-- API Key -->
          <div>
            <p class="text-xs text-text-muted mb-1">API Key</p>
            <div class="flex items-center gap-2">
              <code class="flex-1 text-sm font-mono bg-bg-secondary text-text px-3 py-2 rounded-lg truncate">{{ created.apiKey }}</code>
              <button @click="copy(created.apiKey, 'key')" class="p-2 rounded-lg hover:bg-surface-active text-text-muted hover:text-text transition-colors">
                <Check v-if="copiedField === 'key'" :size="15" class="text-success" />
                <Copy v-else :size="15" />
              </button>
            </div>
          </div>

          <!-- MQTT Topic -->
          <div>
            <p class="text-xs text-text-muted mb-1">MQTT Topic</p>
            <div class="flex items-center gap-2">
              <code class="flex-1 text-sm font-mono bg-bg-secondary text-text px-3 py-2 rounded-lg truncate">{{ created.mqttTopic }}</code>
              <button @click="copy(created.mqttTopic, 'topic')" class="p-2 rounded-lg hover:bg-surface-active text-text-muted hover:text-text transition-colors">
                <Check v-if="copiedField === 'topic'" :size="15" class="text-success" />
                <Copy v-else :size="15" />
              </button>
            </div>
          </div>

          <!-- Payload example -->
          <div class="bg-bg-secondary rounded-xl p-4">
            <p class="text-xs font-medium text-text-secondary mb-2 flex items-center gap-1.5">
              <Info :size="12" />
              Payload format (publish to MQTT topic above)
            </p>
            <div class="flex items-start justify-between gap-2">
              <pre class="flex-1 text-xs font-mono text-text overflow-x-auto whitespace-pre-wrap">{{ payloadExample }}</pre>
              <button @click="copy(payloadExample, 'payload')" class="p-1.5 rounded text-text-muted hover:text-text shrink-0">
                <Check v-if="copiedField === 'payload'" :size="13" class="text-success" />
                <Copy v-else :size="13" />
              </button>
            </div>
          </div>
        </div>

        <div class="mt-4 flex gap-2">
          <AppButton variant="primary" @click="router.push('/devices/' + deviceStore.devices.find(d => d.deviceId === created?.deviceId)?.id)">View Device</AppButton>
          <AppButton variant="ghost" @click="router.push('/devices')">All Devices</AppButton>
        </div>
      </AppCard>
    </template>

    <!-- Form -->
    <AppCard v-else>
      <form @submit.prevent="submit" class="space-y-4">
        <!-- Name -->
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">Device Name <span class="text-error">*</span></label>
          <AppInput
            v-model="form.name"
            placeholder="e.g. Factory Floor Sensor 1"
            :error="errors.name"
          >
            <template #prefix><Tag :size="15" class="text-text-muted" /></template>
          </AppInput>
        </div>

        <!-- Type -->
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">Device Type</label>
          <div class="relative">
            <select
              v-model="form.type"
              class="w-full h-10 pl-9 pr-4 rounded-xl border border-default bg-bg text-text text-sm appearance-none focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
            >
              <option v-for="t in deviceTypes" :key="t" :value="t">{{ t }}</option>
            </select>
            <span class="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
              <Cpu :size="15" />
            </span>
          </div>
        </div>

        <!-- Location -->
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">Location <span class="text-xs text-text-muted font-normal">(optional)</span></label>
          <AppInput
            v-model="form.location"
            placeholder="e.g. Building A, Floor 2"
          >
            <template #prefix><MapPin :size="15" class="text-text-muted" /></template>
          </AppInput>
        </div>

        <!-- Description -->
        <div>
          <label class="block text-sm font-medium text-text mb-1.5">Description <span class="text-xs text-text-muted font-normal">(optional)</span></label>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="Brief description of this device..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-default bg-bg text-text text-sm resize-none focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-text-muted"
          />
        </div>

        <div class="pt-1 flex gap-2">
          <AppButton type="submit" variant="primary" :loading="submitting" class="flex-1">
            Create Device
          </AppButton>
          <AppButton type="button" variant="ghost" @click="router.push('/devices')">Cancel</AppButton>
        </div>
      </form>
    </AppCard>
  </div>
</template>
