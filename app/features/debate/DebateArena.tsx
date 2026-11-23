import { useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useDebateStore } from './debate-context'
import { StopRoute, stops } from './ProgressStrip'
import { Moderator } from './Moderator'
import { AdvocateCard } from './AdvocateCard'
import { EvidenceShelf } from './EvidenceShelf'
import { Verdict } from './Verdict'
import { TopicForm, DebateError } from './TopicForm'
import { ArenaFooter } from './ArenaEditorial'
import { Icon } from '../../components/ui/Icon'
import { PrimaryButton } from '../../components/ui/Button'
import { Panel } from '../../components/ui/Panel'

/** 상담이 끝나면 새 고민을 받을 수 있습니다. / Offers a fresh story once the run has stopped. */
const RestartButton = () => {
  const { t } = useTranslation()
  const busy = useDebateStore((state) => state.busy)
  const submit = useDebateStore((state) => state.submit)

  if (busy) {
    return null
  }

  return (
    <PrimaryButton
      onClick={() => void submit()}
      className="mx-inset mt-[6cqw] w-[calc(100%-7.8cqw)]"
    >
      {t('arena.restart')}
    </PrimaryButton>
  )
}

/** 멈춘 상담은 첫 정류장에서 바로 다시 시작할 수 있습니다. / A stopped run can restart from the first stop. */
const ErrorRestart = () => {
  const failed = useDebateStore((state) => Boolean(state.error))

  return failed && <RestartButton />
}

/** 정리가 도착하기 전의 마지막 정류장입니다. / The last stop before the takeaway arrives. */
const StepWaiting = () => {
  const { t } = useTranslation()
  const resolved = useDebateStore((state) => Boolean(state.view.result))

  if (resolved) {
    return null
  }

  return (
    <Panel
      as="p"
      className="mt-[4cqw] text-reading leading-relaxed text-ink-soft"
    >
      {t('arena.waiting')}
    </Panel>
  )
}

/** 다음 정류장으로 건너가는 안내입니다. / Walks the reader on to the next stop. */
const NextStop = ({
  index,
  go,
}: {
  index: number
  go: (to: number) => void
}) => {
  const { t } = useTranslation()
  const next = stops[index + 1]

  return (
    <button
      type="button"
      onClick={() => go(index + 1)}
      className="mx-inset mt-[5cqw] flex min-h-12 w-[calc(100%-7.8cqw)] cursor-pointer items-center justify-between gap-[2cqw] rounded-button border border-black/12 bg-white px-[4cqw] py-[2.6cqw] text-left text-reading font-bold text-ink transition-colors hover:border-route hover:text-route"
    >
      <span>
        <span className="block text-[0.75rem] font-normal text-ink-soft">
          {t('arena.nextStop')}
        </span>
        {t(next.name)}
      </span>
      <Icon name="arrow" className="size-[1.2em] shrink-0" />
    </button>
  )
}

/** 정류장 한 칸: 넘치면 그 안에서만 세로로 스크롤합니다. / One stop; overflow scrolls inside it. */
const Stop = ({ index, children }: { index: number; children: ReactNode }) => {
  const { t } = useTranslation()

  return (
    <section
      id={`stop-${stops[index].id}`}
      aria-labelledby={`stop-${stops[index].id}-title`}
      tabIndex={0}
      className="h-full w-full shrink-0 snap-start snap-always overflow-y-auto overscroll-y-contain pt-[4cqw] pb-[5cqw] focus-visible:outline-offset-[-3px]"
    >
      <h2 id={`stop-${stops[index].id}-title`} className="sr-only">
        {t(stops[index].name)}
      </h2>
      {children}
    </section>
  )
}

/** 노선도로 네 정류장을 오가며, 라이트박스는 화면 한 장을 넘지 않습니다. / Four stops on one route; the lightbox never outgrows one screen. */
export const DebateArena = ({
  current,
  onCurrentChange,
}: {
  current: number
  onCurrentChange: (index: number) => void
}) => {
  const { t } = useTranslation()
  const deck = useRef<HTMLDivElement>(null)

  const go = (to: number) => {
    const destination = document.getElementById(`stop-${stops[to].id}`)
    let block: ScrollLogicalPosition = 'nearest'

    if (window.matchMedia('(max-height: 30rem)').matches) block = 'start'
    destination?.focus({ preventScroll: true })
    onCurrentChange(to)
    destination?.scrollIntoView({
      behavior: 'smooth',
      block,
      inline: 'start',
    })
  }

  const track = () => {
    const element = deck.current

    if (!element || window.matchMedia('(max-height: 30rem)').matches) {
      return
    }
    onCurrentChange(Math.round(element.scrollLeft / element.clientWidth))
  }

  return (
    <main
      aria-label={t('arena.advice')}
      className="lightbox mt-[3.8cqw] flex min-h-0 flex-col pt-[4.4cqw]"
    >
      <StopRoute current={current} onSelect={go} />
      <div
        data-stop-deck
        ref={deck}
        onScroll={track}
        className="mt-[2cqw] flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain border-t border-black/8 [scrollbar-width:none]"
      >
        <Stop index={0}>
          <TopicForm />
          <DebateError />
          <ErrorRestart />
          <Moderator />
          <EvidenceShelf />
          <NextStop index={0} go={go} />
        </Stop>
        <Stop index={1}>
          <AdvocateCard side="A" />
          <NextStop index={1} go={go} />
        </Stop>
        <Stop index={2}>
          <AdvocateCard side="B" />
          <NextStop index={2} go={go} />
        </Stop>
        <Stop index={3}>
          <StepWaiting />
          <Verdict />
          <RestartButton />
          <ArenaFooter />
        </Stop>
      </div>
    </main>
  )
}
