import { call, get, post } from './client'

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
