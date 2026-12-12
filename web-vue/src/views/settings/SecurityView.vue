<script setup lang="ts">
import { AuButton, AuDialog, AuField, AuPasswordInput, AuSegmented, toast } from 'audhumla'
import { onMounted, ref } from 'vue'

import { getConfiguration, getState, getUserInfo, type UserInfo } from '@/api/auth'
import { changePassword } from '@/api/settings'
import PasswordFields from '@/components/PasswordFields.vue'
import { ensureElevated } from '@/composables/elevation'
import { useLoginMethods, type LoginMethods } from '@/composables/loginMethods'
import { t } from '@/i18n'

const passkeysEnabled = document.body.dataset.passkeylogin === 'true'
const { methods, choose } = useLoginMethods(passkeysEnabled)
const info = ref<UserInfo>()
const username = ref('')
const changeAllowed = ref(true)
const open = ref(false)
const current = ref('')
const first = ref('')
const second = ref('')
const busy = ref(false)
const fields = ref<InstanceType<typeof PasswordFields>>()

onMounted(async () => {
  const [i, s, c] = await Promise.all([getUserInfo(), getState(), getConfiguration()])
  info.value = i
  username.value = s.username
  changeAllowed.value = !c.password_change_disabled
})

async function begin() {
  if (await ensureElevated()) {
    current.value = first.value = second.value = ''
    open.value = true
  }
}

async function submit() {
  if (!fields.value?.valid || !current.value) return
  busy.value = true
  try {
    await changePassword(username.value, current.value, first.value)
    toast.success(t('Password changed successfully', { ns: 'settings' }))
    open.value = false
  } catch {
    toast.danger(t('There was an issue changing the password', { ns: 'settings' }))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <h2 class="mb-4 text-xl font-semibold text-ink-strong">{{ t('Security', { ns: 'settings' }) }}</h2>
  <section class="rounded-card border border-line bg-surface p-4 sm:p-6">
    <dl v-if="info" class="divide-y divide-line">
      <div class="py-3 first:pt-0">
        <dt class="text-sm text-ink-muted">{{ t('Name', { ns: 'settings' }) }}</dt>
        <dd class="font-medium">{{ info.display_name }}</dd>
      </div>
      <div class="py-3">
        <dt class="text-sm text-ink-muted">{{ t('Email', { ns: 'settings' }) }}</dt>
        <dd v-for="email in info.emails" :key="email" class="font-medium break-all">{{ email }}</dd>
      </div>
      <div v-if="changeAllowed" class="flex items-center justify-between gap-4 py-3 last:pb-0">
        <div>
          <dt class="text-sm text-ink-muted">{{ t('Password', { ns: 'settings' }) }}</dt>
          <dd class="font-medium">••••••••</dd>
        </div>
        <AuButton variant="secondary" size="sm" @click="begin">{{ t('Change Password', { ns: 'settings' }) }}</AuButton>
      </div>
    </dl>
  </section>
  <section v-if="passkeysEnabled" class="mt-4 rounded-card border border-line bg-surface p-4 sm:p-6">
    <h3 class="text-base font-semibold text-ink-strong">{{ t('Sign-in options', { ns: 'settings' }) }}</h3>
    <p class="mb-4 mt-1 text-sm text-ink-muted">{{ t('Choose what the login screen shows on this device', { ns: 'settings' }) }}</p>
    <AuSegmented
      :model-value="methods"
      :items="[
        { value: 'all', label: t('All', { ns: 'settings', defaultValue: 'All' }) },
        { value: 'passkey', label: t('Passkey', { ns: 'settings', defaultValue: 'Passkey' }) },
        { value: 'password', label: t('Password', { ns: 'settings' }) },
      ]"
      :label="t('Sign-in options', { ns: 'settings' })"
      block
      @update:model-value="choose($event as LoginMethods)"
    />
  </section>
  <AuDialog v-model:open="open" :title="t('Change Password', { ns: 'settings' })">
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <AuField :label="t('Current Password', { ns: 'settings' })" label-inside>
        <AuPasswordInput v-model="current" autocomplete="current-password" autofocus />
      </AuField>
      <PasswordFields ref="fields" v-model:first="first" v-model:second="second" />
      <AuButton type="submit" variant="primary" block :loading="busy" :disabled="!current || !fields?.valid">{{ t('Change Password', { ns: 'settings' }) }}</AuButton>
    </form>
  </AuDialog>
</template>
