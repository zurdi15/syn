<script setup lang="ts">
import { AuButton, AuField, AuInput, toast } from 'audhumla'
import { ref } from 'vue'

import { startPasswordReset } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { t } from '@/i18n'

const username = ref('')
const busy = ref(false)
const sent = ref(false)

async function submit() {
  if (!username.value) return
  busy.value = true
  try {
    const reply = await startPasswordReset(username.value)
    if (reply.limited) toast.warning(t('You have made too many requests'))
    else sent.value = true
  } catch {
    toast.danger(t('There was an issue initiating the password reset process'))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PortalCard :description="t('Reset password')">
    <p v-if="sent" class="text-center text-ink">{{ t('An email has been sent to your address to complete the process') }}</p>
    <form v-else class="flex flex-col gap-4 text-left" @submit.prevent="submit">
      <AuField :label="t('Username')" label-inside>
        <AuInput v-model="username" autocomplete="username" autofocus />
      </AuField>
      <AuButton type="submit" variant="primary" size="lg" block :loading="busy">{{ t('Reset') }}</AuButton>
    </form>
    <RouterLink :to="{ name: 'login' }" class="mt-4 block text-center text-sm text-accent hover:underline">{{ t('Cancel') }}</RouterLink>
  </PortalCard>
</template>
