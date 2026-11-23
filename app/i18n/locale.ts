export const locales = ['ko', 'en', 'ja', 'zh-Hant', 'zh-Hans'] as const
export type Locale = (typeof locales)[number]

function matchLocale(tag: string): Locale | undefined {
  try {
    Intl.getCanonicalLocales(tag)
  } catch {
    return undefined
  }
  const parts = tag.toLowerCase().split('-')

  if (parts[0] === 'zh') {
    if (['tw', 'hk', 'mo', 'hant'].includes(parts[1])) return 'zh-Hant'

    return 'zh-Hans'
  }

  return locales.find((locale) => locale === parts[0])
}

function headerLocales(header: string | null): Locale[] {
  return (header ?? '')
    .split(',')
    .map((entry) => {
      const [tag, ...parameters] = entry.trim().split(';')
      const quality = parameters.find((parameter) =>
        parameter.trim().startsWith('q='),
      )
      const q = quality?.trim().slice(2) ?? '1'

      if (!/^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(q)) return undefined
      const locale = matchLocale(tag)

      if (!locale || Number(q) === 0) return undefined

      return { locale, quality: Number(q) }
    })
    .filter((entry) => entry !== undefined)
    .sort((a, b) => b.quality - a.quality)
    .map((entry) => entry.locale)
}

/** Shared with remix-i18next's findLocale; canonical Chinese tags never cross-fallback. */
export function localeCandidates(
  path: string,
  acceptLanguage: string | null,
): Locale[] {
  const prefix = path.split('?')[0].split('/')[1]
  const locale = matchLocale(prefix)

  if (locale) return [locale]

  return headerLocales(acceptLanguage)
}

type LocaleResolution =
  | { kind: 'locale'; locale: Locale }
  | {
      kind: 'redirect'
      locale: Locale
      status: 301 | 302
      location: string
      headers: Record<string, string>
    }
  | {
      kind: 'notFound'
      locale: Locale
      status: 404
      headers: Record<string, string>
    }
  | { kind: 'bypass' }

/** Pure routing policy: no Worker, cookies, browser state or resource loading. */
export function resolveLocale(
  path: string,
  acceptLanguage: string | null,
): LocaleResolution {
  const queryIndex = path.indexOf('?')
  let pathname = path
  let search = ''

  if (queryIndex !== -1) {
    pathname = path.slice(0, queryIndex)
    search = path.slice(queryIndex)
  }

  if (
    /^\/(?:agents(?:\/|$)|assets\/|icons\/|plates\/|fonts\/|favicon\.(?:svg|ico)$|apple-touch-icon\.png$|manifest(?:[.-][^/]*)?\.webmanifest$|robots\.txt$)/.test(
      pathname,
    )
  ) {
    return { kind: 'bypass' }
  }
  const locale = localeCandidates(path, acceptLanguage)[0] ?? 'en'

  if (pathname === '/') {
    return {
      kind: 'redirect',
      locale,
      status: 302,
      location: `/${locale}${search}`,
      headers: {
        Vary: 'Accept-Language',
        'Cache-Control': 'private, no-store',
      },
    }
  }
  const prefix = pathname.split('/')[1]

  if (!matchLocale(prefix)) {
    return {
      kind: 'notFound',
      locale,
      status: 404,
      headers: { Vary: 'Accept-Language' },
    }
  }
  const canonical = `/${locale}${pathname.slice(prefix.length + 1)}`.replace(
    /\/+$/,
    '',
  )

  if (canonical !== pathname) {
    return {
      kind: 'redirect',
      locale,
      status: 301,
      location: canonical + search,
      headers: {},
    }
  }

  return { kind: 'locale', locale }
}
