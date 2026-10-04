import { useEffect, useState } from 'react'
import { useDebateStore } from './debate-context'
import { phaseCopy } from './debate-copy'

/** 실제 대기 시간을 보여줍니다. / Shows elapsed time instead of fabricated percentages. */
function Elapsed() {
  const startedAt = useDebateStore((state) => state.startedAt)
  const running = useDebateStore((state) => state.busy)
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)

    return () => window.clearInterval(timer)
  }, [running])

  if (!startedAt) return <span>READY WHEN YOU ARE</span>
  const seconds = Math.max(
    0,
    Math.floor(((now || startedAt) - startedAt) / 1000),
  )

  return (
    <span aria-label={`경과 ${seconds}초`}>
      {String(Math.floor(seconds / 60)).padStart(2, '0')}:
      {String(seconds % 60).padStart(2, '0')} ELAPSED
    </span>
  )
}

/** 실제 단계별 완료를 구분합니다. / Distinguishes observed milestones from assumed progress. */
export function ProgressStrip() {
  const phase = useDebateStore((state) => state.board.phase)
  const hasPlan = useDebateStore((state) => Boolean(state.view.plan))
  const evidenceCount = useDebateStore((state) => state.view.evidence.length)
  const hasBoth = useDebateStore((state) =>
    Boolean(state.view.findings.A && state.view.findings.B),
  )
  const live = useDebateStore((state) => state.busy && !state.view.result)
  const steps = [
    { label: '고민', active: phase === 'planning', done: hasPlan },
    { label: '근거', active: phase === 'search', done: evidenceCount > 0 },
    { label: '조언', active: phase === 'research', done: hasBoth },
    {
      label: '정리',
      active: ['judging', 'validation'].includes(phase),
      done: phase === 'complete',
    },
  ]

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-4">
      <p className="flex items-center gap-2 text-xs font-bold">
        <span
          aria-hidden="true"
          className="size-2 bg-neutral-950 data-[live=true]:animate-pulse data-[live=true]:bg-[var(--accent)]"
          data-live={live}
        />
        {phaseCopy[phase].label}
      </p>
      <ol
        className="flex items-center gap-3 text-xs text-neutral-500"
        aria-label="상담 진행"
      >
        {steps.map((step, index) => (
          <li
            key={step.label}
            aria-current={step.active && 'step'}
            data-active={step.active}
            className="flex items-center gap-2 data-[active=true]:font-bold data-[active=true]:text-neutral-950"
          >
            <span className="font-mono" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            {step.label}
            {step.done && <span aria-label="완료">✓</span>}
          </li>
        ))}
      </ol>
      <span className="font-mono text-xs text-neutral-500">
        <Elapsed />
      </span>
    </div>
  )
}
