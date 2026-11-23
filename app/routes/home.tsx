import type { Route } from './+types/home'
import { data } from 'react-router'
import { visitorResponseHeaders } from '../visitor.server'
import { DebateProvider } from '../features/debate/DebateProvider'
import { DebateStation } from '../features/debate/DebateStation'
import { getI18next } from '../i18n/i18n.server'
import { resolveLocale } from '../i18n/locale'

/** 상담소의 검색 메타데이터입니다. / Describes the counseling stop. */
export const meta = ({ loaderData }: Route.MetaArgs) => {
  return [
    { title: loaderData?.serviceName },
    {
      name: 'description',
      content:
        '서로 다른 관점을 가진 두 AI 상담사가 당신의 고민을 함께 살펴봅니다. 두 조언 사이에서 지금 나에게 맞는 선택을 찾아보세요.',
    },
  ]
}

/** 서버와 브라우저가 동일한 대화 ID로 시작합니다. / Keeps conversation identity stable across hydration. */
export const loader = async ({ request, context }: Route.LoaderArgs) => {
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
      serviceName: getI18next(context).t('service.name'),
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
