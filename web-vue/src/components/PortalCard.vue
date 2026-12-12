<script setup lang="ts">
import { AuLoginScreen } from 'audhumla'

import logo from '@/syn.svg'

defineProps<{ description?: string }>()
</script>

<template>
  <AuLoginScreen title="Syn" :description="description" :logo="logo">
    <slot />
  </AuLoginScreen>
</template>
