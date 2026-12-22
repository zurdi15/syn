import { beforeEach, describe, expect, it, vi } from 'vitest'

import { configuration, ok, serve, state, userInfo } from '@/test/server'

const replace = vi.fn()
const query = { rd: 'https://app.example.com/x', flow: 'openid_connect' }
vi.mock('vue-router', () => ({ useRouter: () => ({ replace, currentRoute: { value: { query } } }) }))
vi.mock('./leave', () => ({ leave: vi.fn() }))

const { leave } = await import('./leave')
const { usePortal } = await import('./portal')

const target = 'https://app.example.com/x'
beforeEach(() => {
  replace.mockReset()
  vi.mocked(leave).mockReset()
})

/** Where someone goes from a session, by route name; the page they came for reads as `out`. */
async function next(session: Parameters<typeof state>[0], { config = {}, info = {}, flow = {} } = {}) {
  serve({ 'GET /api/state': ok(state(session)), 'GET /api/configuration': ok(configuration(config)), 'GET /api/user/info': ok(userInfo(info)) })
  await usePortal().advance(flow)
  if (vi.mocked(leave).mock.calls.length) return `out ${vi.mocked(leave).mock.calls[0]![0]}`
  expect(replace).toHaveBeenCalledOnce()
  return replace.mock.calls[0]![0].name as string
}

describe('advance', () => {
  it('sends a session with nothing proven to the login, keeping what it was asked for', async () => {
    expect(await next({ authentication_level: 0 })).toBe('login')
    expect(replace.mock.calls[0]![0].query).toEqual(query)
  })

  it('asks for the preferred second factor after a password', async () => {
    const session = { authentication_level: 1, factor_knowledge: true } as const
    expect(await next(session, { info: { method: 'webauthn' } })).toBe('webauthn')
    replace.mockReset()
    expect(await next(session, { info: { method: 'totp' } })).toBe('totp')
  })

  it('falls back to a one-time password for a method the portal does not have', async () => {
    expect(await next({ authentication_level: 1, factor_knowledge: true }, { info: { method: 'mobile_push' } })).toBe('totp')
  })

  // A passkey proves possession, not knowledge: level 1 with factor_knowledge false. Sending
  // it to the second factor asked for the passkey again, forever.
  it('asks for the password after a passkey, whatever the preferred method', async () => {
    expect(await next({ authentication_level: 1, factor_knowledge: false }, { info: { method: 'webauthn' } })).toBe('password')
    expect(replace.mock.calls[0]![0].query).toEqual(query)
  })

  it('leaves for the page asked for once both factors are proven', async () => {
    expect(await next({ authentication_level: 2 }, { flow: { targetURL: target } })).toBe(`out ${target}`)
    expect(replace).not.toHaveBeenCalled()
  })

  it('is done at the first factor when no second one is configured', async () => {
    expect(await next({ authentication_level: 1, factor_knowledge: false }, { config: { available_methods: [] }, flow: { targetURL: target } })).toBe(`out ${target}`)
  })

  it('stays in the portal when there is nowhere to go, or it is not safe', async () => {
    expect(await next({ authentication_level: 2 })).toBe('authenticated')
    replace.mockReset()
    expect(await next({ authentication_level: 2 }, { flow: { targetURL: 'https://evil.example.org' } })).toBe('authenticated')
    expect(leave).not.toHaveBeenCalled()
  })
})
