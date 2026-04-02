<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  modelValue?: string | number
  label?: string
  placeholder?: string
  type?: string
  error?: string
  hint?: string
  disabled?: boolean
  required?: boolean
  prefix?: string
  readonly?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const id = `input-${Math.random().toString(36).slice(2)}`
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label v-if="label" :for="id" class="text-sm font-medium text-text">
      {{ label }}
      <span v-if="required" class="text-error ml-0.5">*</span>
    </label>

    <div class="relative flex items-center">
      <span
        v-if="prefix"
        class="absolute left-3 text-text-muted text-sm select-none"
      >
        {{ prefix }}
      </span>
      <input
        :id="id"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :readonly="readonly"
        :class="[
          'w-full rounded-lg border bg-surface text-text text-sm transition-colors duration-150',
          'placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary',
          prefix ? 'pl-8' : 'pl-3.5',
          'pr-3.5 py-2.5',
          error
            ? 'border-error focus:ring-error/30 focus:border-error'
            : 'border-default hover:border-text-muted',
          disabled ? 'opacity-50 cursor-not-allowed' : '',
          readonly ? 'cursor-default' : '',
        ]"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <p v-if="error" class="text-xs text-error">{{ error }}</p>
    <p v-else-if="hint" class="text-xs text-text-muted">{{ hint }}</p>
  </div>
</template>
