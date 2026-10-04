import { useDebateStore } from './debate-context'
import { CitationMarks } from './CitationPanel'

/** 루트가 승인한 판정만 표시합니다. / Renders only the root-approved verdict. */
export function Verdict() {
  const result = useDebateStore((state) => state.view.result)

  if (!result) return null
  const winnerIndex = { A: 0, B: 1 }[result.verdict.winner]
  const argument =
    result.findings[winnerIndex].arguments[result.verdict.decisiveArgument - 1]

  return (
    <section
      className="debate-reveal mt-16 border-t-2 border-neutral-950 pt-6"
      aria-labelledby="verdict-title"
    >
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h2 id="verdict-title" className="font-mono text-xs tracking-widest">
          TAKEAWAY / 함께 정리해볼게요
        </h2>
        <span className="text-xs text-neutral-500">
          정답을 고르기보다, 나에게 맞는 다음 한 걸음을.
        </span>
      </div>
      <div className="border-l-4 border-[var(--accent)] bg-neutral-100 p-6 sm:p-9">
        <div className="mb-7 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <span className="font-display text-[56px] leading-none">
            NEXT
            <span className="ml-3 align-middle font-mono text-xs tracking-wider">
              STEP
            </span>
          </span>
          <p className="text-base leading-relaxed font-bold sm:border-l sm:border-neutral-300 sm:pl-6">
            {result.winningStance}
          </p>
        </div>
        <div className="grid gap-7 border-t border-neutral-300 pt-7 lg:grid-cols-[1fr_1.7fr]">
          <div>
            <p className="mb-3 text-xs font-bold tracking-wider">
              먼저 생각해볼 제안
            </p>
            <blockquote className="text-base leading-[1.8] font-bold">
              “{result.decisivePoint}”
              <CitationMarks sourceIds={argument.sourceIds} />
            </blockquote>
            <p className="mt-5 text-xs leading-relaxed text-neutral-500">
              함께 기억하면 좋을 다른 조언
            </p>
            <p className="mt-2 text-base leading-relaxed text-neutral-600">
              {result.opposingPoint}
            </p>
          </div>
          <div>
            <p className="mb-3 text-xs font-bold tracking-wider">
              두 조언을 함께 읽으면
            </p>
            <p className="whitespace-pre-wrap text-base leading-[1.8]">
              {result.verdict.explanation}
            </p>
          </div>
        </div>
        <div className="mt-8 grid gap-6 border-t border-neutral-300 pt-6 sm:grid-cols-2">
          <p className="text-base leading-[1.8]">
            <strong className="mb-2 block text-xs">상담사 A가 건네는 말</strong>
            {result.verdict.summaryA}
          </p>
          <p className="text-base leading-[1.8]">
            <strong className="mb-2 block text-xs">상담사 B가 건네는 말</strong>
            {result.verdict.summaryB}
          </p>
        </div>
        <aside className="mt-8 border-t border-neutral-300 pt-6">
          <p className="mb-2 text-xs font-bold">조금 더 알아가면 좋을 점</p>
          <p className="text-base leading-[1.8] text-neutral-600">
            {result.verdict.limitations}
          </p>
        </aside>
      </div>
    </section>
  )
}
