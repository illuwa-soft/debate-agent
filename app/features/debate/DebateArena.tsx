import { useRef, useState, type ReactNode } from 'react'
import { useDebateStore } from './debate-context'
import { StopRoute, stops } from './ProgressStrip'
import { Moderator } from './Moderator'
import { AdvocateCard } from './AdvocateCard'
import { EvidenceShelf } from './EvidenceShelf'
import { Verdict } from './Verdict'
import { TopicForm, DebateError } from './TopicForm'
import { ArenaFooter } from './ArenaEditorial'

/** 상담이 끝나면 새 고민을 받을 수 있습니다. / Offers a fresh story once the run has stopped. */
const RestartButton = () => {
  const busy = useDebateStore((state) => state.busy)
  const submit = useDebateStore((state) => state.submit)

  if (busy) {
    return null
  }

  return (
    <button
      type="button"
      onClick={() => void submit()}
      className="mx-[3.9cqw] mt-[6cqw] flex min-h-13 w-[calc(100%-7.8cqw)] cursor-pointer items-center justify-center rounded-[2.6cqw] bg-amber py-[3.2cqw] text-[max(17px,4.4cqw)] font-extrabold text-ink transition-colors hover:bg-amber-deep"
    >
      다른 고민 나누기
    </button>
  )
}

/** 멈춘 상담은 첫 정류장에서 바로 다시 시작할 수 있습니다. / A stopped run can restart from the first stop. */
const ErrorRestart = () => {
  const failed = useDebateStore((state) => Boolean(state.error))

  return failed && <RestartButton />
}

/** 정리가 도착하기 전의 마지막 정류장입니다. / The last stop before the takeaway arrives. */
const StepWaiting = () => {
  const resolved = useDebateStore((state) => Boolean(state.view.result))

  if (resolved) {
    return null
  }

  return (
    <p className="mx-[3.9cqw] mt-[4cqw] rounded-[3cqw] border border-black/10 bg-white px-[4.4cqw] py-[4cqw] text-[max(15px,3.9cqw)] leading-relaxed text-ink-soft">
      두 상담사의 조언이 모두 도착하면, 이 정류장에서 함께 다음 한 걸음을
      정리해요.
    </p>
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
  const next = stops[index + 1]

  return (
    <button
      type="button"
      onClick={() => go(index + 1)}
      className="mx-[3.9cqw] mt-[5cqw] flex min-h-12 w-[calc(100%-7.8cqw)] cursor-pointer items-center justify-between gap-[2cqw] rounded-[2.6cqw] border border-black/12 bg-white px-[4cqw] py-[2.6cqw] text-left text-[max(15px,3.9cqw)] font-bold text-ink transition-colors hover:border-route hover:text-route"
    >
      <span>
        <span className="block text-[max(12px,3cqw)] font-normal text-ink-soft">
          다음 정류장
        </span>
        {next.name}
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-[1.2em] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  )
}

/** 정류장 한 칸: 넘치면 그 안에서만 세로로 스크롤합니다. / One stop; overflow scrolls inside it. */
const Stop = ({ index, children }: { index: number; children: ReactNode }) => {
  return (
    <section
      aria-label={stops[index].name}
      tabIndex={0}
      className="h-full w-full shrink-0 snap-start snap-always overflow-y-auto overscroll-y-contain pt-[4cqw] pb-[5cqw] focus-visible:outline-offset-[-3px]"
    >
      {children}
    </section>
  )
}

/** 노선도로 네 정류장을 오가며, 라이트박스는 화면 한 장을 넘지 않습니다. / Four stops on one route; the lightbox never outgrows one screen. */
export const DebateArena = () => {
  const deck = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)

  const go = (to: number) => {
    const element = deck.current
    element?.scrollTo({ left: to * element.clientWidth, behavior: 'smooth' })
  }

  const track = () => {
    const element = deck.current

    if (!element) {
      return
    }
    setCurrent(Math.round(element.scrollLeft / element.clientWidth))
  }

  return (
    <main
      aria-label="두 상담사의 조언"
      className="lightbox mt-[3.8cqw] flex min-h-0 flex-col pt-[4.4cqw]"
    >
      <StopRoute current={current} onSelect={go} />
      <div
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
