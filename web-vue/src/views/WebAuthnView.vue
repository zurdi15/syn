<script setup lang="ts">
import { AuButton, toast } from 'audhumla'
import { onMounted, ref } from 'vue'

import { getUserInfo, signInWithSecurityKey } from '@/api/auth'
import MethodSwitch from '@/components/MethodSwitch.vue'
import PortalCard from '@/components/PortalCard.vue'
import { useFlow } from '@/composables/flow'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const { flow } = useFlow()
const { advance, leaveFor } = usePortal()
const name = ref('')
const busy = ref(false)

async function start() {
  busy.value = true
  try {
    const result = await signInWithSecurityKey(flow())
    if ('failure' in result) {
      if (result.failure !== 'cancelled') toast.danger(t('There was an issue completing sign in process'))
      return
    }
    if (result.redirect && (await leaveFor(result.redirect))) return
    await advance(flow())
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  name.value = (await getUserInfo()).display_name
  await start()
})
</script>

<template>
  <PortalCard :description="`${t('Hi')} ${name}`">
    <div class="flex flex-col items-center gap-4">
      <h2 class="text-base font-semibold text-ink-strong">{{ t('Security Key') }}</h2>
      <p class="text-sm text-ink-muted">{{ t('Touch the token of your security key') }}</p>
      <AuButton variant="primary" :loading="busy" @click="start">{{ t('Retry') }}</AuButton>
    </div>
    <MethodSwitch current="webauthn" />
  </PortalCard>
</template>
