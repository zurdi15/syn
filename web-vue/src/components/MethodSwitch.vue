<script setup lang="ts">
import { AuButton } from 'audhumla'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getConfiguration, getUserInfo, signOut, type Method } from '@/api/auth'
import { setPreferredMethod } from '@/api/settings'
import { t } from '@/i18n'

const props = defineProps<{ current: Method }>()
const router = useRouter()
const others = ref<Method[]>([])
const labels: Record<Method, string> = { totp: 'One-Time Password', webauthn: 'Security Key', mobile_push: 'Push Notification' }
const routes: Partial<Record<Method, string>> = { totp: 'totp', webauthn: 'webauthn' }

onMounted(async () => {
  const [configuration, info] = await Promise.all([getConfiguration(), getUserInfo()])
  const owned: Record<Method, boolean> = { totp: info.has_totp, webauthn: info.has_webauthn, mobile_push: false }
  others.value = configuration.available_methods.filter((m) => m !== props.current && owned[m] && routes[m])
})

async function pick(method: Method) {
  await setPreferredMethod(method).catch(() => undefined)
  await router.replace({ name: routes[method]!, query: router.currentRoute.value.query })
}

async function logout() {
  await signOut()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <div class="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-line pt-4">
    <AuButton v-for="method in others" :key="method" variant="ghost" size="sm" @click="pick(method)">{{ t(labels[method]) }}</AuButton>
    <AuButton variant="ghost" size="sm" @click="logout">{{ t('Logout') }}</AuButton>
  </div>
</template>
