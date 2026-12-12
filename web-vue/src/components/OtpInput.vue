<script setup lang="ts">
import { nextTick, ref } from 'vue'

const props = withDefaults(defineProps<{ length?: number; disabled?: boolean; invalid?: boolean; label: string }>(), {
  length: 6,
  disabled: false,
  invalid: false,
})
const model = defineModel<string>({ default: '' })
const emit = defineEmits<{ complete: [code: string] }>()
const boxes = ref<HTMLInputElement[]>([])

function set(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, props.length)
  model.value = digits
  if (digits.length === props.length) emit('complete', digits)
}

async function onInput(index: number, event: Event) {
  const typed = (event.target as HTMLInputElement).value.replace(/\D/g, '')
  const current = model.value.split('')
  current.splice(index, 1, ...typed.split(''))
  set(current.join(''))
  await nextTick()
  boxes.value[Math.min(index + Math.max(typed.length, 1), props.length - 1)]?.focus()
}

function onKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !model.value[index] && index > 0) boxes.value[index - 1]?.focus()
}

function onPaste(event: ClipboardEvent) {
  event.preventDefault()
  set(event.clipboardData?.getData('text') ?? '')
}
</script>

<template>
  <div role="group" :aria-label="label" class="flex justify-center gap-2">
    <input
      v-for="index in length"
      :key="index"
      :ref="(element) => (boxes[index - 1] = element as HTMLInputElement)"
      :value="model[index - 1] ?? ''"
      :disabled="disabled"
      :aria-invalid="invalid || undefined"
      inputmode="numeric"
      autocomplete="one-time-code"
      maxlength="6"
      class="size-11 min-w-0 rounded-ctl border border-line-strong bg-surface-sunken text-center text-lg text-ink outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:opacity-50 aria-invalid:border-danger"
      @input="onInput(index - 1, $event)"
      @keydown="onKeydown(index - 1, $event)"
      @paste="onPaste"
    />
  </div>
</template>
