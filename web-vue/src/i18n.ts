import i18next from 'i18next'
import Backend from 'i18next-http-backend'
import { ref } from 'vue'

import { basePath } from './api/client'

const language = (document.cookie.match(/(?:^|; )language=([^;]+)/)?.[1] ?? navigator.language ?? 'en').toString()

/** Bumped when a namespace finishes loading, so templates that call `t` re-render. */
const revision = ref(0)

export const ready = i18next.use(Backend).init({
  lng: language,
  fallbackLng: ['en'],
  defaultNS: 'portal',
  fallbackNS: ['settings', 'consent'],
  ns: ['portal', 'settings', 'consent'],
  keySeparator: false,
  nsSeparator: false,
  backend: { loadPath: `${basePath}/locales/{{lng}}/{{ns}}.json` },
  interpolation: { escapeValue: false },
})

i18next.on('loaded', () => revision.value++)

/** Authelia's catalogues are keyed by the English text itself, so a missing key reads as English. */
export function t(key: string, options?: Record<string, unknown>): string {
  void revision.value
  return i18next.t(key, options) as string
}
