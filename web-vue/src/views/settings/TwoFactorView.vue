<script setup lang="ts">
import { AuButton, AuChip, AuDialog, AuField, AuInput, AuOtpInput, AuSegmented, AuSelect, confirm, toast } from 'audhumla'
import { computed, onMounted, ref } from 'vue'

import { getConfiguration, getUserInfo, type Configuration, type Method, type UserInfo } from '@/api/auth'
import {
  cancelTotpRegistration,
  deleteCredential,
  deleteTotp,
  finishTotpRegistration,
  getCredentials,
  getTotpOptional,
  getTotpOptions,
  registerCredential,
  renameCredential,
  setPreferredMethod,
  startTotpRegistration,
  type TotpConfig,
  type TotpOptions,
  type WebAuthnCredential,
} from '@/api/settings'
import QrCode from '@/components/QrCode.vue'
import { ensureElevated } from '@/composables/elevation'
import { t } from '@/i18n'

const configuration = ref<Configuration>()
const info = ref<UserInfo>()
const totp = ref<TotpConfig | null>(null)
const credentials = ref<WebAuthnCredential[]>([])
const method = ref<Method>('totp')

const date = (iso?: string) => (iso ? new Date(iso).toLocaleString() : t('Never', { ns: 'settings' }))
const methodLabels: Record<Method, string> = { totp: 'One-Time Password', webauthn: 'WebAuthn', mobile_push: 'Mobile Push' }
const methodItems = computed(() => (configuration.value?.available_methods ?? []).map((value) => ({ value, label: t(methodLabels[value]) })))

async function load() {
  const [c, i, o, w] = await Promise.all([getConfiguration(), getUserInfo(), getTotpOptional(), getCredentials()])
  configuration.value = c
  info.value = i
  method.value = i.method
  totp.value = o
  credentials.value = w
}
onMounted(load)

async function changeMethod(next: Method) {
  method.value = next
  await setPreferredMethod(next).catch(() => toast.danger(t('There was an issue updating preferred 2FA method', { ns: 'settings' })))
}

const totpOpen = ref(false)
const totpStep = ref<'options' | 'secret' | 'verify'>('options')
const options = ref<TotpOptions>()
const chosen = ref({ algorithm: 'SHA1', length: 6, period: 30 })
const secret = ref<{ base32_secret: string; otpauth_url: string }>()
const totpCode = ref('')
const totpBusy = ref(false)
const totpFailed = ref(false)

async function beginTotp() {
  if (!(await ensureElevated())) return
  options.value = await getTotpOptions()
  chosen.value = { algorithm: options.value.algorithm, length: options.value.length, period: options.value.period }
  totpStep.value = 'options'
  totpCode.value = ''
  totpFailed.value = false
  totpOpen.value = true
}

async function showSecret() {
  totpBusy.value = true
  try {
    secret.value = await startTotpRegistration(chosen.value.algorithm, chosen.value.length, chosen.value.period)
    totpStep.value = 'secret'
  } catch {
    toast.danger(t('Failed to register device, the provided code is expired or has already been used', { ns: 'settings' }))
  } finally {
    totpBusy.value = false
  }
}

async function verifyTotp(code: string) {
  totpBusy.value = true
  totpFailed.value = false
  try {
    await finishTotpRegistration(code)
    totpOpen.value = false
    toast.success(t('Successfully registered the One-Time Password', { ns: 'settings' }))
    await load()
  } catch {
    totpFailed.value = true
    totpCode.value = ''
  } finally {
    totpBusy.value = false
  }
}

async function closeTotp(open: boolean) {
  totpOpen.value = open
  if (!open && totpStep.value !== 'options') await cancelTotpRegistration().catch(() => undefined)
}

async function removeTotp() {
  if (!(await ensureElevated())) return
  const ok = await confirm({ title: t('Remove One-Time Password', { ns: 'settings' }), confirmLabel: t('Remove', { ns: 'settings' }), tone: 'danger' })
  if (!ok) return
  const reply = await deleteTotp()
  if (reply.ok) await load()
  else toast.danger(t('There was a problem deleting the One-Time Password', { ns: 'settings' }))
}

const addingKey = ref(false)
const keyName = ref('')
const keyBusy = ref(false)

