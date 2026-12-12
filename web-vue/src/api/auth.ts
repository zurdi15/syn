import { call, get, post, raw } from './client'

export type Method = 'totp' | 'webauthn' | 'mobile_push'

export interface State {
  username: string
  authentication_level: 0 | 1 | 2
  factor_knowledge: boolean
  default_redirection_url?: string
}

export interface Configuration {
  available_methods: Method[]
  password_change_disabled: boolean
  password_reset_disabled: boolean
}

export interface UserInfo {
  display_name: string
  emails: string[]
  method: Method
  has_webauthn: boolean
  has_totp: boolean
  has_duo: boolean
}

export interface Flow {
  targetURL?: string
  requestMethod?: string
  flowID?: string
  flow?: string
  subflow?: string
  userCode?: string
}

export interface SignedIn {
  redirect?: string
}

export const getState = () => get<State>('/api/state')
export const getConfiguration = () => get<Configuration>('/api/configuration')
export const getUserInfo = () => get<UserInfo>('/api/user/info')

export const firstFactor = (username: string, password: string, keepMeLoggedIn: boolean, flow: Flow) =>
  post<SignedIn>('/api/firstfactor', { username, password, keepMeLoggedIn, ...flow })

export const completeTotp = (passcode: string, flow: Flow) =>
  call<SignedIn>('POST', '/api/secondfactor/totp', { token: passcode, ...flow })

export const signOut = (targetURL?: string) => post<{ safeTargetURL: boolean }>('/api/logout', targetURL ? { targetURL } : {})

export const isSafeRedirection = async (uri: string) => (await post<{ ok: boolean }>('/api/checks/safe-redirection', { uri }))?.ok === true

import { assert, assertionOptions } from './settings'

export const passwordSecondFactor = (password: string, flow: Flow) =>
  post<SignedIn>('/api/secondfactor/password', { password, ...flow })

export const reauthenticate = (password: string, flow: Flow) =>
  post<SignedIn>('/api/firstfactor/reauthenticate', { password, ...flow })

export type SignInFailure = 'unavailable' | 'cancelled' | 'rejected'

async function signInWithAssertion(optionsPath: string, postPath: string, extra: object, flow: Flow): Promise<{ redirect?: string } | { failure: SignInFailure }> {
  const start = await assertionOptions(optionsPath)
  if (!start.options) return { failure: 'unavailable' }
  const result = await assert(start.options)
  if (!result.response) return { failure: result.failure === 'NotAllowedError' || result.failure === 'AbortError' ? 'cancelled' : 'unavailable' }
  const reply = await call<SignedIn>('POST', postPath, { response: result.response, ...extra, ...flow }).catch(() => undefined)
  if (!reply || reply.limited) return { failure: 'rejected' }
  return { redirect: reply.data?.redirect }
}

export const signInWithPasskey = (keepMeLoggedIn: boolean, flow: Flow) =>
  signInWithAssertion('/api/firstfactor/passkey', '/api/firstfactor/passkey', { keepMeLoggedIn }, flow)

export const signInWithSecurityKey = (flow: Flow) => signInWithAssertion('/api/secondfactor/webauthn', '/api/secondfactor/webauthn', {}, flow)

export const startPasswordReset = (username: string) => call('POST', '/api/reset-password/identity/start', { username })
export const finishPasswordReset = (token: string) => call('POST', '/api/reset-password/identity/finish', { token })
export const resetPassword = (password: string) => post('/api/reset-password', { password })
export const revokeResetToken = async (token: string) => (await raw('DELETE', '/api/reset-password', { token })).ok
export const revokeOneTimeCode = async (id: string) => (await raw('DELETE', `/api/user/session/elevation/${id}`)).ok
export const passwordPolicy = () => get<PasswordPolicy>('/api/configuration/password-policy')

export interface PasswordPolicy {
  mode: 'disabled' | 'standard' | 'zxcvbn'
  min_length: number
  max_length: number
  min_score?: number
  require_uppercase: boolean
  require_lowercase: boolean
  require_number: boolean
  require_special: boolean
}

export interface Consent {
  client_id: string
  client_description: string
  scopes: string[]
  audience: string[]
  resource: string[] | null
  pre_configuration: boolean
  claims: string[] | null
  essential_claims: string[] | null
  require_login: boolean
}
