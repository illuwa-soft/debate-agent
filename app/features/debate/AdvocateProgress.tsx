import type { Side } from '../../../workers/agents/contracts'
import { counselorName } from './Counselor'
import { useDebateStore } from './debate-context'
import { CitationMarks } from './CitationPanel'
import { advocateProgress } from './advocate-progress'

const stepLabels = {
  received: '나의 관점',
  reviewing: '살펴보는 쟁점',
  submitted: '건네고 싶은 조언',
}

/** 각 패널이 자신의 작업 내역을 직접 구독합니다. / Each panel subscribes directly to its own public work. */
export const AdvocateProgress = ({ side }: { side: Side }) => {
  const view = useDebateStore((state) => state.board)
  const started = useDebateStore((state) => Boolean(state.startedAt))
  const work = advocateProgress(view, side)
  const sharedSearch = view.phase === 'search' && !work.activity
  const milestones = work.events.filter((entry) => entry.activity)
  const reviewing = work.activity?.step === 'reviewing' && !work.finding

  if (!started) {
    return null
  }

  return (
    <div
      data-side={side}
      aria-label={`${counselorName[side]}의 진행`}
      className="text-stance-a data-[side=B]:text-stance-b"
    >
      {!work.finding && (
        <>
          {work.active && (
            <span
              className="thinking-dots mt-[4cqw] flex gap-[1.6cqw]"
              aria-label={`${counselorName[side]}이 조언을 다듬는 중`}
            >
              <i className="size-[2.7cqw]" />
              <i className="size-[2.7cqw]" />
              <i className="size-[2.7cqw]" />
            </span>
          )}
          <p
            role="status"
            className="mt-[2.6cqw] text-[max(15px,4.4cqw)] leading-[1.45] text-ink"
          >
            {reviewing && (
              <>
                여기에 주목하고 있어요:
                <strong className="block font-extrabold text-current">
                  {work.activity?.focus}
                </strong>
              </>
            )}
            {!reviewing && work.message}
          </p>
          {reviewing && (work.activity?.sourceCount ?? 0) > 0 && (
            <p className="mt-[1.4cqw] text-[max(13px,3.1cqw)] text-ink-soft">
              참고 자료 {work.activity?.sourceCount}개{' '}
              <CitationMarks sourceIds={work.activity?.sourceIds} />
            </p>
          )}
          {sharedSearch && view.queries.length > 0 && (
            <div className="mt-[2.6cqw] text-[max(14px,3.4cqw)] text-ink">
              <p className="font-bold">이런 질문을 살펴볼게요</p>
              <ul className="mt-[1cqw] grid gap-[1cqw] leading-relaxed text-ink-soft">
                {view.queries.map((query) => (
                  <li key={query}>{query}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      {milestones.length > 0 && (
        <details className="mt-[2.6cqw] text-[max(13px,3.1cqw)] text-ink-soft">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-[1.4cqw] py-[2cqw] font-bold [&::-webkit-details-marker]:hidden">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-[1.1em] transition-transform [[open]>summary>&]:rotate-90"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
            조언을 다듬은 과정
          </summary>
          <ol className="grid gap-[2cqw] border-l-2 border-dashed border-current/30 pl-[3cqw]">
            {milestones.map((entry) => (
              <li key={entry.eventId} className="leading-relaxed">
                <p className="font-bold text-ink">
                  {entry.activity && stepLabels[entry.activity.step]}
                </p>
                <p className="mt-[0.6cqw]">{entry.activity?.focus}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}
