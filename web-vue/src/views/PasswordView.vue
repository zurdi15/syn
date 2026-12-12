<script setup lang="ts">
import { AuButton, AuField, AuPasswordInput, toast } from 'audhumla'
import { onMounted, ref } from 'vue'

import { getUserInfo, passwordSecondFactor } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { useFlow } from '@/composables/flow'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const { flow } = useFlow()
const { advance, leaveFor } = usePortal()
const name = ref('')
const password = ref('')
const busy = ref(false)
const failed = ref(false)

onMounted(async () => (name.value = (await getUserInfo()).display_name))

async function submit() {
  if (!password.value || busy.value) return
  busy.value = true
  failed.value = false
  try {
    const reply = await passwordSecondFactor(password.value, flow())
    if (reply?.redirect && (await leaveFor(reply.redirect))) return
    await advance(flow())
  } catch {
    failed.value = true
    password.value = ''
    toast.danger(t('Incorrect password'), { id: 'auth' })
  } finally {
    busy.value = false
  }
}

</script>

<template>
  <PortalCard :description="`${t('Hi')} ${name}`">
    <form class="flex flex-col gap-4 text-left" @submit.prevent="submit">
      <p class="text-center text-sm text-ink-muted">{{ t('Enter your password to confirm your identity') }}</p>
      <AuField :label="t('Password')" label-inside>
        <AuPasswordInput v-model="password" autocomplete="current-password" autofocus :invalid="failed" />
      </AuField>
      <AuButton type="submit" variant="primary" size="lg" block :loading="busy" :disabled="!password">{{ t('Sign in') }}</AuButton>
    </form>
  </PortalCard>
</template>
