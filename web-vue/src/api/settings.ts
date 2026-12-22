import { startAuthentication, startRegistration, type AuthenticationResponseJSON, type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON, type RegistrationResponseJSON } from '@simplewebauthn/browser'

import { call, get, post, raw } from './client'

export interface Elevation {
  require_second_factor: boolean
  skip_second_factor: boolean
  can_skip_second_factor: boolean
  factor_knowledge: boolean
  elevated: boolean
  expires: number
}

export interface TotpConfig {
  created_at: string
  last_used_at?: string
  issuer: string
  algorithm: 'SHA1' | 'SHA256' | 'SHA512'
  digits: 6 | 8
  period: number
}

export interface TotpOptions {
  algorithm: TotpConfig['algorithm']
  algorithms: TotpConfig['algorithm'][]
  length: 6 | 8
  lengths: (6 | 8)[]
  period: number
  periods: number[]
}

export interface WebAuthnCredential {
  id: string
  description: string
  created_at: string
  last_used_at?: string
  rpid: string
  kid: number[]
  aaguid?: string
  attestation_type: string
  attestation_format: string
  attachment: string
  transports: null | string[]
  sign_count: number
  clone_warning: boolean
  legacy: boolean
  discoverable: boolean
  present: boolean
  verified: boolean
  backup_eligible: boolean
  backup_state: boolean
  public_key: number[]
}

export const getElevation = () => get<Elevation>('/api/user/session/elevation')
export const generateElevation = () => post<{ delete_id: string }>('/api/user/session/elevation')
export const verifyElevation = async (otc: string) => {
  const reply = await raw('PUT', '/api/user/session/elevation', { otc })
  return reply.status === 200 && reply.body?.status === 'OK'
}

export const changePassword = (username: string, oldPassword: string, newPassword: string) =>
  post('/api/change-password', { username, old_password: oldPassword, new_password: newPassword })

export const getTotpOptional = async (): Promise<TotpConfig | null> => {
  const reply = await raw<TotpConfig>('GET', '/api/secondfactor/totp')
  if (reply.status === 404 || reply.body?.status !== 'OK') return null
  return reply.body.data ?? null
}
export const getTotpOptions = () => get<TotpOptions>('/api/secondfactor/totp/register')
export const startTotpRegistration = async (algorithm: string, length: number, period: number) =>
  (await call<{ base32_secret: string; otpauth_url: string }>('PUT', '/api/secondfactor/totp/register', { algorithm, length, period })).data
export const finishTotpRegistration = (passcode: string) => post('/api/secondfactor/totp/register', { token: passcode })
export const cancelTotpRegistration = () => call('DELETE', '/api/secondfactor/totp/register')
export const deleteTotp = () => raw('DELETE', '/api/secondfactor/totp')

export const getCredentials = async (): Promise<WebAuthnCredential[]> =>
  (await get<WebAuthnCredential[] | null>('/api/secondfactor/webauthn/credentials')) ?? []
export const deleteCredential = (id: string) => raw('DELETE', `/api/secondfactor/webauthn/credential/${id}`)
export const renameCredential = (id: string, description: string) =>
  raw('PUT', `/api/secondfactor/webauthn/credential/${id}`, { description })

export async function registerCredential(description: string): Promise<{ ok: boolean; message: string }> {
  const start = await raw<{ publicKey: PublicKeyCredentialCreationOptionsJSON }>('PUT', '/api/secondfactor/webauthn/credential/register', { description })
  if (start.body?.status !== 'OK' || !start.body.data) return { ok: false, message: (start.body as { message?: string })?.message ?? '' }
  let response: RegistrationResponseJSON
  try {
    response = await startRegistration({ optionsJSON: start.body.data.publicKey })
  } catch (error) {
    return { ok: false, message: (error as DOMException).name }
  }
  const finish = await raw('POST', '/api/secondfactor/webauthn/credential/register', response)
  return { ok: finish.ok && finish.body?.status === 'OK', message: (finish.body as { message?: string } | undefined)?.message ?? '' }
}

export interface Assertion {
  options?: PublicKeyCredentialRequestOptionsJSON
  status: number
}

export async function assertionOptions(path: string): Promise<Assertion> {
  const reply = await raw<{ publicKey: PublicKeyCredentialRequestOptionsJSON }>('GET', path)
  return { status: reply.status, options: reply.body?.status === 'OK' ? reply.body.data?.publicKey : undefined }
}

export async function assert(options: PublicKeyCredentialRequestOptionsJSON): Promise<{ response?: AuthenticationResponseJSON; failure?: string }> {
  try {
    return { response: await startAuthentication({ optionsJSON: options }) }
  } catch (error) {
    return { failure: (error as DOMException).name }
  }
}

export const setPreferredMethod = (method: string) => post('/api/user/info/2fa_method', { method })
