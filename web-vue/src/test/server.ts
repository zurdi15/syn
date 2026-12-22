import { vi } from 'vitest'

import type { Configuration, State, UserInfo } from '@/api/auth'
import type { Elevation } from '@/api/settings'

type Answer = { status?: number; body?: unknown; headers?: Record<string, string> }
type Handler = Answer | ((body: Record<string, unknown> | undefined) => Answer)

export const ok = (data?: unknown): Answer => ({ body: { status: 'OK', data } })
export const ko = (status = 401, message = 'Operation failed.'): Answer => ({ status, body: { status: 'KO', message } })
export const limited = (seconds = 12): Answer => ({ status: 429, body: { status: 'KO' }, headers: { 'retry-after': String(seconds) } })

export const state = (over: Partial<State> = {}): State => ({ username: 'ana', authentication_level: 0, factor_knowledge: false, ...over })
export const configuration = (over: Partial<Configuration> = {}): Configuration => ({
  available_methods: ['totp', 'webauthn'],
  password_change_disabled: false,
  password_reset_disabled: false,
  ...over,
})
export const userInfo = (over: Partial<UserInfo> = {}): UserInfo => ({
  display_name: 'Ana',
  emails: ['a***@example.com'],
  method: 'totp',
  has_totp: true,
  has_webauthn: true,
  has_duo: false,
  ...over,
})
export const elevation = (over: Partial<Elevation> = {}): Elevation => ({
  require_second_factor: false,
  skip_second_factor: false,
  can_skip_second_factor: false,
  factor_knowledge: true,
  elevated: false,
  expires: 0,
  ...over,
})

export interface Call {
  method: string
  path: string
  body?: Record<string, unknown>
}

/**
 * Authelia as the portal sees it: answers by `METHOD /path`, and keeps every call. A path
 * nobody described fails the test loudly instead of passing as an empty answer.
 */
export function serve(handlers: Record<string, Handler>) {
  const calls: Call[] = []
  const routes: Record<string, Handler> = {
    'GET /api/state': ok(state()),
    'GET /api/configuration': ok(configuration()),
    'GET /api/user/info': ok(userInfo()),
    'POST /api/checks/safe-redirection': (body) => ok({ ok: String(body?.uri).startsWith('https://app.example.com') }),
    ...handlers,
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit = {}) => {
      const path = String(input).split('?')[0]!
      if (path.includes('/locales/')) return new Response('{}')
      const method = init.method ?? 'GET'
      const body = typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : undefined
      calls.push({ method, path, body })
      const handler = routes[`${method} ${path}`]
      if (!handler) throw new Error(`Unexpected call: ${method} ${path}`)
      const answer = typeof handler === 'function' ? handler(body) : handler
      return new Response(JSON.stringify(answer.body ?? {}), { status: answer.status ?? 200, headers: answer.headers })
    }),
  )
  return {
    calls,
    on: (key: string, handler: Handler) => void (routes[key] = handler),
    sent: (key: string) => calls.filter((call) => `${call.method} ${call.path}` === key).map((call) => call.body),
  }
}
