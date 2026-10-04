import type { Side } from '../../../workers/agents/contracts'
import { useDebateStore } from './debate-context'
import { CitationMarks } from './CitationPanel'
import { advocateProgress } from './advocate-progress'

const stepLabels = {
  received: '나의 관점',
  reviewing: '살펴보는 쟁점',
  submitted: '건네고 싶은 조언',
}

/** 각 버블이 자신의 작업 내역을 직접 구독합니다. / Each bubble subscribes directly to its own public work. */
export function AdvocateProgress({ side }: { side: Side }) {
  const view = useDebateStore((state) => state.board)
  const work = advocateProgress(view, side)
  const sharedSearch = view.phase === 'search' && !work.activity
  const milestones = work.events.filter((entry) => entry.activity)

  return (
    <div
      className="mx-5 mb-6 border-t border-neutral-300 pt-5 sm:mx-7"
      aria-label={`${side}의 조사 진행`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="font-mono text-xs font-bold tracking-wider">
          {side}의 시선
        </span>
        {work.active && (
          <span
            className="thinking-dots flex gap-1.5"
            aria-label={`상담사 ${side} 조언을 다듬는 중`}
          >
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      <p role="status" className="text-sm leading-relaxed text-neutral-600">
        {work.message}
      </p>
      {sharedSearch && (
        <div className="mt-4 border-l-2 border-neutral-950 pl-4">
          <p className="mb-2 text-xs font-bold">이런 질문을 살펴볼게요</p>
          <ul className="space-y-2 text-sm leading-relaxed">
            {view.queries.map((query) => (
              <li key={query}>{query}</li>
            ))}
          </ul>
        </div>
      )}
      {work.activity?.step === 'reviewing' && !work.finding && (
        <div
          className="debate-reveal mt-4 border-l-2 border-neutral-950 bg-neutral-100 p-4"
          key={work.activity.focus}
        >
          <p className="mb-2 text-xs font-bold">
            {work.active && '여기에 주목하고 있어요'}
            {!work.active && '여기에 주목했어요'}
          </p>
          <p className="text-base leading-relaxed">{work.activity.focus}</p>
          {work.activity.sourceCount > 0 && (
            <p className="mt-3 text-xs text-neutral-600">
              참고 자료 {work.activity.sourceCount}개{' '}
              <CitationMarks sourceIds={work.activity.sourceIds} />
            </p>
          )}
        </div>
      )}
      {work.activity?.step === 'received' && (
        <p className="mt-3 text-xs text-neutral-600">
          {work.activity.sourceCount > 0 && (
            <>
              함께 살펴볼 자료 {work.activity.sourceCount}개{' '}
              <CitationMarks sourceIds={work.activity.sourceIds} />
            </>
          )}
          {work.activity.sourceCount === 0 &&
            '들려주신 이야기를 바탕으로 함께 생각해볼게요.'}
        </p>
      )}
      {milestones.length > 0 && (
        <details open={!work.finding} className="mt-4 text-xs">
          <summary className="min-h-8 cursor-pointer py-2 text-neutral-500">
            조언을 다듬은 과정
          </summary>
          <ol className="mt-2 space-y-3 border-l border-neutral-300 pl-4">
            {milestones.map((entry) => (
              <li key={entry.eventId} className="leading-relaxed">
                <p className="flex flex-wrap justify-between gap-x-3 font-bold">
                  {entry.activity && stepLabels[entry.activity.step]}
                </p>
                <p className="mt-1 text-neutral-600">{entry.activity?.focus}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}
