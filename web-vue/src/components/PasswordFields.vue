<script setup lang="ts">
import { AuField, AuPasswordInput } from 'audhumla'
import { computed, onMounted, ref } from 'vue'

import { passwordPolicy, type PasswordPolicy } from '@/api/auth'
import { problem } from '@/composables/passwordProblem'
import { t } from '@/i18n'

const first = defineModel<string>('first', { default: '' })
const second = defineModel<string>('second', { default: '' })
const policy = ref<PasswordPolicy>()
onMounted(async () => (policy.value = await passwordPolicy().catch(() => undefined)))

const message = computed(() => problem(first.value, second.value, policy.value).trim())
defineExpose({ valid: computed(() => problem(first.value, second.value, policy.value) === '') })
</script>

<template>
  <AuField :label="t('New Password')" label-inside>
    <AuPasswordInput v-model="first" autocomplete="new-password" />
  </AuField>
  <AuField :label="t('Repeat New Password')" label-inside :error="second && message ? message : undefined">
    <AuPasswordInput v-model="second" autocomplete="new-password" />
  </AuField>
</template>
