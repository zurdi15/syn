import { useRoute } from 'vue-router'

import type { Flow } from '@/api/auth'

/** The query parameters Authelia hands the portal to say what to do after signing in. */
export function useFlow() {
  const route = useRoute()
  const one = (name: string) => {
    const value = route.query[name]
    return typeof value === 'string' && value !== '' ? value : undefined
  }

  const flow = (): Flow => ({
    targetURL: one('rd'),
    requestMethod: one('rm'),
    flowID: one('flow_id'),
    flow: one('flow'),
    subflow: one('subflow'),
    userCode: one('user_code'),
  })

  return { flow, redirectionURL: () => one('rd') }
}
