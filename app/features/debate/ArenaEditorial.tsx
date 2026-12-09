import { useEffect, useRef, type ReactNode } from 'react'
import type { Side } from '../../../workers/agents/contracts'
import { Trans, useTranslation } from 'react-i18next'
import { counselorName } from './Counselor'
import { useDebateStore } from './debate-context'
import { advocateProgress } from './advocate-progress'
import { Elapsed } from './ProgressStrip'

/** 안내판 한 줄의 짧은 상태입니다. / Short arrival-board status for one counselor. */
const boardStatus = (
  board: Parameters<typeof advocateProgress>[0],
  side: Side,
  started: boolean,
) => {
  const work = advocateProgress(board, side)

  if (board.phase === 'error') {
    return { label: 'board.paused', state: 'idle' } as const
  }

  if (work.finding) {
    return { label: 'board.arrived', state: 'done' } as const
  }

  if (work.active) {
    return { label: 'board.thinking', state: 'active' } as const
  }

  if (started) {
    return { label: 'board.preparing', state: 'active' } as const
  }

  return { label: 'board.waiting', state: 'idle' } as const
}

const BoardRow = ({ side }: { side: Side }) => {
  const board = useDebateStore((state) => state.board)
  const started = useDebateStore((state) => Boolean(state.startedAt))

  return <BoardLine side={side} lamp={boardStatus(board, side, started)} />
}

/** 정비 중에는 두 램프를 끄고 쉬는 중으로 둡니다. / Both lamps rest while the stop is closed. */
const resting = { label: 'board.resting', state: 'idle' } as const

const BoardLine = ({
  side,
  lamp,
}: {
  side: Side
  lamp: ReturnType<typeof boardStatus> | typeof resting
}) => {
  const { t } = useTranslation()

  return (
    <li className="led-row grid grid-cols-[4cqw_minmax(0,48.5cqw)_minmax(0,1fr)] items-center gap-x-[1cqw] py-[1.2cqw]">
      <span
        aria-hidden="true"
        data-state={lamp.state}
        className="led-lamp ml-[0.8cqw] size-[2.4cqw]"
      />
      <span className="led-text text-[1.58rem] leading-tight">
        {t(counselorName[side])}
      </span>
      <span className="led-text text-[1.58rem] leading-tight">
        {t(lamp.label)}
      </span>
    </li>
  )
}

/** 정류장 LED 도착 안내기가 서비스 이름과 실제 진행을 보여줍니다. / The arrival board carries the name and live progress. */
export const ArenaHeader = ({
  motionControl,
  resting: isResting = false,
}: {
  motionControl?: ReactNode
  resting?: boolean
}) => {
  const { t, i18n } = useTranslation()
  const track = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = track.current
    const column = element?.closest('.station-column')

    if (!element || !column) return

    const measure = () => {
      const pixelsPerSecond = column.getBoundingClientRect().width / 10
      const lap = element.getBoundingClientRect().width / 2
      element.style.setProperty(
        '--led-lap-duration',
        `${lap / pixelsPerSecond}s`,
      )
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(column)
    measure()

    return () => observer.disconnect()
  }, [])

  let clock = <Elapsed />
  let rows = (
    <>
      <BoardRow side="A" />
      <BoardRow side="B" />
    </>
  )

  if (isResting) {
    clock = <span aria-hidden="true">--:--</span>
    rows = (
      <>
        <BoardLine side="A" lamp={resting} />
        <BoardLine side="B" lamp={resting} />
      </>
    )
  }

  return (
    <header className="led-board rounded-[3px] px-[2.6cqw] pt-[3.1cqw] pb-[2.4cqw]">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-[2cqw] pr-[1cqw] pb-[2.2cqw]">
        <a
          href={`/${i18n.resolvedLanguage}`}
          className="flex min-h-11 min-w-11 items-center rounded-sm"
          aria-label={t('ledBoard.home')}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="led-text ml-[0.8cqw] size-[8.2cqw]"
            fill="currentColor"
          >
            <path d="M6 2h12a3 3 0 0 1 3 3v12a2 2 0 0 1-1.5 1.94V21a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-2H8v2a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1v-2.06A2 2 0 0 1 3 17V5a3 3 0 0 1 3-3Zm-.5 4v5h13V6h-13Zm1.5 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" />
          </svg>
        </a>
        <span className="led-title-window" aria-hidden="true">
          <span ref={track} className="led-title-track">
            <span className="led-text">{t('service.name')}</span>
            <span className="led-text">{t('service.name')}</span>
          </span>
        </span>
        <span className="led-text text-[1.78rem] leading-none">{clock}</span>
        {motionControl ?? <span aria-hidden="true" className="size-11" />}
      </div>
      <ul className="grid gap-[1.6cqw]" aria-label={t('board.advisors')}>
        {rows}
      </ul>
    </header>
  )
}

/** 자료와 해석의 차이를 명시합니다. / Separates source availability from factual verification. */
export const ArenaFooter = () => {
  return (
    <footer className="mx-inset mt-[5cqw] border-t border-black/10 pt-[3cqw] text-[0.8125rem] leading-relaxed text-ink-soft">
      <p>
        <Trans
          i18nKey="arena.footer"
          components={{
            citation: (
              <span className="font-bold text-route underline decoration-route/40 underline-offset-4" />
            ),
          }}
        />
      </p>
    </footer>
  )
}
