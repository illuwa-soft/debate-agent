import { useDebateStore } from './debate-context'
import { phaseCopy } from './debate-copy'

/** 실행 로그 대신 질문별 최신 이해 상태를 보여줍니다. / Presents research notes rather than an execution log. */
function ResearchNotes() {
  const entries = useDebateStore((state) => state.view.moderator.entries)
  const notes = [
    ...new Map(
      entries.flatMap((entry) =>
        entry.details.map((detail) => [detail.query, detail] as const),
      ),
    ).values(),
  ].slice(-3)

  if (!notes.length) return null

  return (
    <div className="mt-5 border-t border-neutral-300 pt-4">
      <h3 className="mb-3 text-xs font-bold">함께 살펴보는 질문</h3>
      <ul
        aria-label="상담 참고 메모"
        className="max-h-64 space-y-4 overflow-y-auto overscroll-contain pr-2"
      >
        {notes.map((note) => (
          <li key={note.query} className="border-l-2 border-neutral-300 pl-3">
            <p className="text-sm leading-relaxed">{note.query}</p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500">
              {note.message}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 판정에 실제로 전달된 논거만 보여줍니다. / Shows submitted comparison targets, not an invented thinking trace. */
function JudgmentScope() {
  const findings = useDebateStore((state) => state.view.findings)
  const judging = useDebateStore((state) => state.board.phase === 'judging')

  if (!judging || !findings.A || !findings.B) return null

  return (
    <div className="mt-5 border-t border-neutral-300 pt-4">
      <p className="mb-3 text-xs font-bold">두 조언에서 함께 생각해볼 점</p>
      <div className="grid gap-5 sm:grid-cols-2">
        {(['A', 'B'] as const).map((side) => (
          <div key={side}>
            <p className="mb-2 font-mono text-xs font-bold">상담사 {side}</p>
            <ol className="list-inside list-decimal space-y-2 text-sm leading-relaxed text-neutral-600">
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

/** 공개 진행 메모와 실시간 업무 데이터를 함께 구독합니다. / Combines public narration with observed operations. */
export function Moderator() {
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
  let note = work.note

  if (phase === 'judging' && judgeFocus) note = judgeFocus

  return (
    <section
      aria-label="함께 생각하는 시간"
      className="mb-8 border border-neutral-300 bg-neutral-100 p-5 sm:p-6"
    >
      <header className="grid gap-3 sm:grid-cols-[160px_1fr] sm:gap-8">
        <span className="font-mono text-xs font-bold tracking-wider">
          COUNSELING NOTE
          <span className="mt-1 block text-neutral-500">함께 생각해요</span>
        </span>
        <p className="text-base leading-relaxed" role="status">
          {phaseCopy[phase].message}
        </p>
      </header>
      {note && !result && phase !== 'error' && (
        <div className="mt-5 border-l-2 border-neutral-950 bg-[var(--paper)] px-4 py-3">
          <p className="mb-2 text-xs font-bold text-neutral-500">
            함께 짚어볼게요
          </p>
          <p className="whitespace-pre-wrap text-base leading-relaxed">
            {note}
            {work.streaming && (
              <span
                aria-hidden="true"
                className="ml-1 inline-block h-4 w-1 animate-pulse bg-neutral-950"
              />
            )}
          </p>
        </div>
      )}
      <JudgmentScope />
      <ResearchNotes />
    </section>
  )
}
