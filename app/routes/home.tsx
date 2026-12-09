import type { Route } from './+types/home'
import { data } from 'react-router'
import { visitorResponseHeaders } from '../visitor.server'
import { DebateProvider } from '../features/debate/DebateProvider'
import { DebateStation } from '../features/debate/DebateStation'
import { MaintenanceStation } from '../features/maintenance/MaintenanceStation'
import { resolveLocale } from '../i18n/locale'
import { maintenanceContext } from '../load-context'

/** 서버와 브라우저가 동일한 대화 ID로 시작합니다. / Keeps conversation identity stable across hydration. */
export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const resolution = resolveLocale(
    new URL(request.url).pathname,
    request.headers.get('Accept-Language'),
  )

  if (resolution.kind === 'notFound') {
    throw data(null, { status: 404, headers: resolution.headers })
  }

  if (context.get(maintenanceContext)) {
    return data(
      { maintenance: true, conversationId: '' },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': '3600' },
      },
    )
  }

  return data(
    {
      maintenance: false,
      conversationId: crypto.randomUUID(),
    },
    {
      headers: await visitorResponseHeaders(request),
    },
  )
}

export const headers = ({ loaderHeaders, errorHeaders }: Route.HeadersArgs) => {
  if (errorHeaders?.has('Vary')) return errorHeaders

  return loaderHeaders
}

/** 라우트는 배치만 소유합니다. / Composes the page; feature components select their own state. */
const Home = ({ loaderData }: Route.ComponentProps) => {
  if (loaderData.maintenance) return <MaintenanceStation />

  return (
    <DebateProvider conversationId={loaderData.conversationId}>
      <DebateStation />
    </DebateProvider>
  )
}

export default Home
