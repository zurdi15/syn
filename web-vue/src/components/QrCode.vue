<script setup lang="ts">
import { encode } from 'uqr'
import { computed } from 'vue'

const props = defineProps<{ value: string; label: string }>()

// One path for every dark module. Black on white in both schemes: authenticator apps
// don't all read an inverted code.
const qr = computed(() => {
  const { size, data } = encode(props.value, { ecc: 'M', border: 3 })
  const d = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return { size, d }
})
</script>

<template>
  <svg :viewBox="`0 0 ${qr.size} ${qr.size}`" role="img" :aria-label="label" shape-rendering="crispEdges" class="size-48 rounded-ctl">
    <rect :width="qr.size" :height="qr.size" fill="white" />
    <path :d="qr.d" fill="black" />
  </svg>
</template>
