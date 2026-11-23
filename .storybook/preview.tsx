import type { Preview } from '@storybook/react-vite'
import { createInstance } from 'i18next'
import ICU from 'i18next-icu'
import { I18nextProvider } from 'react-i18next'
import { locales } from '../app/i18n/locale'
import { i18nOptions } from '../app/i18n/options'
import { resources } from '../app/i18n/resources.server'
import '../app/app.css'

const instances = Object.fromEntries(
  locales.map((locale) => {
    const instance = createInstance().use(ICU)
    void instance.init({
      ...i18nOptions,
      lng: locale,
      resources: { [locale]: resources[locale] },
      initAsync: false,
    })

    return [locale, instance]
  }),
)

const preview: Preview = {
  globalTypes: {
    locale: {
      description: '화면 언어',
      toolbar: { icon: 'globe', items: [...locales], dynamicTitle: true },
    },
  },
  initialGlobals: { locale: 'ko' },
  parameters: {
    a11y: { test: 'error' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  // 앱의 기둥처럼 cqw가 390px 라이트박스 너비를 기준으로 계산됩니다.
  // Mirrors the station column so cqw resolves against a 390px lightbox face.
  decorators: [
    (Story, context) => (
      <I18nextProvider i18n={instances[context.globals.locale]}>
        <div
          lang={context.globals.locale}
          style={{
            containerType: 'inline-size',
            width: 390,
            padding: '24px 0',
            background: 'var(--color-box)',
            color: 'var(--color-ink)',
            fontFamily: 'var(--font-sans)',
          }}
        >
          <Story />
        </div>
      </I18nextProvider>
    ),
  ],
}

export default preview
