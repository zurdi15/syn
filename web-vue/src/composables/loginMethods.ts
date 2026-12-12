import { ref } from 'vue'

export type LoginMethods = 'all' | 'passkey' | 'password'

const KEY = 'login.methods'

/** Which sign-in options this device shows; a stored choice only applies while passkeys are on. */
export function useLoginMethods(passkeysEnabled: boolean) {
  const stored = localStorage.getItem(KEY)
  const methods = ref<LoginMethods>(passkeysEnabled && (stored === 'passkey' || stored === 'password') ? stored : 'all')

  function choose(next: LoginMethods) {
    methods.value = next
    localStorage.setItem(KEY, next)
  }

  return { methods, choose }
}
