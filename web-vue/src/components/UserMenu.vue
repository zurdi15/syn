<script setup lang="ts">
import { AuAvatar, AuMenu } from 'audhumla'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getState, getUserInfo, signOut } from '@/api/auth'
import { t } from '@/i18n'

const route = useRoute()
const router = useRouter()
const name = ref('')
const hidden = computed(() => !name.value || route.name === 'login' || route.matched.some((r) => r.path === '/settings'))
const inFlow = computed(() => typeof route.query.flow === 'string' || typeof route.query.rd === 'string')

watch(
  () => route.fullPath,
  async () => {
    try {
      name.value = (await getState()).authentication_level > 0 ? (await getUserInfo()).display_name : ''
    } catch {
      name.value = ''
    }
  },
  { immediate: true },
)

async function leave(switchUser: boolean) {
  await signOut().catch(() => undefined)
  name.value = ''
  await router.replace({ name: 'login', query: switchUser ? route.query : {} })
}

const items = computed(() => [
  { label: t('Settings', { ns: 'settings' }), onSelect: () => void router.push({ name: 'security' }) },
  { type: 'separator' as const },
  ...(inFlow.value ? [{ label: t('Switch User'), onSelect: () => void leave(true) }] : []),
  { label: t('Logout'), onSelect: () => void leave(false) },
])
</script>

<template>
  <div v-if="!hidden" class="fixed top-3 right-3 z-20">
    <AuMenu :items="items" :title="t('Account Settings')" align="end">
      <template #trigger>
        <button type="button" class="rounded-full focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none" :aria-label="t('Account Settings')">
          <AuAvatar :name="name" size="md" />
        </button>
      </template>
    </AuMenu>
  </div>
</template>
