import { beforeEach, describe, expect, it } from 'vitest'

import { useLoginMethods } from './loginMethods'

describe('useLoginMethods', () => {
  beforeEach(() => localStorage.clear())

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
