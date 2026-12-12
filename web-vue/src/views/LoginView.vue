<script setup lang="ts">
import { AuButton, AuCheckbox, AuField, AuPasswordInput, AuInput, toast } from 'audhumla'
import { onMounted, ref } from 'vue'

import { firstFactor } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { useFlow } from '@/composables/flow'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const { flow } = useFlow()
const { advance } = usePortal()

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
</script>

<template>
  <PortalCard :description="t('Speak, friend, and enter')">
    <form class="flex flex-col gap-4 text-left" @submit.prevent="submit">
      <AuField :label="t('Username')" label-inside>
        <AuInput v-model="username" autocomplete="username" autofocus :invalid="failed && !username" />
      </AuField>
      <AuField :label="t('Password')" label-inside>
        <AuPasswordInput v-model="password" autocomplete="current-password" :invalid="failed && !password" />
      </AuField>
      <div class="flex items-center justify-between text-sm">
        <label class="flex items-center gap-2 text-ink-muted">
          <AuCheckbox v-model="remember" />
          {{ t('Remember me') }}
        </label>
        <RouterLink :to="{ name: 'login' }" class="text-accent hover:underline">{{ t('Reset password?') }}</RouterLink>
      </div>
      <AuButton type="submit" variant="primary" size="lg" block :loading="loading">{{ t('Sign in') }}</AuButton>
    </form>
  </PortalCard>
</template>
