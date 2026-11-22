import { useDebateStore } from './debate-context'
import { CitationMarks } from './CitationPanel'
import { CounselorFigure, counselorName } from './Counselor'

/** 루트가 승인한 정리만, 두 상담사가 함께 건네는 '다음 한 걸음'으로 보여줍니다. / The approved takeaway, handed over by both. */
export const Verdict = () => {
  const result = useDebateStore((state) => state.view.result)

  if (!result) {
    return null
  }
  const winnerIndex = { A: 0, B: 1 }[result.verdict.winner]
  const argument =
    result.findings[winnerIndex].arguments[result.verdict.decisiveArgument - 1]

  return (
    <section
      aria-labelledby="verdict-title"
      className="arrive mx-[3.9cqw] mt-[12cqw]"
    >
      <div
        aria-hidden="true"
        className="relative z-10 -mb-[3cqw] flex justify-center gap-[1cqw]"
      >
        <CounselorFigure side="A" className="block size-[20cqw]" />
        <CounselorFigure side="B" className="block size-[20cqw]" />
      </div>
      <div className="rounded-[3cqw] bg-white px-[5cqw] pt-[6cqw] pb-[5cqw] shadow-[0_0_0_2px_var(--color-amber)]">
        <h2
          id="verdict-title"
          className="text-center text-[max(22px,6.2cqw)] leading-tight font-extrabold tracking-[-0.02em] text-ink"
        >
          다음 한 걸음
        </h2>
        <p className="mt-[3cqw] text-[max(17px,4.6cqw)] leading-[1.45] font-extrabold text-balance text-ink">
          {result.winningStance}
        </p>
        <p className="mt-[1.4cqw] text-[max(13px,3.1cqw)] text-ink-soft">
          두 상담사가 함께 건네는, 먼저 생각해볼 방향이에요.
        </p>
        <div className="mt-[4cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-[max(13px,3.1cqw)] font-bold text-ink-soft">
            먼저 생각해볼 제안
          </p>
          <blockquote className="mt-[1.4cqw] text-[max(16px,4.3cqw)] leading-[1.6] font-bold text-ink">
            “{result.decisivePoint}”
            <CitationMarks sourceIds={argument.sourceIds} />
          </blockquote>
          <p className="mt-[3cqw] text-[max(13px,3.1cqw)] font-bold text-ink-soft">
            함께 기억하면 좋을 다른 조언
          </p>
          <p className="mt-[1.4cqw] text-[max(15px,3.9cqw)] leading-[1.65] text-ink">
            {result.opposingPoint}
          </p>
        </div>
        <div className="mt-[4cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-[max(13px,3.1cqw)] font-bold text-ink-soft">
            두 조언을 함께 읽으면
          </p>
          <p className="mt-[1.4cqw] text-[max(15px,3.9cqw)] leading-[1.75] whitespace-pre-wrap text-ink">
            {result.verdict.explanation}
          </p>
        </div>
        <div className="mt-[4cqw] grid gap-[3cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-[max(15px,3.9cqw)] leading-[1.7] text-ink">
            <strong className="mb-[1cqw] block text-[max(13px,3.1cqw)] text-tag-a">
              {counselorName.A}이 건네는 말
            </strong>
            {result.verdict.summaryA}
          </p>
          <p className="text-[max(15px,3.9cqw)] leading-[1.7] text-ink">
            <strong className="mb-[1cqw] block text-[max(13px,3.1cqw)] text-tag-b">
              {counselorName.B}이 건네는 말
            </strong>
            {result.verdict.summaryB}
          </p>
        </div>
        <aside className="mt-[4cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-[max(13px,3.1cqw)] font-bold text-ink-soft">
            조금 더 알아가면 좋을 점
          </p>
          <p className="mt-[1.4cqw] text-[max(15px,3.9cqw)] leading-[1.7] text-ink">
            {result.verdict.limitations}
          </p>
        </aside>
      </div>
    </section>
  )
}
