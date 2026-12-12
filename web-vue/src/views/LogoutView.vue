<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { signOut } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { useFlow } from '@/composables/flow'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const router = useRouter()
const { redirectionURL } = useFlow()
const { leaveFor } = usePortal()

onMounted(async () => {
  const target = redirectionURL()
  const reply = await signOut(target).catch(() => undefined)
  await new Promise((resolve) => setTimeout(resolve, 1200))
  if (target && reply?.safeTargetURL && (await leaveFor(target))) return
  await router.replace({ name: 'login' })
})
</script>

<template>
  <PortalCard :description="t('Logging out')">
    <p class="text-center text-ink-muted">{{ t('You have been logged out') }}</p>
  </PortalCard>
</template>
