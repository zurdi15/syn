<script setup lang="ts">
import { AuButton, AuDialog, AuField, AuInput, AuOtpInput, AuPasswordInput, toast } from 'audhumla'
import { computed, ref, watch } from 'vue'

import { getUserInfo, passwordSecondFactor, type UserInfo } from '@/api/auth'
import { generateElevation, verifyElevation } from '@/api/settings'
import { signInWithSecurityKey } from '@/api/auth'
import { completeTotp } from '@/api/auth'
import { pendingElevation } from '@/composables/elevation'
import { t } from '@/i18n'

type Step = 'method' | 'password' | 'totp' | 'code'

const step = ref<Step>('method')
const info = ref<UserInfo>()
const password = ref('')
const totp = ref('')
const code = ref('')
const busy = ref(false)
const open = computed({
  get: () => pendingElevation.value !== null,
  set: (value) => !value && pendingElevation.value?.resolve(false),
})

const needsSecondFactor = computed(() => {
  const e = pendingElevation.value?.elevation
  return !!e && !((e.skip_second_factor || !e.require_second_factor) && !e.can_skip_second_factor)
})

watch(pendingElevation, async (pending) => {
  if (!pending) return
  password.value = totp.value = code.value = ''
  try {
    info.value = await getUserInfo()
  } catch {
    // Without knowing what the person can prove there is no step to show.
    toast.danger(t('Failed to confirm your identity'))
    return pending.resolve(false)
  }
  if (!pending.elevation.factor_knowledge) step.value = 'password'
  else if (needsSecondFactor.value) step.value = 'method'
  else await startCode()
})

async function guarded(action: () => Promise<boolean>, failure: string) {
  busy.value = true
  try {
    if (await action()) await startCode()
    else toast.danger(t(failure))
  } catch {
    toast.danger(t(failure))
  } finally {
    busy.value = false
  }
}

const submitPassword = () =>
  guarded(async () => {
    await passwordSecondFactor(password.value, {})
    return true
  }, 'Failed to confirm your identity')

const submitTotp = (passcode: string) =>
  guarded(async () => !(await completeTotp(passcode, {})).limited, 'The One-Time Password might be wrong')

const useSecurityKey = () =>
  guarded(async () => !('failure' in (await signInWithSecurityKey({}))), 'There was an issue completing sign in process')

async function startCode() {
  step.value = 'code'
  await generateElevation().catch(() => toast.danger(t('Failed to send the One-Time Code')))
}

async function submitCode() {
  busy.value = true
  try {
    if (await verifyElevation(code.value)) pendingElevation.value?.resolve(true)
    else toast.danger(t('The One-Time Code is incorrect'))
  } catch {
    toast.danger(t('Failed to confirm your identity'))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuDialog v-model:open="open" :title="t('Identity Verification')" :description="step === 'password' ? t('Enter your password to confirm your identity') : undefined">
    <form v-if="step === 'password'" class="flex flex-col gap-4" @submit.prevent="submitPassword">
      <AuField :label="t('Password')" label-inside>
        <AuPasswordInput v-model="password" autocomplete="current-password" autofocus />
      </AuField>
      <AuButton type="submit" variant="primary" block :loading="busy">{{ t('Confirm') }}</AuButton>
    </form>
    <div v-else-if="step === 'method'" class="flex flex-col gap-2">
      <AuButton v-if="info?.has_totp" variant="secondary" block @click="step = 'totp'">{{ t('One-Time Password') }}</AuButton>
      <AuButton v-if="info?.has_webauthn" variant="secondary" block :loading="busy" @click="useSecurityKey">{{ t('Security Key') }}</AuButton>
      <AuButton v-if="pendingElevation?.elevation.can_skip_second_factor" variant="secondary" block @click="startCode">{{ t('Email One-Time Code') }}</AuButton>
    </div>
    <div v-else-if="step === 'totp'" class="flex flex-col items-center gap-4">
      <AuOtpInput v-model="totp" :label="t('Enter One-Time Password')" autofocus :disabled="busy" @complete="submitTotp" />
    </div>
    <form v-else class="flex flex-col gap-4" @submit.prevent="submitCode">
      <p class="text-sm text-ink-muted">{{ t('A One-Time Code has been sent to your email') }}</p>
      <AuField :label="t('One-Time Code')" label-inside>
        <AuInput v-model="code" autofocus autocomplete="one-time-code" />
      </AuField>
      <AuButton type="submit" variant="primary" block :loading="busy" :disabled="!code">{{ t('Confirm') }}</AuButton>
    </form>
  </AuDialog>
</template>
