<script setup lang="ts">
import { AuConfirmHost, AuToaster } from 'audhumla'

import UserMenu from '@/components/UserMenu.vue'
</script>

<template>
  <UserMenu />
  <RouterView />
  <AuToaster />
  <AuConfirmHost />
</template>
