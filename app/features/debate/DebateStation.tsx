import { ArenaHeader, ArenaFooter } from './ArenaEditorial'
import { TopicForm, DebateError } from './TopicForm'
import { DebateArena } from './DebateArena'
import { useDebateStore } from './debate-context'
import { CitationPanel } from './CitationPanel'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { stops } from './ProgressStrip'

/** 비 오는 밤 정류장: 장면과 기둥이 한 몸으로 스크롤됩니다. / The rainy stop scrolls as one with its column. */
export const DebateStation = () => {
  const { t } = useTranslation()
  const started = useDebateStore((state) => Boolean(state.startedAt))
  const [current, setCurrent] = useState(0)

  if (!started && current !== 0) setCurrent(0)
  let target = 'debate-topic'
  let skipLabel = t('arena.skip')

  if (started) {
    target = `stop-${stops[current].id}`
    skipLabel = t('arena.skipAdvice')
  }

  return (
    <div className="station" data-started={started}>
      <div className="station-scene" aria-hidden="true" />
      <a
        href={`#${target}`}
        onClick={(clickEvent) => {
          clickEvent.preventDefault()
          document.getElementById(target)?.focus()
        }}
        className="sr-only fixed top-2 left-2 z-50 rounded-lg bg-amber p-3 font-bold text-ink focus:not-sr-only"
      >
        {skipLabel}
      </a>
      <div className="station-column">
        <ArenaHeader />
        {!started && (
          <main className="lightbox mt-[3.8cqw] pt-[6.3cqw] pb-[5.3cqw]">
            <TopicForm />
            <DebateError />
            <ArenaFooter />
          </main>
        )}
        {started && (
          <>
            <h1 className="sr-only">{t('service.name')}</h1>
            <DebateArena current={current} onCurrentChange={setCurrent} />
          </>
        )}
      </div>
      <CitationPanel />
    </div>
  )
}
