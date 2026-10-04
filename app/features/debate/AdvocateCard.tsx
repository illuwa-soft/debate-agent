import type { Side } from '../../../workers/agents/contracts'
import { useDebateStore } from './debate-context'
import { ArgumentCard } from './ArgumentCard'
import { AdvocateProgress } from './AdvocateProgress'
import { advocateProgress } from './advocate-progress'

/** 대변인은 자신에게 필요한 스냅샷만 구독합니다. / Subscribes to one advocate rather than the full arena. */
export function AdvocateCard({ side }: { side: Side }) {
  const stance = useDebateStore(
    (state) => state.view.plan?.stances[{ A: 0, B: 1 }[side]],
  )
  const finding = useDebateStore((state) => state.view.findings[side])
  const advocateState = useDebateStore(
    (state) => advocateProgress(state.board, side).label,
  )

  return (
    <article
      className="speech-card min-w-0 self-start border-2 border-neutral-950 bg-[var(--paper)]"
      data-side={side}
      aria-label={`상담사 ${side}`}
    >
      <header className="px-5 py-6 sm:px-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="flex size-11 items-center justify-center border-2 border-neutral-950 font-display text-xl data-[side=B]:bg-neutral-950 data-[side=B]:text-white"
              data-side={side}
            >
              {side}
            </span>
            <span className="font-mono text-xs tracking-widest">
              상담사 {side}
            </span>
          </div>
          <span className="pt-3 text-xs text-neutral-500">{advocateState}</span>
        </div>
        <h2 className="text-base leading-relaxed font-bold">
          {stance ?? '당신의 이야기를 기다리고 있어요'}
        </h2>
      </header>
      <AdvocateProgress side={side} />
      {finding && (
        <div className="debate-reveal px-5 pb-7 sm:px-7">
          <p className="mb-7 border-t border-neutral-300 pt-6 text-base leading-[1.8] text-neutral-600">
            {finding.opening}
          </p>
          <ol className="space-y-7">
            {finding.arguments.map((_argument, index) => (
              <ArgumentCard
                key={`${side}-${index}`}
                side={side}
                index={index}
              />
            ))}
          </ol>
          <p className="mt-7 border-t border-neutral-300 pt-6 text-base leading-[1.8]">
            {finding.closing}
          </p>
        </div>
      )}
    </article>
  )
}
