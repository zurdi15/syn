import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, call } from './client'

const reply = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status, headers })))

afterEach(() => vi.unstubAllGlobals())

describe('call', () => {
  it('unwraps the data of an OK envelope', async () => {
    reply(200, { status: 'OK', data: { ok: true } })
    expect((await call('GET', '/api/x')).data).toEqual({ ok: true })
  })

  it('turns a 429 into a limited reply with the seconds to wait', async () => {
    reply(429, { status: 'KO' }, { 'retry-after': '12' })
    expect(await call('POST', '/api/x')).toMatchObject({ limited: true, retryAfter: 12 })
  })

  it('throws on a KO envelope or a failing code', async () => {
    reply(401, { status: 'KO', message: 'nope' })
    await expect(call('POST', '/api/x')).rejects.toBeInstanceOf(ApiError)
  })
})
