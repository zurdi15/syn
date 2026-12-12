<script setup lang="ts">
import { AuButton, AuProgressRing, toast } from 'audhumla'
import { onMounted, onUnmounted, ref } from 'vue'

import { completeTotp, getUserInfo } from '@/api/auth'
import OtpInput from '@/components/OtpInput.vue'
import PortalCard from '@/components/PortalCard.vue'
import { useFlow } from '@/composables/flow'
import { usePortal } from '@/composables/portal'
import { t } from '@/i18n'

const PERIOD = 30
const { flow } = useFlow()
const { advance } = usePortal()

const name = ref('')
const code = ref('')
const busy = ref(false)
const failed = ref(false)
const elapsed = ref(Date.now() / 1000 % PERIOD)
const timer = setInterval(() => (elapsed.value = (Date.now() / 1000) % PERIOD), 250)
onUnmounted(() => clearInterval(timer))

onMounted(async () => {
  name.value = (await getUserInfo()).display_name
})

async function submit(passcode: string) {
  busy.value = true
  failed.value = false
  try {
    const reply = await completeTotp(passcode, flow())
    if (reply.limited) {
      toast.warning(t('You have made too many requests'), { id: 'auth' })
      return
    }
    await advance(flow())
  } catch {
    failed.value = true
    code.value = ''
    toast.danger(t('The One-Time Password might be wrong'), { id: 'auth' })
  } finally {
    busy.value = false
  }
}

</script>

<template>
  <PortalCard :description="`${t('Hi')} ${name}`">
    <div class="flex flex-col items-center gap-4">
      <h2 class="text-base font-semibold text-ink-strong">{{ t('One-Time Password') }}</h2>
      <AuProgressRing :value="elapsed" :max="PERIOD" :label="t('One-Time Password')" class="size-16 text-accent" />
      <OtpInput v-model="code" :label="t('Enter One-Time Password')" :disabled="busy" :invalid="failed" @complete="submit" />
      <p class="text-sm text-ink-muted">{{ t('Enter One-Time Password') }}</p>
    </div>
  </PortalCard>
</template>
