import { useDebateStore } from './debate-context'
import { useTranslation } from 'react-i18next'
import { CitationMarks } from './CitationPanel'
import { CounselorFigure, counselorName } from './Counselor'

/** 루트가 승인한 정리만, 두 상담사가 함께 건네는 '다음 한 걸음'으로 보여줍니다. / The approved takeaway, handed over by both. */
export const Verdict = () => {
  const { t } = useTranslation()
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
      className="arrive mx-inset mt-[2cqw]"
    >
      <div
        aria-hidden="true"
        className="relative z-10 -mb-[3cqw] flex justify-center gap-[1cqw]"
      >
        <CounselorFigure side="A" className="block size-[20cqw]" />
        <CounselorFigure side="B" className="block size-[20cqw]" />
      </div>
      <div className="rounded-panel bg-white px-[5cqw] pt-[6cqw] pb-[5cqw] shadow-[0_0_0_2px_var(--color-amber)]">
        <h2
          id="verdict-title"
          className="text-center text-[max(22px,6.2cqw)] leading-tight font-extrabold tracking-[-0.02em] text-ink"
        >
          {t('takeaway.title')}
        </h2>
        <p className="mt-[3cqw] text-[max(17px,4.6cqw)] leading-[1.45] font-extrabold text-balance text-ink">
          {result.winningStance}
        </p>
        <p className="mt-[1.4cqw] text-label text-ink-soft">
          {t('takeaway.introduction')}
        </p>
        <div className="mt-[4cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-label font-bold text-ink-soft">
            {t('takeaway.suggestion')}
          </p>
          <blockquote className="mt-[1.4cqw] text-[max(16px,4.3cqw)] leading-[1.6] font-bold text-ink">
            {t('takeaway.quote', { point: result.decisivePoint })}
            <CitationMarks sourceIds={argument.sourceIds} />
          </blockquote>
          <p className="mt-[3cqw] text-label font-bold text-ink-soft">
            {t('takeaway.other')}
          </p>
          <p className="mt-[1.4cqw] text-reading leading-[1.65] text-ink">
            {result.opposingPoint}
          </p>
        </div>
        <div className="mt-[4cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-label font-bold text-ink-soft">
            {t('takeaway.together')}
          </p>
          <p className="mt-[1.4cqw] text-reading leading-[1.75] whitespace-pre-wrap text-ink">
            {result.verdict.explanation}
          </p>
        </div>
        <div className="mt-[4cqw] grid gap-[3cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-reading leading-[1.7] text-ink">
            <strong
              data-side="A"
              className="mb-[1cqw] block text-label text-side-tag"
            >
              {t('takeaway.from', { name: t(counselorName.A) })}
            </strong>
            {result.verdict.summaryA}
          </p>
          <p className="text-reading leading-[1.7] text-ink">
            <strong
              data-side="B"
              className="mb-[1cqw] block text-label text-side-tag"
            >
              {t('takeaway.from', { name: t(counselorName.B) })}
            </strong>
            {result.verdict.summaryB}
          </p>
        </div>
        <aside className="mt-[4cqw] border-t border-black/10 pt-[4cqw]">
          <p className="text-label font-bold text-ink-soft">
            {t('takeaway.limitations')}
          </p>
          <p className="mt-[1.4cqw] text-reading leading-[1.7] text-ink">
            {result.verdict.limitations}
          </p>
        </aside>
      </div>
    </section>
  )
}
