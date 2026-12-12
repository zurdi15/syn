<script setup lang="ts">
import { AuButton, AuCheckbox, AuField, AuInput, AuPasswordInput, toast } from 'audhumla'
import { onMounted, ref } from 'vue'

import { firstFactor, signInWithPasskey } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { useFlow } from '@/composables/flow'
import { useLoginMethods } from '@/composables/loginMethods'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const passkeysEnabled = document.body.dataset.passkeylogin === 'true'
const rememberEnabled = document.body.dataset.rememberme !== 'false'
const resetEnabled = document.body.dataset.resetpassword !== 'false'
const { flow } = useFlow()
const { advance, leaveFor } = usePortal()
const { methods, choose } = useLoginMethods(passkeysEnabled)

const username = ref('')
const password = ref('')
const remember = ref(false)
const loading = ref(false)
const failed = ref(false)

onMounted(() => advance(flow()).catch(() => undefined))

async function submit() {
  if (loading.value || !username.value || !password.value) {
    failed.value = true
    return
  }
  loading.value = true
  failed.value = false
  try {
    await firstFactor(username.value, password.value, remember.value, flow())
    await advance(flow())
  } catch {
    failed.value = true
    password.value = ''
    toast.danger(t('Incorrect username or password'))
  } finally {
    loading.value = false
  }
}

async function passkey() {
  loading.value = true
  try {
    const result = await signInWithPasskey(remember.value, flow())
    if ('failure' in result) {
      if (result.failure !== 'cancelled') toast.danger(t('There was an issue completing sign in process'))
      return
    }
    if (result.redirect && (await leaveFor(result.redirect))) return
    await advance(flow())
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <PortalCard :description="t('Speak, friend, and enter')">
    <form class="flex flex-col gap-4 text-left" @submit.prevent="submit">
      <template v-if="methods !== 'passkey'">
        <AuField :label="t('Username')" label-inside>
          <AuInput v-model="username" autocomplete="username" autofocus :invalid="failed && !username" />
        </AuField>
        <AuField :label="t('Password')" label-inside>
          <AuPasswordInput v-model="password" autocomplete="current-password" :invalid="failed && !password" />
        </AuField>
      </template>
      <div class="flex items-center justify-between text-sm">
        <label v-if="rememberEnabled" class="flex items-center gap-2 text-ink-muted">
          <AuCheckbox v-model="remember" />
          {{ t('Remember me') }}
        </label>
        <RouterLink v-if="resetEnabled && methods !== 'passkey'" :to="{ name: 'reset', query: $route.query }" class="text-accent hover:underline">{{ t('Reset password?') }}</RouterLink>
      </div>
      <AuButton v-if="methods !== 'passkey'" type="submit" variant="primary" size="lg" block :loading="loading">{{ t('Sign in') }}</AuButton>
      <AuButton v-if="passkeysEnabled && methods !== 'password'" type="button" :variant="methods === 'passkey' ? 'primary' : 'secondary'" size="lg" block :disabled="loading" @click="passkey">
        {{ t('Sign in with a passkey') }}
      </AuButton>
      <div v-if="passkeysEnabled" class="flex flex-wrap justify-center gap-x-4 text-xs text-ink-muted">
        <template v-if="methods === 'all'">
          <button type="button" class="hover:text-ink hover:underline" @click="choose('passkey')">{{ t('Only show the passkey') }}</button>
          <button type="button" class="hover:text-ink hover:underline" @click="choose('password')">{{ t('Only show the password') }}</button>
        </template>
        <button v-else type="button" class="hover:text-ink hover:underline" @click="choose('all')">{{ t('Show all sign-in options') }}</button>
      </div>
    </form>
  </PortalCard>
</template>
