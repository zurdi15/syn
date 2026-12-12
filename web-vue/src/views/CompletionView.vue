<script setup lang="ts">
import { useRoute } from 'vue-router'

import PortalCard from '@/components/PortalCard.vue'
import { t } from '@/i18n'

const route = useRoute()
const failed = typeof route.query.error === 'string'
const accepted = route.query.decision === 'accepted'
const title = failed
  ? 'An error occurred processing the request'
  : accepted
    ? 'Consent has been accepted and processed'
    : 'Consent has been rejected and processed'
</script>

<template>
  <PortalCard :description="t(title, { ns: 'consent' })">
    <p v-if="failed" class="text-center text-sm text-ink-muted">{{ route.query.error_description }}</p>
  </PortalCard>
</template>
