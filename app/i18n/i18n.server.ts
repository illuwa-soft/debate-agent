import ICU from 'i18next-icu'
import { createI18nextMiddleware } from 'remix-i18next'
import { localeCandidates, locales } from './locale'
import { i18nOptions } from './options'
import { resources } from './resources.server'

export const [i18nMiddleware, getLocale, getI18next] = createI18nextMiddleware({
  detection: {
    supportedLanguages: [...locales],
    fallbackLanguage: 'en',
    order: ['custom'],
    async findLocale({ request }) {
      return localeCandidates(
        new URL(request.url).pathname,
        request.headers.get('Accept-Language'),
      )
    },
  },
  i18next: { ...i18nOptions, resources },
  plugins: [ICU],
})
