import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArenaHeader, ArenaFooter } from './ArenaEditorial'
import { TopicForm, DebateError } from './TopicForm'
import { DebateArena } from './DebateArena'
import { useDebateStore } from './debate-context'
import { CitationPanel } from './CitationPanel'
import { stops } from './ProgressStrip'

/** 비 오는 밤 정류장: 장면과 기둥이 한 몸으로 스크롤됩니다. / The rainy stop scrolls as one with its column. */
export const DebateStation = () => {
  const { t } = useTranslation()
  const started = useDebateStore((state) => Boolean(state.startedAt))
  const [motionPaused, setMotionPaused] = useState(false)
  const [current, setCurrent] = useState(0)

  if (!started && current !== 0) setCurrent(0)
  let target = 'debate-topic'
  let skipLabel = t('arena.skip')

  if (started) {
    target = `stop-${stops[current].id}`
    skipLabel = t('arena.skipAdvice')
  }

  return (
    <div
      className="station"
      data-started={started}
      data-motion-paused={motionPaused}
    >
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
        <ArenaHeader
          motionControl={
            <button
              type="button"
              aria-label={t('motion.pause')}
              aria-pressed={motionPaused}
              onClick={() => setMotionPaused((paused) => !paused)}
              className="flex size-11 items-center justify-center rounded-sm text-led hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-led motion-reduce:invisible"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-6"
                fill="currentColor"
              >
                {motionPaused && <path d="m8 5 11 7-11 7V5Z" />}
                {!motionPaused && <path d="M6 5h4v14H6zm8 0h4v14h-4z" />}
              </svg>
            </button>
          }
        />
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
