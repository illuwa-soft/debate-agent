import type { Route } from './+types/home'
import { data } from 'react-router'
import { visitorResponseHeaders } from '../visitor.server'
import { DebateProvider } from '../features/debate/DebateProvider'
import { ArenaHeader, ArenaFooter } from '../features/debate/ArenaEditorial'
import { TopicForm, DebateError } from '../features/debate/TopicForm'
import { DebateArena } from '../features/debate/DebateArena'
import { CitationPanel } from '../features/debate/CitationPanel'

/** 토론 무대의 검색 메타데이터입니다. / Describes the editorial debate arena. */
export function meta() {
  return [
    { title: '고민 상담소 — 하나의 고민, 두 상담사의 조언' },
    {
      name: 'description',
      content:
        '서로 다른 관점을 가진 두 AI 상담사가 당신의 고민을 함께 살펴봅니다. 두 조언 사이에서 지금 나에게 맞는 선택을 찾아보세요.',
    },
  ]
}

/** 서버와 브라우저가 동일한 대화 ID로 시작합니다. / Keeps conversation identity stable across hydration. */
export async function loader({ request }: Route.LoaderArgs) {
  return data(
    { conversationId: crypto.randomUUID() },
    {
      headers: await visitorResponseHeaders(request),
    },
  )
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders
}

/** 라우트는 배치만 소유합니다. / Composes the page; feature components select their own state. */
export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <DebateProvider conversationId={loaderData.conversationId}>
      <div className="min-h-dvh bg-[var(--paper)] text-[var(--ink)]">
        <a
          href="#debate-topic"
          className="sr-only fixed top-2 left-2 z-50 border-2 border-neutral-950 bg-white p-3 focus:not-sr-only"
        >
          주제 입력으로 건너뛰기
        </a>
        <ArenaHeader />
        <main className="mx-auto max-w-[1184px] px-5 pb-16 sm:px-8">
          <TopicForm />
          <DebateError />
          <DebateArena />
          <ArenaFooter />
        </main>
        <CitationPanel />
      </div>
    </DebateProvider>
  )
}
