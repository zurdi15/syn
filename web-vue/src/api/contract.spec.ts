import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { afterEach, describe, expect, it, vi } from 'vitest'

import * as auth from './auth'
import * as consent from './consent'
import * as settings from './settings'

vi.mock('@simplewebauthn/browser', () => ({ startAuthentication: vi.fn(async () => ({})), startRegistration: vi.fn(async () => ({})) }))
afterEach(() => vi.unstubAllGlobals())

const go = (path: string) => readFileSync(resolve(process.cwd(), '../internal', path), 'utf8')

/** `METHOD /path` for every route Authelia registers, read from its source. */
function serverRoutes(): Set<string> {
  const names = new Map([...go('oidc/const.go').matchAll(/^\s*(\w+)\s*=\s*(.+)$/gm)].map((m) => [m[1]!, m[2]!]))
  // A concatenation of literals and constants; a `+` inside a literal is part of the path.
  const value = (expression: string): string =>
    [...expression.matchAll(/"([^"]*)"|(?:oidc\.)?(\w+)/g)].map((m) => m[1] ?? value(names.get(m[2]!) ?? `"<${m[2]}>"`)).join('')
  return new Set([...go('server/handlers.go').matchAll(/r\.(GET|POST|PUT|DELETE)\((oidc\.\w+|"[^"]+")/g)].map((m) => `${m[1]} ${value(m[2]!)}`))
}

const flow = {}
const calls: Record<string, () => unknown> = {
  ...{ getState: auth.getState, getConfiguration: auth.getConfiguration, getUserInfo: auth.getUserInfo, passwordPolicy: auth.passwordPolicy },
  firstFactor: () => auth.firstFactor('ana', 'x', false, flow),
  completeTotp: () => auth.completeTotp('123456', flow),
  signOut: () => auth.signOut(),
  isSafeRedirection: () => auth.isSafeRedirection('https://x'),
  passwordSecondFactor: () => auth.passwordSecondFactor('x', flow),
  reauthenticate: () => auth.reauthenticate('x', flow),
  signInWithPasskey: () => auth.signInWithPasskey(false, flow),
  signInWithSecurityKey: () => auth.signInWithSecurityKey(flow),
  startPasswordReset: () => auth.startPasswordReset('ana'),
  finishPasswordReset: () => auth.finishPasswordReset('t'),
  resetPassword: () => auth.resetPassword('x'),
  revokeResetToken: () => auth.revokeResetToken('t'),
  revokeOneTimeCode: () => auth.revokeOneTimeCode('ID'),
  getConsent: () => consent.getConsent('f'),
  decide: () => consent.decide({ clientID: 'c', accept: true }),
  submitUserCode: () => consent.submitUserCode('f', 'u'),
  ...{ getElevation: settings.getElevation, generateElevation: settings.generateElevation, getTotpOptional: settings.getTotpOptional, getTotpOptions: settings.getTotpOptions },
  ...{ cancelTotpRegistration: settings.cancelTotpRegistration, deleteTotp: settings.deleteTotp, getCredentials: settings.getCredentials },
  verifyElevation: () => settings.verifyElevation('c'),
  changePassword: () => settings.changePassword('ana', 'a', 'b'),
  startTotpRegistration: () => settings.startTotpRegistration('SHA1', 6, 30),
  finishTotpRegistration: () => settings.finishTotpRegistration('123456'),
  registerCredential: () => settings.registerCredential('key'),
  deleteCredential: () => settings.deleteCredential('ID'),
  renameCredential: () => settings.renameCredential('ID', 'key'),
  setPreferredMethod: () => settings.setPreferredMethod('totp'),
}
/** Part of other calls: they take their path, or never reach the server. */
const indirect = ['assert', 'assertionOptions']

describe('every call the portal makes', () => {
  const routes = serverRoutes()

  it('is covered here', () => {
    const functions = Object.entries({ ...auth, ...consent, ...settings }).filter(([, value]) => typeof value === 'function')
    expect(Object.keys(calls).concat(indirect).sort()).toEqual(functions.map(([name]) => name).sort())
  })

  /** What a call sends, with ids as the server's routes name them. */
  async function sentBy(name: string) {
    const sent: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string, init: RequestInit = {}) => {
        const path = String(input).split('?')[0]!.replace('/elevation/ID', '/elevation/{id}').replace('/credential/ID', '/credential/{credentialID}')
        sent.push(`${init.method ?? 'GET'} ${path}`)
        return new Response(JSON.stringify({ status: 'OK', data: { publicKey: {} } }))
      }),
    )
    await calls[name]!()
    return sent
  }

  it.each(Object.keys(calls))('%s goes to a route Authelia has', async (name) => {
    const sent = await sentBy(name)
    expect(sent.length).toBeGreaterThan(0)
    for (const call of sent) expect(routes, call).toContain(call)
  })

  // Starting to register a one-time password was sent with POST, which exists on that path
  // but finishes the registration: nobody could register one.
  it('has a route of its own', async () => {
    const owner = new Map<string, string>()
    for (const name of Object.keys(calls)) {
      for (const call of await sentBy(name)) {
        expect(owner.get(call), `${name} sends ${call}, which is also`).toBeUndefined()
        owner.set(call, name)
      }
    }
  })
})
