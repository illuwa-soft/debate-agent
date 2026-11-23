import { useTranslation } from 'react-i18next'
import { useRouteError } from 'react-router'
import { locales } from './locale'

const siteOrigin = 'https://talk.illuwa.click'
const ogLocales = {
  ko: 'ko_KR',
  en: 'en_US',
  ja: 'ja_JP',
  'zh-Hant': 'zh_TW',
  'zh-Hans': 'zh_CN',
}

export function PageMetadata() {
  const { t, i18n } = useTranslation()
  const error = useRouteError()
  const locale = locales.find((value) => value === i18n.language) ?? 'en'
  const serviceName = t('service.name')
  const title = `${serviceName} — ${t('metadata.subtitle')}`
  const description = t('metadata.description')
  const canonical = `${siteOrigin}/${locale}`
  const image = `${siteOrigin}/plates/share.jpg`
  const appMetadata = (
    <>
      <title>{title}</title>
      <link rel="manifest" href={`/manifest.${locale}.webmanifest`} />
      <meta name="apple-mobile-web-app-title" content={serviceName} />
    </>
  )

  if (error) {
    return (
      <>
        {appMetadata}
        <meta name="robots" content="noindex" />
      </>
    )
  }

  return (
    <>
      {appMetadata}
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      {locales.map((alternate) => (
        <link
          key={alternate}
          rel="alternate"
          hrefLang={alternate}
          href={`${siteOrigin}/${alternate}`}
        />
      ))}
      <link rel="alternate" hrefLang="x-default" href={`${siteOrigin}/`} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:site_name" content={serviceName} />
      <meta property="og:type" content="website" />
      <meta property="og:locale" content={ogLocales[locale]} />
      {locales
        .filter((alternate) => alternate !== locale)
        .map((alternate) => (
          <meta
            key={alternate}
            property="og:locale:alternate"
            content={ogLocales[alternate]}
          />
        ))}
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </>
  )
}
