import { startTransition, StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { HydratedRouter } from 'react-router/dom'
import { createInstance } from 'i18next'
import ICU from 'i18next-icu'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { i18nOptions } from './i18n/options'
import type { loader } from './root'

async function hydrate() {
  const bootstrap: Awaited<ReturnType<typeof loader>> = JSON.parse(
    document.getElementById('i18n-data')!.textContent!,
  )
  const i18n = createInstance()
  await i18n
    .use(ICU)
    .use(initReactI18next)
    .init({
      ...i18nOptions,
      lng: bootstrap.locale,
      resources: bootstrap.resources,
    })
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <I18nextProvider i18n={i18n}>
          <HydratedRouter />
        </I18nextProvider>
      </StrictMode>,
    )
  })
}

void hydrate()