async function beginKey() {
  if (!(await ensureElevated())) return
  keyName.value = ''
  addingKey.value = true
}

async function addKey() {
  if (!keyName.value.trim()) return
  keyBusy.value = true
  try {
    const result = await registerCredential(keyName.value.trim())
    if (result.ok) {
      addingKey.value = false
      toast.success(t('Successfully registered the WebAuthn Credential', { ns: 'settings' }))
      await load()
    } else {
      toast.danger(result.message || t('Failed to register device', { ns: 'settings' }))
    }
  } finally {
    keyBusy.value = false
  }
}

const renaming = ref<WebAuthnCredential>()
const renamed = ref('')

function beginRename(credential: WebAuthnCredential) {
  renamed.value = credential.description
  renaming.value = credential
}

async function rename() {
  if (!renaming.value || !renamed.value.trim()) return
  if (!(await ensureElevated())) return
  const reply = await renameCredential(renaming.value.id, renamed.value.trim())
  if (reply.ok) {
    renaming.value = undefined
    await load()
  } else toast.danger(t('There was an issue updating the WebAuthn Credential', { ns: 'settings' }))
}

async function removeKey(credential: WebAuthnCredential) {
  if (!(await ensureElevated())) return
  const ok = await confirm({ title: t('Remove WebAuthn Credential', { ns: 'settings' }), description: credential.description, confirmLabel: t('Remove', { ns: 'settings' }), tone: 'danger' })
  if (!ok) return
  const reply = await deleteCredential(credential.id)
  if (reply.ok) await load()
  else toast.danger(t('There was a problem deleting the WebAuthn Credential', { ns: 'settings' }))
}
</script>

