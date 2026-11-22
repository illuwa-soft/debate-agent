import { ArenaHeader, ArenaFooter } from './ArenaEditorial'
import { TopicForm, DebateError } from './TopicForm'
import { DebateArena } from './DebateArena'
import { CitationPanel } from './CitationPanel'

/** 비 오는 밤 정류장: 장면과 기둥이 한 몸으로 스크롤됩니다. / The rainy stop scrolls as one with its column. */
export const DebateStation = () => {
  return (
    <div className="station">
      <div className="station-scene" aria-hidden="true" />
      <a
        href="#debate-topic"
        className="sr-only fixed top-2 left-2 z-50 rounded-lg bg-amber p-3 font-bold text-ink focus:not-sr-only"
      >
        고민 입력으로 건너뛰기
      </a>
      <div className="station-column">
        <ArenaHeader />
        <main className="lightbox mt-[3.8cqw] pt-[6.3cqw] pb-[5.3cqw]">
          <TopicForm />
          <DebateError />
          <DebateArena />
          <ArenaFooter />
        </main>
      </div>
      <CitationPanel />
    </div>
  )
}
