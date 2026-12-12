<script setup lang="ts">
import { toast } from 'audhumla'
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { revokeOneTimeCode, revokeResetToken } from '@/api/auth'
import PortalCard from '@/components/PortalCard.vue'
import { t } from '@/i18n'

const route = useRoute()
const router = useRouter()
const kind = route.meta.kind as 'one-time-code' | 'reset-password'

onMounted(async () => {
  const value = route.query[kind === 'one-time-code' ? 'id' : 'token']
  if (typeof value !== 'string') {
    toast.danger(kind === 'one-time-code' ? t('The One-Time Code identifier was not provided') : t('No verification token provided'))
  } else {
    const ok = await (kind === 'one-time-code' ? revokeOneTimeCode(value) : revokeResetToken(value)).catch(() => false)
    const done = kind === 'one-time-code' ? 'Successfully revoked the One-Time Code' : 'Successfully revoked the Token'
    const failed = kind === 'one-time-code' ? 'Failed to revoke the One-Time Code' : 'Failed to revoke the Token'
    if (ok) toast.success(t(done))
    else toast.danger(t(failed))
  }
  setTimeout(() => router.replace({ name: 'login' }), 1500)
})
</script>

<template>
  <PortalCard :description="t('Loading')" />
</template>
