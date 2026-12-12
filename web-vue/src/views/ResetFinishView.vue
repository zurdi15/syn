<script setup lang="ts">
import { AuButton, toast } from 'audhumla'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { finishPasswordReset, resetPassword } from '@/api/auth'
import PasswordFields from '@/components/PasswordFields.vue'
import PortalCard from '@/components/PortalCard.vue'
import { t } from '@/i18n'

const route = useRoute()
const router = useRouter()
const first = ref('')
const second = ref('')
const ready = ref(false)
const busy = ref(false)
const fields = ref<InstanceType<typeof PasswordFields>>()

onMounted(async () => {
  const token = route.query.token
  if (typeof token !== 'string') return void toast.danger(t('No verification token provided'))
  try {
    const reply = await finishPasswordReset(token)
    if (reply.limited) toast.warning(t('You have made too many requests'))
    else ready.value = true
  } catch {
    toast.danger(t('There was an issue completing the process the verification token might have expired'))
  }
})

async function submit() {
  if (!fields.value?.valid) return
  busy.value = true
  try {
    await resetPassword(first.value)
    toast.success(t('Password has been reset'))
    setTimeout(() => router.replace({ name: 'login' }), 1500)
  } catch {
    toast.danger(t('There was an issue resetting the password'))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PortalCard :description="t('Enter new password')">
    <form class="flex flex-col gap-4 text-left" @submit.prevent="submit">
      <PasswordFields ref="fields" v-model:first="first" v-model:second="second" />
      <AuButton type="submit" variant="primary" size="lg" block :loading="busy" :disabled="!ready || !fields?.valid">{{ t('Reset') }}</AuButton>
    </form>
  </PortalCard>
</template>
