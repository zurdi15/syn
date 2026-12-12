import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import OtpInput from './OtpInput.vue'

describe('OtpInput', () => {
  it('spreads a pasted code over the boxes and completes at six digits', async () => {
    const wrapper = mount(OtpInput, { props: { label: 'Code', modelValue: '' } })
    await wrapper.find('input').trigger('paste', { clipboardData: { getData: () => '12 34-56' } })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['123456'])
    expect(wrapper.emitted('complete')?.[0]).toEqual(['123456'])
  })

  it('ignores anything that is not a digit', async () => {
    const wrapper = mount(OtpInput, { props: { label: 'Code', modelValue: '' } })
    const box = wrapper.find('input')
    await box.setValue('a')
    expect(wrapper.emitted('update:modelValue')?.flat().join('') ?? '').toBe('')
    expect(wrapper.emitted('complete')).toBeUndefined()
  })
})
