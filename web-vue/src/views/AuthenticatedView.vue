<script setup lang="ts">
import { AuButton } from 'audhumla'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getUserInfo, signOut } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { t } from '@/i18n'

const router = useRouter()
const name = ref('')
onMounted(async () => (name.value = (await getUserInfo()).display_name))

async function logout() {
  await signOut()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <PortalCard :description="`${t('Hi')} ${name}`">
    <div class="flex flex-col items-center gap-3 py-2">
      <span class="grid size-17.5 place-items-center rounded-full bg-success-subtle text-success ring-1 ring-success/30">
        <svg viewBox="0 0 24 24" class="size-9" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
      </span>
      <p class="text-ink">{{ t('Authenticated') }}</p>
      <AuButton variant="ghost" size="sm" @click="logout">{{ t('Logout') }}</AuButton>
    </div>
  </PortalCard>
</template>
