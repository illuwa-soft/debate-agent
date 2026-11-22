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

/** 고민에서 정리까지 네 정류장을 선으로 잇습니다. / Four stops joined by solid (done) or dashed (pending) legs. */
export const ProgressStrip = () => {
  const phase = useDebateStore((state) => state.board.phase)
  const hasPlan = useDebateStore((state) => Boolean(state.view.plan))
  const evidenceCount = useDebateStore((state) => state.view.evidence.length)
  const hasBoth = useDebateStore((state) =>
    Boolean(state.view.findings.A && state.view.findings.B),
  )
  const searched = useDebateStore((state) =>
    ['research', 'judging', 'validation', 'complete'].includes(
      state.board.phase,
    ),
  )
  const steps = [
    { label: '고민', active: phase === 'planning', done: hasPlan },
    {
      label: '근거',
      active: phase === 'search',
      done: evidenceCount > 0 || searched,
    },
    { label: '조언', active: phase === 'research', done: hasBoth },
    {
      label: '정리',
      active: ['judging', 'validation'].includes(phase),
      done: phase === 'complete',
    },
  ]

  return (
    <ol
      aria-label="상담 진행"
      className="mx-[8.6cqw] grid grid-cols-[auto_1fr_auto_1fr_auto_1fr_auto] items-start"
    >
      {steps.map((step, index) => (
        <li
          key={step.label}
          aria-current={step.active && 'step'}
          className="contents"
        >
          {index > 0 && (
            <span
              aria-hidden="true"
              data-done={step.done || step.active}
              className="route-leg mx-[1.4cqw] mt-[3.4cqw]"
            />
          )}
          <span className="flex w-[11cqw] flex-col items-center gap-[1.4cqw]">
            <span
              data-state={
                (step.done && 'done') || (step.active && 'active') || 'pending'
              }
              className="flex size-[6.8cqw] items-center justify-center rounded-full border-[0.45cqw] border-dashed border-route-soft text-white data-[state=active]:border-solid data-[state=active]:border-route data-[state=done]:border-solid data-[state=done]:border-route data-[state=done]:bg-route"
            >
              {step.done && <Check />}
              {step.active && !step.done && (
                <span className="size-[2.2cqw] animate-pulse rounded-full bg-route" />
              )}
            </span>
            <span
              data-state={
                (step.done && 'done') || (step.active && 'active') || 'pending'
              }
              className="text-[3.8cqw] leading-none text-ink-soft data-[state=active]:font-extrabold data-[state=active]:text-route data-[state=done]:text-route"
            >
              {step.label}
              {step.done && <span className="sr-only"> 완료</span>}
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}
