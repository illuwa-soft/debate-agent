import type { InitOptions } from 'i18next'
import { locales } from './locale'

export const i18nOptions = {
  supportedLngs: [...locales],
  fallbackLng: false,
  load: 'currentOnly',
  defaultNS: 'translation',
  ns: ['translation'],
  interpolation: { escapeValue: false },
} satisfies InitOptions
