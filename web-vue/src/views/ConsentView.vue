<script setup lang="ts">
import { AuButton, AuCheckbox, AuField, AuPasswordInput, toast } from 'audhumla'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getState, reauthenticate, type Consent } from '@/api/auth'
import { decide, getConsent } from '@/api/consent'
import PortalCard from '@/components/PortalCard.vue'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const route = useRoute()
const router = useRouter()
const { leaveFor } = usePortal()
const query = (name: string) => (typeof route.query[name] === 'string' ? (route.query[name] as string) : undefined)
const flowID = query('flow_id')
const subflow = query('subflow')
const userCode = query('user_code')

const consent = ref<Consent>()
const claims = ref<string[]>([])
const remember = ref(false)
const password = ref('')
const busy = ref(false)

const scopeText = (scope: string) => t(`scopes.${scope}`, { ns: 'consent', defaultValue: scope })
const claimText = (claim: string) => claim.charAt(0).toUpperCase() + claim.slice(1).replace(/_/g, ' ')

onMounted(async () => {
  try {
    if ((await getState()).authentication_level === 0 || (!flowID && !userCode)) return void router.replace({ name: 'login', query: route.query })
    consent.value = await getConsent(flowID, userCode)
    claims.value = consent.value.claims ?? []
  } catch {
    router.replace({ name: 'login' })
  }
})

async function finish(accept: boolean) {
  if (!consent.value) return
  busy.value = true
  try {
    if (accept && consent.value.require_login) {
      await reauthenticate(password.value, {})
      consent.value = await getConsent(flowID, userCode)
      consent.value.require_login = false
    }
    const reply = await decide({ clientID: consent.value.client_id, accept, claims: claims.value, preConfigure: remember.value, flowID, subflow, userCode })
    if (reply?.redirect_uri && (await leaveFor(reply.redirect_uri))) return
    await router.replace({ name: 'completion', query: { decision: accept ? 'accepted' : 'rejected' } })
  } catch {
    toast.danger(accept && consent.value?.require_login ? t('Failed to confirm your identity') : t('Failed to redirect you'))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PortalCard :description="t('Consent Request', { ns: 'consent' })">
    <div v-if="consent" class="flex flex-col gap-4 text-left">
      <p class="text-center text-ink">
        <strong class="text-ink-strong">{{ consent.client_description || consent.client_id }}</strong>
        {{ t('would like to access the following', { ns: 'consent', defaultValue: 'would like to access:' }) }}
      </p>
      <ul class="list-disc space-y-1 pl-5 text-sm">
        <li v-for="scope in consent.scopes" :key="scope">{{ scopeText(scope) }}</li>
      </ul>
      <div v-if="consent.essential_claims?.length || consent.claims?.length" class="flex flex-col gap-2">
        <label v-for="claim in consent.claims ?? []" :key="claim" class="flex items-center gap-2 text-sm">
          <AuCheckbox :model-value="claims.includes(claim)" :disabled="consent.essential_claims?.includes(claim)" @update:model-value="claims = $event ? [...claims, claim] : claims.filter((c) => c !== claim)" />
          {{ claimText(claim) }}
        </label>
      </div>
      <label v-if="consent.pre_configuration" class="flex items-center gap-2 text-sm text-ink-muted">
        <AuCheckbox v-model="remember" />
        {{ t('Remember Consent', { ns: 'consent' }) }}
      </label>
      <AuField v-if="consent.require_login" :label="t('Password')" label-inside :description="t('Enter your password to confirm your identity')">
        <AuPasswordInput v-model="password" autocomplete="current-password" />
      </AuField>
      <div class="flex gap-3">
        <AuButton variant="secondary" block :disabled="busy" @click="finish(false)">{{ t('Deny', { ns: 'consent' }) }}</AuButton>
        <AuButton variant="primary" block :loading="busy" :disabled="consent.require_login && !password" @click="finish(true)">{{ t('Accept', { ns: 'consent' }) }}</AuButton>
      </div>
    </div>
  </PortalCard>
</template>
