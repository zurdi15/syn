import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { router } from '@/router'
import { at, press, settle, text } from '@/test/portal'
import { ok, serve, state } from '@/test/server'

import UserMenu from './UserMenu.vue'

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})
const signedIn = ok(state({ authentication_level: 2 }))
async function menuAt(path: string) {
  await router.replace(path)
  wrapper = mount(UserMenu, { global: { plugins: [router] }, attachTo: document.body })
  await settle()
}
async function choose(name: string) {
  const item = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((i) => i.textContent?.trim() === name)
  if (!item) throw new Error(`No "${name}" in the menu: ${text()}`)
  item.click()
  await settle()
}

describe('the account menu', () => {
  it('is not there on the login, nor for someone signed out', async () => {
    serve({})
    await menuAt('/authenticated')
    expect(document.querySelector('button')).toBeNull()
  })

  it('signs out and goes back to the login', async () => {
    const server = serve({ 'GET /api/state': signedIn, 'POST /api/logout': ok({ safeTargetURL: false }) })
    await menuAt('/authenticated')
    await press('Account Settings')
    expect(text()).toContain('Ana')
    expect(text()).not.toContain('Switch User')
    await choose('Logout')
    expect(server.sent('POST /api/logout')).toHaveLength(1)
    expect(at()).toBe('login')
    expect(location.search).toBe('')
  })

  it('switches user in the middle of a flow without losing it', async () => {
    serve({ 'GET /api/state': signedIn, 'POST /api/logout': ok({ safeTargetURL: false }) })
    await menuAt('/2fa/one-time-password?rd=https://app.example.com/x')
    await press('Account Settings')
    await choose('Switch User')
    expect(at()).toBe('login')
    expect(new URL(location.href).searchParams.get('rd')).toBe('https://app.example.com/x')
  })
})
