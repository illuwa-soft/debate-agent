import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  redirect,
  useRouteLoaderData,
} from 'react-router'
import { useTranslation } from 'react-i18next'
import { i18nMiddleware, getLocale } from './i18n/i18n.server'
import { resources } from './i18n/resources.server'
import { locales, resolveLocale } from './i18n/locale'

import type { Route } from './+types/root'
import './app.css'

export const middleware: Route.MiddlewareFunction[] = [
  async ({ request }, next) => {
    const url = new URL(request.url)
    const resolution = resolveLocale(
      url.pathname + url.search,
      request.headers.get('Accept-Language'),
    )

    if (resolution.kind === 'redirect') {
      throw redirect(resolution.location, {
        status: resolution.status,
        headers: resolution.headers,
      })
    }
    const response = await next()

    if (resolution.kind === 'notFound') {
      response.headers.append('Vary', 'Accept-Language')
    }

    return response
  },
  i18nMiddleware,
]

export function loader({ context }: Route.LoaderArgs) {
  const locale = locales.find((value) => value === getLocale(context)) ?? 'en'

  return { locale, resources: { [locale]: resources[locale] } }
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation()
  const loaderData = useRouteLoaderData<typeof loader>('root')
  const locale = i18n.language
  const bootstrap = loaderData ?? {
    locale,
    resources: {
      [locale]: { translation: i18n.getResourceBundle(locale, 'translation') },
    },
  }

  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0d141a" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="고민 상담소" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <script
          id="i18n-data"
          type="application/json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(bootstrap).replace(/</g, '\\u003c'),
          }}
        />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return <Outlet />
}

function getErrorDetails(error: Route.ErrorBoundaryProps['error']): {
  message: string
  details: string
  stack?: string
} {
  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return {
        message: '404',
        details: 'The requested page could not be found.',
      }
    }

    return {
      message: 'Error',
      details: error.statusText || 'An unexpected error occurred.',
    }
  }

  if (import.meta.env.DEV && error instanceof Error) {
    return { message: 'Oops!', details: error.message, stack: error.stack }
  }

  return { message: 'Oops!', details: 'An unexpected error occurred.' }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { message, details, stack } = getErrorDetails(error)

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  )
}
