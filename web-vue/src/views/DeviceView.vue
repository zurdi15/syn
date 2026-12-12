<script setup lang="ts">
import { AuButton, AuField, AuInput, toast } from 'audhumla'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getState } from '@/api/auth'
import { submitUserCode } from '@/api/consent'
import PortalCard from '@/components/PortalCard.vue'
import { t } from '@/i18n'

const route = useRoute()
const router = useRouter()
const code = ref(typeof route.query.user_code === 'string' ? route.query.user_code : '')
const busy = ref(false)

async function submit() {
  busy.value = true
  try {
    const flowID = typeof route.query.flow_id === 'string' ? route.query.flow_id : ''
    if (!(await submitUserCode(flowID, code.value))) throw new Error()
    const query = { flow: 'openid_connect', subflow: 'device_authorization', user_code: code.value, flow_id: flowID }
    const name = (await getState()).authentication_level === 0 ? 'login' : 'consent'
    await router.replace({ name, query })
  } catch {
    toast.danger(t('The code is invalid or expired', { ns: 'consent', defaultValue: 'The code is invalid or expired' }))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PortalCard :description="t('Confirm the Code', { ns: 'consent' })">
    <form class="flex flex-col gap-4 text-left" @submit.prevent="submit">
      <AuField :label="t('Code', { ns: 'consent' })" :description="t('Enter the code displayed on your device', { ns: 'consent' })">
        <AuInput v-model="code" autofocus autocomplete="off" />
      </AuField>
      <AuButton type="submit" variant="primary" size="lg" block :loading="busy" :disabled="!code">{{ t('Confirm', { ns: 'settings' }) }}</AuButton>
    </form>
  </PortalCard>
</template>
