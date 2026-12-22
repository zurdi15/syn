import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Consent } from '@/api/auth'
import { at, button, clearToasts, fill, open, press, settle, submit, text } from '@/test/portal'
import { ko, limited, ok, serve, state, userInfo } from '@/test/server'

vi.mock('@/composables/leave', () => ({ leave: vi.fn() }))
vi.mock('@simplewebauthn/browser', () => ({ startAuthentication: vi.fn(async () => ({ id: 'assertion' })), startRegistration: vi.fn() }))
const { leave } = await import('@/composables/leave')
const { startAuthentication } = await import('@simplewebauthn/browser')

const RD = 'https://app.example.com/x'
const level1 = ok(state({ authentication_level: 1, factor_knowledge: true }))
const level2 = ok(state({ authentication_level: 2, factor_knowledge: true }))
const USER = 'input[autocomplete="username"]'
const PASSWORD = 'input[autocomplete="current-password"]'

let wrapper: VueWrapper | undefined
beforeEach(() => {
  vi.mocked(leave).mockClear()
  vi.mocked(startAuthentication).mockClear()
})
afterEach(() => {
  wrapper?.unmount()
  clearToasts()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('signing in', () => {
  it('passes what the app asked for along with the password, and goes on to the second factor', async () => {
    const server = serve({ 'POST /api/firstfactor': () => (server.on('GET /api/state', level1), ok()) })
    wrapper = await open(`/?rd=${RD}&rm=GET`)
    await fill(USER, 'ana')
    await fill(PASSWORD, 'secret')
    await submit()
    expect(server.sent('POST /api/firstfactor')).toEqual([{ username: 'ana', password: 'secret', keepMeLoggedIn: false, targetURL: RD, requestMethod: 'GET' }])
    expect(at()).toBe('totp')
    expect(new URL(location.href).searchParams.get('rd')).toBe(RD)
  })

  it('says so when the password is wrong, forgets it and stays', async () => {
    serve({ 'POST /api/firstfactor': ko() })
    wrapper = await open('/')
    await fill(USER, 'ana')
    await fill(PASSWORD, 'nope')
    await submit()
    expect(at()).toBe('login')
    expect(text()).toContain('Incorrect username or password')
    expect(document.querySelector<HTMLInputElement>(PASSWORD)!.value).toBe('')
  })

  it('does not call the server with an empty form', async () => {
    const server = serve({})
    wrapper = await open('/')
    await submit()
    expect(server.sent('POST /api/firstfactor')).toEqual([])
  })

  it('skips the form for someone already signed in', async () => {
    serve({ 'GET /api/state': level2 })
    wrapper = await open(`/?rd=${RD}`)
    expect(leave).toHaveBeenCalledWith(RD)
  })
})

describe('the second factor', () => {
  it('leaves for the app once the one-time password is right', async () => {
    const server = serve({ 'GET /api/state': level1, 'POST /api/secondfactor/totp': () => (server.on('GET /api/state', level2), ok()) })
    wrapper = await open(`/2fa/one-time-password?rd=${RD}`)
    await fill('input[inputmode="numeric"]', '123456')
    expect(server.sent('POST /api/secondfactor/totp')).toEqual([{ token: '123456', targetURL: RD }])
    expect(leave).toHaveBeenCalledWith(RD)
  })

  it('empties the boxes after a wrong code, and says to wait after too many', async () => {
    const server = serve({ 'GET /api/state': level1, 'POST /api/secondfactor/totp': ko() })
    wrapper = await open('/2fa/one-time-password')
    await fill('input[inputmode="numeric"]', '000000')
    expect(text()).toContain('The One-Time Password might be wrong')
    expect(document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!.value).toBe('')
    server.on('POST /api/secondfactor/totp', limited())
    await fill('input[inputmode="numeric"]', '111111')
    expect(text()).toContain('You have made too many requests')
    expect(at()).toBe('totp')
  })

  it('asks for the security key at once, and lets a cancelled one be retried in silence', async () => {
    const server = serve({
      'GET /api/state': level1,
      'GET /api/secondfactor/webauthn': ok({ publicKey: {} }),
      'POST /api/secondfactor/webauthn': () => (server.on('GET /api/state', level2), ok({ redirect: RD })),
    })
    vi.mocked(startAuthentication).mockRejectedValueOnce(new DOMException('', 'NotAllowedError'))
    wrapper = await open('/2fa/webauthn')
    expect(startAuthentication).toHaveBeenCalledOnce()
    expect(text()).not.toContain('There was an issue')
    await press('Retry')
    expect(leave).toHaveBeenCalledWith(RD)
  })

  it('completes a passkey session with the password', async () => {
    const passkey = ok(state({ authentication_level: 1, factor_knowledge: false }))
    const server = serve({ 'GET /api/state': passkey, 'POST /api/secondfactor/password': () => (server.on('GET /api/state', level2), ok()) })
    wrapper = await open('/')
    expect(at()).toBe('password')
    await fill(PASSWORD, 'secret')
    await submit()
    expect(at()).toBe('authenticated')
  })
})

describe('consent', () => {
  const consent = (over: Partial<Consent> = {}): Consent => ({
    client_id: 'norna',
    client_description: 'Norna',
    scopes: ['openid', 'email'],
    audience: [],
    resource: null,
    pre_configuration: true,
    claims: ['email', 'phone_number'],
    essential_claims: ['email'],
    require_login: false,
    ...over,
  })
  const path = '/consent/openid/decision?flow_id=f1&subflow=s'

  it('sends the decision for the flow it was asked about, and follows it', async () => {
    const server = serve({ 'GET /api/state': level2, 'GET /api/oidc/consent': ok(consent()), 'POST /api/oidc/consent': ok({ redirect_uri: 'https://app.example.com/cb' }) })
    wrapper = await open(path)
    expect(text()).toContain('Norna')
    await press('Accept')
    expect(server.sent('POST /api/oidc/consent')).toEqual([{ client_id: 'norna', consent: true, claims: ['email', 'phone_number'], pre_configure: false, flow_id: 'f1', subflow: 's' }])
    expect(leave).toHaveBeenCalledWith('https://app.example.com/cb')
  })

  it('denies without asking for anything else', async () => {
    const server = serve({ 'GET /api/state': level2, 'GET /api/oidc/consent': ok(consent({ require_login: true })), 'POST /api/oidc/consent': ok({}) })
    wrapper = await open(path)
    await press('Deny')
    expect(server.sent('POST /api/oidc/consent')[0]).toMatchObject({ consent: false })
    expect(server.sent('POST /api/firstfactor/reauthenticate')).toEqual([])
    expect(at()).toBe('completion')
  })

  it('accepts nothing when the password it needs again is wrong', async () => {
    const server = serve({ 'GET /api/state': level2, 'GET /api/oidc/consent': ok(consent({ require_login: true })), 'POST /api/firstfactor/reauthenticate': ko() })
    wrapper = await open(path)
    expect(button('Accept').disabled).toBe(true)
    await fill(PASSWORD, 'nope')
    await press('Accept')
    expect(text()).toContain('Failed to confirm your identity')
    expect(server.sent('POST /api/oidc/consent')).toEqual([])
    expect(at()).toBe('consent')
  })

  it('asks a signed-out person to sign in first, keeping the flow', async () => {
    serve({})
    wrapper = await open(path)
    expect(at()).toBe('login')
    expect(new URL(location.href).searchParams.get('flow_id')).toBe('f1')
  })
})

describe('resetting the password', () => {
  const policy = ok({ mode: 'standard', min_length: 8, max_length: 0, require_uppercase: false, require_lowercase: false, require_number: true, require_special: false })
  const fields = () => [...document.querySelectorAll<HTMLInputElement>('input[autocomplete="new-password"]')]
  async function choose(first: string, second: string) {
    fields().forEach((input, i) => {
      input.value = i ? second : first
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await settle()
  }

  it('says an email was sent, and says to wait when limited', async () => {
    const server = serve({ 'POST /api/reset-password/identity/start': limited() })
    wrapper = await open('/reset-password/step1')
    await fill(USER, 'ana')
    await submit()
    expect(text()).toContain('You have made too many requests')
    server.on('POST /api/reset-password/identity/start', ok())
    await submit()
    expect(text()).toContain('An email has been sent')
  })

  it('takes a password only once it meets the policy and both match', async () => {
    const server = serve({ 'GET /api/configuration/password-policy': policy, 'POST /api/reset-password/identity/finish': ok(), 'POST /api/reset-password': ok() })
    wrapper = await open('/reset-password/step2?token=tok')
    expect(server.sent('POST /api/reset-password/identity/finish')).toEqual([{ token: 'tok' }])
    for (const [first, second] of [['short1', 'short1'], ['longenough', 'longenough'], ['longenough1', 'longenough2']] as const) {
      await choose(first, second)
      expect(button('Reset').disabled, first).toBe(true)
    }
    await choose('longenough1', 'longenough1')
    await submit()
    expect(server.sent('POST /api/reset-password')).toEqual([{ password: 'longenough1' }])
  })

  it('does not let an expired link set anything', async () => {
    const server = serve({ 'GET /api/configuration/password-policy': policy, 'POST /api/reset-password/identity/finish': ko() })
    wrapper = await open('/reset-password/step2?token=old')
    await choose('longenough1', 'longenough1')
    expect(button('Reset').disabled).toBe(true)
    expect(server.sent('POST /api/reset-password')).toEqual([])
  })
})

describe('the account', () => {
  it('names the person who is in', async () => {
    serve({ 'GET /api/state': level2, 'GET /api/user/info': ok(userInfo({ display_name: 'Ana Prueba' })) })
    wrapper = await open('/authenticated')
    expect(text()).toContain('Ana Prueba')
  })
})
