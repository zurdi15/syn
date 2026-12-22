import { mount, type VueWrapper } from '@vue/test-utils'
import { AuToaster } from 'audhumla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import { ensureElevated, pendingElevation } from '@/composables/elevation'
import { clearToasts, fill, press, settle, submit, text } from '@/test/portal'
import { elevation, ko, ok, serve } from '@/test/server'

import ElevationHost from './ElevationHost.vue'

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  clearToasts()
  pendingElevation.value = null
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

/** Asks for an elevated session and keeps how it ends: undefined while it is still being proven. */
async function ask() {
  wrapper = mount(defineComponent({ setup: () => () => [h(ElevationHost), h(AuToaster)] }), { attachTo: document.body })
  const outcome: { elevated?: boolean } = {}
  void ensureElevated().then((elevated) => (outcome.elevated = elevated))
  await settle()
  return outcome
}
const CODE = 'input[autocomplete="one-time-code"]'

describe('an elevated session', () => {
  it('asks for nothing when the session already is', async () => {
    serve({ 'GET /api/user/session/elevation': ok(elevation({ elevated: true })) })
    const outcome = await ask()
    expect(outcome.elevated).toBe(true)
    expect(text()).not.toContain('Identity Verification')
  })

  it('emails a code and elevates only with the right one', async () => {
    const server = serve({
      'GET /api/user/session/elevation': ok(elevation()),
      'POST /api/user/session/elevation': ok({ delete_id: 'd' }),
      'PUT /api/user/session/elevation': (body) => (body?.otc === 'GOOD' ? ok() : ko(403)),
    })
    const outcome = await ask()
    expect(server.sent('POST /api/user/session/elevation')).toHaveLength(1)
    await fill(CODE, 'BAD')
    await submit()
    expect(text()).toContain('The One-Time Code is incorrect')
    expect(outcome.elevated).toBeUndefined()
    await fill(CODE, 'GOOD')
    await submit()
    expect(outcome.elevated).toBe(true)
    expect(pendingElevation.value).toBeNull()
  })

  it('wants the second factor before the code when Authelia requires it', async () => {
    const server = serve({
      'GET /api/user/session/elevation': ok(elevation({ require_second_factor: true })),
      'POST /api/user/session/elevation': ok({ delete_id: 'd' }),
      'POST /api/secondfactor/totp': ok(),
    })
    await ask()
    expect(server.sent('POST /api/user/session/elevation')).toHaveLength(0)
    expect(text()).not.toContain('Email One-Time Code')
    await press('One-Time Password')
    await fill('input[inputmode="numeric"]', '123456')
    expect(server.sent('POST /api/user/session/elevation')).toHaveLength(1)
  })

  it('wants the password first after a passkey, and sends no code when it is wrong', async () => {
    const server = serve({ 'GET /api/user/session/elevation': ok(elevation({ factor_knowledge: false })), 'POST /api/secondfactor/password': ko() })
    await ask()
    await fill('input[autocomplete="current-password"]', 'nope')
    await submit()
    expect(text()).toContain('Failed to confirm your identity')
    expect(server.sent('POST /api/user/session/elevation')).toHaveLength(0)
  })

  it('is refused when the dialog is closed', async () => {
    serve({ 'GET /api/user/session/elevation': ok(elevation()), 'POST /api/user/session/elevation': ok({ delete_id: 'd' }) })
    const outcome = await ask()
    await press('Close')
    expect(outcome.elevated).toBe(false)
  })

  it('stays open and says so when the check cannot reach the server', async () => {
    serve({
      'GET /api/user/session/elevation': ok(elevation()),
      'POST /api/user/session/elevation': ok({ delete_id: 'd' }),
      'PUT /api/user/session/elevation': () => {
        throw new TypeError('Failed to fetch')
      },
    })
    const outcome = await ask()
    await fill(CODE, 'GOOD')
    await submit()
    expect(outcome.elevated).toBeUndefined()
    expect(text()).toContain('Failed to confirm your identity')
  })

  it('gives up, and says so, when it cannot tell what the person can prove', async () => {
    serve({ 'GET /api/user/session/elevation': ok(elevation()), 'GET /api/user/info': ko(500) })
    const outcome = await ask()
    expect(outcome.elevated).toBe(false)
    expect(text()).toContain('Failed to confirm your identity')
  })
})
