import { data } from 'react-router'
import type { Route } from './+types/not-found'
import { resolveLocale } from '../i18n/locale'

export function loader({ request }: Route.LoaderArgs) {
  const result = resolveLocale(
    new URL(request.url).pathname,
    request.headers.get('Accept-Language'),
  )
  const responseHeaders = new Headers()

  if (result.kind === 'notFound') responseHeaders.set('Vary', 'Accept-Language')

  throw data(null, { status: 404, headers: responseHeaders })
}

export function headers({ errorHeaders }: Route.HeadersArgs) {
  return errorHeaders
}

export default function NotFound() {
  return null
}
