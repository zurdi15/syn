<script setup lang="ts">
import { AuConfirmHost, AuToaster } from 'audhumla'
</script>

<template>
  <RouterView />
  <AuToaster />
  <AuConfirmHost />
</template>
