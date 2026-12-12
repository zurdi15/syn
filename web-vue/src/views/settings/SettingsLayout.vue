<script setup lang="ts">
import { AuButton, AuTabs } from 'audhumla'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ElevationHost from '@/components/ElevationHost.vue'
import { t } from '@/i18n'

const route = useRoute()
const router = useRouter()
const tab = computed({
  get: () => (route.name === 'twofactor' ? 'twofactor' : 'security'),
  set: (value) => void router.push({ name: value }),
})
</script>

<template>
  <div class="min-h-dvh bg-canvas text-ink">
    <header class="sticky top-0 z-10 border-b border-line bg-surface">
      <div class="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <h1 class="text-base font-semibold text-ink-strong">{{ t('Settings', { ns: 'settings' }) }}</h1>
        <AuButton variant="ghost" size="sm" @click="router.push({ name: 'authenticated' })">{{ t('Close', { ns: 'settings' }) }}</AuButton>
      </div>
      <div class="mx-auto max-w-3xl px-4">
        <AuTabs v-model="tab" :label="t('Settings', { ns: 'settings' })" :tabs="[{ value: 'security', label: t('Security', { ns: 'settings' }) }, { value: 'twofactor', label: t('Two-Factor Authentication', { ns: 'settings' }) }]" />
      </div>
    </header>
    <main class="mx-auto max-w-3xl p-4 sm:p-6"><RouterView /></main>
    <ElevationHost />
  </div>
</template>
