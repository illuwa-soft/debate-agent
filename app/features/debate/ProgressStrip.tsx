import { useEffect, useState } from 'react'
import { useDebateStore } from './debate-context'

/** 실제 대기 시간을 보여줍니다. / Shows elapsed time instead of fabricated percentages. */
export const Elapsed = () => {
  const startedAt = useDebateStore((state) => state.startedAt)
  const running = useDebateStore((state) => state.busy)
  const [now, setNow] = useState(0)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const first = window.setTimeout(tick, 0)

    if (!running) {
      return () => window.clearTimeout(first)
    }
    const timer = window.setInterval(tick, 1000)

    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [running])

  if (!startedAt) {
    return <span aria-label="상담 전">--:--</span>
  }
  const seconds = Math.max(
    0,
    Math.floor(((now || startedAt) - startedAt) / 1000),
  )

  return (
    <span aria-label={`경과 ${seconds}초`}>
      {String(Math.floor(seconds / 60)).padStart(2, '0')}:
      {String(seconds % 60).padStart(2, '0')}
    </span>
  )
}

const Check = () => {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[60%]"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}

export type StopId = 'topic' | 'A' | 'B' | 'step'

/** 라이트박스 안의 네 정류장입니다. / The four stops inside the lightbox. */
export const stops: { id: StopId; label: string; name: string }[] = [
  { id: 'topic', label: '고민', name: '나의 고민' },
  { id: 'A', label: '카피바라', name: '카피바라 선생' },
  { id: 'B', label: '수달', name: '수달 선생' },
  { id: 'step', label: '한 걸음', name: '다음 한 걸음' },
]

/** 정류장마다 실제 도착 여부만 표시합니다. / Each stop shows only real arrival state. */
const useStopStates = () => {
  const busy = useDebateStore((state) => state.busy)
  const phase = useDebateStore((state) => state.board.phase)
  const arrivedA = useDebateStore((state) => Boolean(state.view.findings.A))
  const arrivedB = useDebateStore((state) => Boolean(state.view.findings.B))
  const resolved = useDebateStore((state) => Boolean(state.view.result))
  const closing = ['judging', 'validation'].includes(phase)

  return {
    topic: { done: true, active: false },
    A: { done: arrivedA, active: busy && !arrivedA },
    B: { done: arrivedB, active: busy && !arrivedB },
    step: { done: resolved, active: busy && closing },
  }
}

/** 노선도가 곧 정류장 탭입니다: 실선은 도착, 점선은 아직. / The route map is the stop switcher: solid legs arrived, dashed pending. */
export const StopRoute = ({
  current,
  onSelect,
}: {
  current: number
  onSelect: (index: number) => void
}) => {
  const states = useStopStates()

  return (
    <ol
      aria-label="정류장"
      className="mx-[5cqw] grid grid-cols-[auto_1fr_auto_1fr_auto_1fr_auto] items-start"
    >
      {stops.map((entry, index) => {
        const { done, active } = states[entry.id]
        const state = (done && 'done') || (active && 'active') || 'pending'

        return (
          <li key={entry.id} className="contents">
            {index > 0 && (
              <span
                aria-hidden="true"
                data-done={done || active}
                className="route-leg mx-[1cqw] mt-[3.4cqw]"
              />
            )}
            <button
              type="button"
              onClick={() => onSelect(index)}
              aria-current={index === current && 'location'}
              aria-label={`${entry.name}${(done && ', 도착') || ''}`}
              data-side={entry.id}
              className="group flex min-h-11 w-[14cqw] cursor-pointer flex-col items-center gap-[1.4cqw] text-route data-[side=A]:text-tag-a data-[side=B]:text-tag-b"
            >
              <span
                data-state={state}
                className="flex size-[6.8cqw] items-center justify-center rounded-full border-[0.45cqw] border-dashed border-route-soft transition-transform group-aria-[current=location]:scale-115 data-[state=active]:border-solid data-[state=active]:border-current data-[state=done]:border-solid data-[state=done]:border-current data-[state=done]:bg-current"
              >
                {done && (
                  <span className="flex size-full items-center justify-center text-white">
                    <Check />
                  </span>
                )}
                {active && !done && (
                  <span className="size-[2.2cqw] animate-pulse rounded-full bg-current" />
                )}
              </span>
              <span className="text-[max(12px,3.6cqw)] leading-none whitespace-nowrap text-ink-soft decoration-2 underline-offset-[0.35em] group-hover:text-ink group-aria-[current=location]:font-extrabold group-aria-[current=location]:text-ink group-aria-[current=location]:underline">
                {entry.label}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
