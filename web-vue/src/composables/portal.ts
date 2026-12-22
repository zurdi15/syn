import { useRouter } from 'vue-router'

import { getConfiguration, getState, getUserInfo, isSafeRedirection, type Flow } from '@/api/auth'

import { leave } from './leave'

const secondFactorRoutes = { totp: 'totp', webauthn: 'webauthn' } as const

/**
 * Decides where the person goes next from what Authelia knows about the session:
 * sign in, a second factor, or out to the page they came for.
 */
export function usePortal() {
  const router = useRouter()

  async function leaveFor(target: string): Promise<boolean> {
    if (!(await isSafeRedirection(target))) return false
    leave(target)
    return true
  }

  async function advance(flow: Flow): Promise<void> {
    const state = await getState()
    if (state.authentication_level === 0) {
      await router.replace({ name: 'login', query: router.currentRoute.value.query })
      return
    }

    const [configuration, info] = await Promise.all([getConfiguration(), getUserInfo()])
    const done = state.authentication_level === 2 || configuration.available_methods.length === 0
    if (done) {
      if (flow.targetURL && (await leaveFor(flow.targetURL))) return
      await router.replace({ name: 'authenticated' })
      return
    }

    if (!state.factor_knowledge) {
      await router.replace({ name: 'password', query: router.currentRoute.value.query })
      return
    }

    const method = info.method in secondFactorRoutes ? secondFactorRoutes[info.method as keyof typeof secondFactorRoutes] : 'totp'
    await router.replace({ name: method, query: router.currentRoute.value.query })
  }

  return { advance, leaveFor }
}
