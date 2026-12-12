<script setup lang="ts">
import { AuTabs } from 'audhumla'
import { onMounted, ref } from 'vue'

import { getUserInfo, type UserInfo } from '@/api/auth'
import { t } from '@/i18n'

const info = ref<UserInfo>()
const tab = ref('security')
onMounted(async () => (info.value = await getUserInfo()))
</script>

<template>
  <div class="min-h-dvh bg-canvas text-ink">
    <header class="sticky top-0 z-10 border-b border-line bg-surface">
      <div class="mx-auto flex h-14 max-w-3xl items-center px-4">
        <h1 class="text-base font-semibold text-ink-strong">{{ t('Settings', { ns: 'settings' }) }}</h1>
      </div>
      <div class="mx-auto max-w-3xl px-4">
        <AuTabs v-model="tab" :label="t('Settings', { ns: 'settings' })" :tabs="[{ value: 'security', label: t('Security', { ns: 'settings' }) }, { value: 'twofactor', label: t('Two-Factor Authentication', { ns: 'settings' }) }]" />
      </div>
    </header>
    <main class="mx-auto max-w-3xl p-4 sm:p-6">
      <h2 class="mb-4 text-xl font-semibold text-ink-strong">{{ t('Security', { ns: 'settings' }) }}</h2>
      <section class="rounded-card border border-line bg-surface p-4 sm:p-6">
        <dl v-if="info" class="divide-y divide-line">
          <div class="py-3 first:pt-0">
            <dt class="text-sm text-ink-muted">{{ t('Name', { ns: 'settings' }) }}</dt>
            <dd class="font-medium">{{ info.display_name }}</dd>
          </div>
          <div class="py-3 last:pb-0">
            <dt class="text-sm text-ink-muted">{{ t('Email', { ns: 'settings' }) }}</dt>
            <dd v-for="email in info.emails" :key="email" class="font-medium break-all">{{ email }}</dd>
          </div>
        </dl>
      </section>
    </main>
  </div>
</template>
