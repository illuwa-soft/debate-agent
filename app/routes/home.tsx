import type { Route } from './+types/home'
import { data } from 'react-router'
import { visitorResponseHeaders } from '../visitor.server'
import { DebateProvider } from '../features/debate/DebateProvider'
import { DebateStation } from '../features/debate/DebateStation'
import { resolveLocale } from '../i18n/locale'

/** 서버와 브라우저가 동일한 대화 ID로 시작합니다. / Keeps conversation identity stable across hydration. */
export const loader = async ({ request }: Route.LoaderArgs) => {
  const resolution = resolveLocale(
    new URL(request.url).pathname,
    request.headers.get('Accept-Language'),
  )

  if (resolution.kind === 'notFound') {
    throw data(null, { status: 404, headers: resolution.headers })
  }

  return data(
    {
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
  return (
    <DebateProvider conversationId={loaderData.conversationId}>
      <DebateStation />
    </DebateProvider>
  )
}

export default Home