<template>
  <h2 class="mb-4 text-xl font-semibold text-ink-strong">{{ t('Two-Factor Authentication', { ns: 'settings' }) }}</h2>
  <div class="flex flex-col gap-4">
    <section v-if="methodItems.length > 1" class="rounded-card border border-line bg-surface p-4 sm:p-6">
      <h3 class="mb-3 text-base font-semibold text-ink-strong">{{ t('Preferred Method', { ns: 'settings' }) }}</h3>
      <AuSegmented :model-value="method" :items="methodItems" :label="t('Preferred Method', { ns: 'settings' })" block @update:model-value="changeMethod" />
    </section>

    <section class="rounded-card border border-line bg-surface p-4 sm:p-6">
      <div class="mb-3 flex items-center justify-between gap-3">
        <h3 class="text-base font-semibold text-ink-strong">{{ t('One-Time Password', { ns: 'settings' }) }}</h3>
        <AuButton v-if="!totp" variant="secondary" size="sm" @click="beginTotp">{{ t('Add', { ns: 'settings' }) }}</AuButton>
      </div>
      <p v-if="!totp" class="text-sm text-ink-muted">{{ t('No One-Time Password registered', { ns: 'settings' }) }}</p>
      <div v-else class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="font-medium">{{ totp.issuer }}</p>
          <p class="text-sm text-ink-muted">{{ t('Added', { ns: 'settings' }) }} {{ date(totp.created_at) }} · {{ t('Last Used', { ns: 'settings' }) }} {{ date(totp.last_used_at) }}</p>
          <AuChip class="mt-2" size="sm">{{ totp.algorithm }} · {{ totp.digits }} · {{ totp.period }}s</AuChip>
        </div>
        <AuButton variant="ghost" size="sm" @click="removeTotp">{{ t('Remove', { ns: 'settings' }) }}</AuButton>
      </div>
    </section>

    <section class="rounded-card border border-line bg-surface p-4 sm:p-6">
      <div class="mb-3 flex items-center justify-between gap-3">
        <h3 class="text-base font-semibold text-ink-strong">{{ t('WebAuthn Credentials', { ns: 'settings' }) }}</h3>
        <AuButton variant="secondary" size="sm" @click="beginKey">{{ t('Add', { ns: 'settings' }) }}</AuButton>
      </div>
      <p v-if="credentials.length === 0" class="text-sm text-ink-muted">{{ t('No WebAuthn Credentials registered', { ns: 'settings' }) }}</p>
      <ul v-else class="divide-y divide-line">
        <li v-for="credential in credentials" :key="credential.id" class="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div class="min-w-0">
            <p class="truncate font-medium">{{ credential.description }}</p>
            <p class="text-sm text-ink-muted">{{ t('Added', { ns: 'settings' }) }} {{ date(credential.created_at) }} · {{ t('Last Used', { ns: 'settings' }) }} {{ date(credential.last_used_at) }}</p>
            <div class="mt-2 flex gap-1.5">
              <AuChip v-if="credential.discoverable" size="sm" tone="accent">Passkey</AuChip>
              <AuChip v-if="credential.verified" size="sm" tone="success">{{ t('Verified') }}</AuChip>
            </div>
          </div>
          <div class="flex shrink-0">
            <AuButton variant="ghost" size="sm" @click="beginRename(credential)">{{ t('Edit', { ns: 'settings' }) }}</AuButton>
            <AuButton variant="ghost" size="sm" @click="removeKey(credential)">{{ t('Remove', { ns: 'settings' }) }}</AuButton>
          </div>
        </li>
      </ul>
    </section>
  </div>

  <AuDialog :open="totpOpen" :title="t('Register One-Time Password', { ns: 'settings' })" @update:open="closeTotp">
    <div v-if="totpStep === 'options' && options" class="flex flex-col gap-4">
      <AuField :label="t('Algorithm', { ns: 'settings' })"><AuSelect v-model="chosen.algorithm" :items="options.algorithms.map((a) => ({ value: a, label: a }))" /></AuField>
      <AuField :label="t('Length', { ns: 'settings' })"><AuSelect :model-value="String(chosen.length)" :items="options.lengths.map((l) => ({ value: String(l), label: String(l) }))" @update:model-value="chosen.length = Number($event)" /></AuField>
      <AuField :label="t('Seconds', { ns: 'settings' })"><AuSelect :model-value="String(chosen.period)" :items="options.periods.map((p) => ({ value: String(p), label: String(p) }))" @update:model-value="chosen.period = Number($event)" /></AuField>
      <AuButton variant="primary" block :loading="totpBusy" @click="showSecret">{{ t('Next', { ns: 'settings' }) }}</AuButton>
    </div>
    <div v-else-if="totpStep === 'secret' && secret" class="flex flex-col items-center gap-4 text-center">
      <p class="text-sm text-ink-muted">{{ t('Scan the QR Code or enter the secret in your authenticator app', { ns: 'settings' }) }}</p>
      <QrCode :value="secret.otpauth_url" :label="t('QR Code', { ns: 'settings' })" />
      <a :href="secret.otpauth_url" class="text-accent hover:underline">{{ t('Open in authenticator app', { ns: 'settings' }) }}</a>
      <code class="rounded-ctl bg-surface-sunken px-3 py-2 text-sm break-all">{{ secret.base32_secret }}</code>
      <AuButton variant="primary" block @click="totpStep = 'verify'">{{ t('Next', { ns: 'settings' }) }}</AuButton>
    </div>
    <div v-else class="flex flex-col items-center gap-4">
      <AuOtpInput v-model="totpCode" :length="chosen.length" :label="t('Enter One-Time Password')" autofocus :disabled="totpBusy" :invalid="totpFailed" @complete="verifyTotp" />
    </div>
  </AuDialog>

  <AuDialog v-model:open="addingKey" :title="t('Register WebAuthn Credential', { ns: 'settings' })">
    <form class="flex flex-col gap-4" @submit.prevent="addKey">
      <AuField :label="t('Description', { ns: 'settings' })" label-inside><AuInput v-model="keyName" autofocus maxlength="64" /></AuField>
      <AuButton type="submit" variant="primary" block :loading="keyBusy" :disabled="!keyName.trim()">{{ t('Register', { ns: 'settings' }) }}</AuButton>
    </form>
  </AuDialog>

  <AuDialog :open="!!renaming" :title="t('Edit WebAuthn Credential', { ns: 'settings' })" @update:open="renaming = undefined">
    <form class="flex flex-col gap-4" @submit.prevent="rename">
      <AuField :label="t('Description', { ns: 'settings' })" label-inside><AuInput v-model="renamed" autofocus maxlength="64" /></AuField>
      <AuButton type="submit" variant="primary" block :disabled="!renamed.trim()">{{ t('Save', { ns: 'settings' }) }}</AuButton>
    </form>
  </AuDialog>
</template>
