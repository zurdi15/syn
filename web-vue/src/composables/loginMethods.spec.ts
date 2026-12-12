import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useLoginMethods } from './loginMethods'

describe('useLoginMethods', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    })
  })

  it('shows everything by default', () => {
    expect(useLoginMethods(true).methods.value).toBe('all')
  })

  it('remembers the choice', () => {
    useLoginMethods(true).choose('passkey')
    expect(useLoginMethods(true).methods.value).toBe('passkey')
  })

  it('ignores a stored choice while passkeys are off', () => {
    localStorage.setItem('login.methods', 'passkey')
    expect(useLoginMethods(false).methods.value).toBe('all')
  })
})
