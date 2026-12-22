import { flushPromises, mount } from '@vue/test-utils'
import { AuToaster, dismissToast, toasts } from 'audhumla'
import { defineComponent, h } from 'vue'
import { RouterView } from 'vue-router'

import { router } from '@/router'

/** The portal open at a path, with its real router and toasts. */
export async function open(path: string) {
  await router.replace(path)
  await router.isReady()
  const wrapper = mount(defineComponent({ setup: () => () => [h(RouterView), h(AuToaster)] }), {
    global: { plugins: [router] },
    attachTo: document.body,
  })
  await settle()
  return wrapper
}

/** Lets a chain of calls, navigations and renders finish. */
export async function settle() {
  for (let i = 0; i < 6; i++) await flushPromises()
}

export const at = () => router.currentRoute.value.name
export const text = () => document.body.textContent ?? ''
export const button = (name: string) => {
  const found = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name)
  if (!found) throw new Error(`No button "${name}" in: ${text()}`)
  return found
}
export async function press(name: string) {
  button(name).click()
  await settle()
}
export async function fill(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector)
  if (!input) throw new Error(`No field ${selector}`)
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await settle()
}
export async function submit() {
  document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  await settle()
}

/** Toasts live outside the page, so one test's would still be there for the next. */
export function clearToasts() {
  for (const toast of [...toasts.value]) dismissToast(toast.id)
}
