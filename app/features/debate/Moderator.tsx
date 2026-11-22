import { counselorName } from './Counselor'
import { useDebateStore } from './debate-context'
import { phaseCopy } from './debate-copy'

/** 실행 로그 대신 질문별 최신 이해 상태를 보여줍니다. / Presents research notes rather than an execution log. */
const ResearchNotes = () => {
  const entries = useDebateStore((state) => state.view.moderator.entries)
  const notes = [
    ...new Map(
      entries.flatMap((entry) =>
        entry.details.map((detail) => [detail.query, detail] as const),
      ),
    ).values(),
  ].slice(-3)

  if (!notes.length) {
    return null
  }

  return (
    <div className="mt-[3.4cqw] border-t border-black/10 pt-[3cqw]">
      <h3 className="text-[max(13px,3.1cqw)] font-bold text-ink">
        함께 살펴보는 질문
      </h3>
      <ul
        aria-label="상담 참고 메모"
        className="mt-[2cqw] grid max-h-64 gap-[2.6cqw] overflow-y-auto overscroll-contain pr-2"
      >
        {notes.map((note) => (
          <li key={note.query}>
            <p className="text-[max(14px,3.4cqw)] leading-relaxed text-ink">
              {note.query}
            </p>
            <p className="mt-[0.6cqw] text-[max(13px,3.1cqw)] leading-relaxed text-ink-soft">
              {note.message}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 판정에 실제로 전달된 논거만 보여줍니다. / Shows submitted comparison targets, not an invented thinking trace. */
const JudgmentScope = () => {
  const findings = useDebateStore((state) => state.view.findings)
  const judging = useDebateStore((state) => state.board.phase === 'judging')

  if (!judging || !findings.A || !findings.B) {
    return null
  }

  return (
    <div className="mt-[3.4cqw] border-t border-black/10 pt-[3cqw]">
      <p className="text-[max(13px,3.1cqw)] font-bold text-ink">
        두 조언에서 함께 생각해볼 점
      </p>
      <div className="mt-[2cqw] grid gap-[3cqw] sm:grid-cols-2">
        {(['A', 'B'] as const).map((side) => (
          <div key={side}>
            <p
              data-side={side}
              className="text-[max(13px,3.1cqw)] font-extrabold text-tag-a data-[side=B]:text-tag-b"
            >
              {counselorName[side]}
            </p>
            <ol className="mt-[1cqw] list-inside list-decimal space-y-[1cqw] text-[max(14px,3.4cqw)] leading-relaxed text-ink-soft">
              {findings[side]?.arguments.map((argument, index) => (
                <li key={index}>{argument.point}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  )
}

/** 정류장 안내 방송처럼 지금 단계를 알려줍니다. / Announces the current stage like a stop announcement. */
export const Moderator = () => {
  const phase = useDebateStore((state) => state.board.phase)
  const work = useDebateStore((state) => state.view.moderator)
  const result = useDebateStore((state) => state.view.result)
  const judgeFocus = useDebateStore(
    (state) =>
      state.view.events
        .filter(
          (entry) =>
            entry.tool === 'prepare_debate_judgment' &&
            entry.status === 'started',
        )
        .at(-1)?.message,
  )
  const note = (phase === 'judging' && judgeFocus) || work.note

  return (
    <section
      aria-label="함께 생각하는 시간"
      className="mx-[3.9cqw] mt-[4.8cqw] rounded-[3cqw] border border-black/10 bg-white px-[4.4cqw] py-[4cqw]"
    >
      <p
        className="flex items-center gap-[2cqw] text-[max(15px,3.9cqw)] leading-relaxed font-bold text-ink"
        role="status"
      >
        <span
          aria-hidden="true"
          className="size-[2.2cqw] min-h-2 min-w-2 shrink-0 rounded-full bg-amber"
        />
        {phaseCopy[phase].message}
      </p>
      {note && !result && phase !== 'error' && (
        <p className="mt-[2.6cqw] text-[max(14px,3.6cqw)] leading-[1.7] whitespace-pre-wrap text-ink-soft">
          {note}
          {work.streaming && (
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-[1em] w-[0.2em] animate-pulse bg-amber align-[-0.15em]"
            />
          )}
        </p>
      )}
      <JudgmentScope />
      <ResearchNotes />
    </section>
  )
}
