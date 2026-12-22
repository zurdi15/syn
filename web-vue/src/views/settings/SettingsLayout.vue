<script setup lang="ts">
import { AuButton, AuPageHeader, AuTabs } from 'audhumla'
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
    <AuPageHeader :title="t('Settings', { ns: 'settings' })" inner-class="mx-auto w-full max-w-3xl px-3 md:px-3 lg:px-3">
      <template #actions>
        <AuButton variant="ghost" size="sm" @click="router.push({ name: 'authenticated' })">{{ t('Close', { ns: 'settings' }) }}</AuButton>
      </template>
      <template #below>
        <div class="mx-auto max-w-3xl px-4">
          <AuTabs v-model="tab" :label="t('Settings', { ns: 'settings' })" :tabs="[{ value: 'security', label: t('Security', { ns: 'settings' }) }, { value: 'twofactor', label: t('Two-Factor Authentication', { ns: 'settings' }) }]" />
        </div>
      </template>
    </AuPageHeader>
    <main class="mx-auto max-w-3xl p-4 sm:p-6"><RouterView /></main>
    <ElevationHost />
  </div>
</template>
