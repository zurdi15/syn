<script setup lang="ts">
import { AuButton, AuField, AuPasswordInput, toast } from 'audhumla'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getUserInfo, passwordSecondFactor, signOut } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { useFlow } from '@/composables/flow'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const { flow } = useFlow()
const { advance, leaveFor } = usePortal()
const router = useRouter()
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
    toast.danger(t('Incorrect password'))
  } finally {
    busy.value = false
  }
}

async function logout() {
  await signOut()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <PortalCard :description="`${t('Hi')} ${name}`">
    <div class="flex items-center justify-center">
      <AuButton variant="ghost" size="sm" @click="logout">{{ t('Logout') }}</AuButton>
    </div>
    <form class="mt-4 flex flex-col gap-4 border-t border-line pt-6 text-left" @submit.prevent="submit">
      <p class="text-center text-sm text-ink-muted">{{ t('Enter your password to confirm your identity') }}</p>
      <AuField :label="t('Password')" label-inside>
        <AuPasswordInput v-model="password" autocomplete="current-password" autofocus :invalid="failed" />
      </AuField>
      <AuButton type="submit" variant="primary" size="lg" block :loading="busy" :disabled="!password">{{ t('Sign in') }}</AuButton>
    </form>
  </PortalCard>
</template>
