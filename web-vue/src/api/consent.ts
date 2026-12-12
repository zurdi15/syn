import { get, post } from './client'
import type { Consent } from './auth'

export const getConsent = (flowID?: string, userCode?: string) => {
  const params = new URLSearchParams()
  if (flowID) params.set('flow_id', flowID)
  if (userCode) params.set('user_code', userCode)
  return get<Consent>(`/api/oidc/consent?${params}`)
}

export interface Decision {
  clientID: string
  accept: boolean
  claims?: string[]
  preConfigure?: boolean
  flowID?: string
  subflow?: string
  userCode?: string
}

export const decide = (d: Decision) =>
  post<{ redirect_uri?: string; flow_id?: string }>('/api/oidc/consent', {
    client_id: d.clientID,
    consent: d.accept,
    claims: d.claims,
    pre_configure: d.preConfigure ?? false,
    flow_id: d.flowID,
    subflow: d.subflow,
    user_code: d.userCode,
  })

export const submitUserCode = async (flowID: string, userCode: string) => {
  const body = new URLSearchParams({ flow_id: flowID, user_code: userCode })
  const response = await fetch(`${document.body.dataset.basepath ?? ''}/api/oidc/device-authorization`, { method: 'PUT', body, credentials: 'same-origin' })
  return response.ok
}
