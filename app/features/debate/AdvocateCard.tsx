import type { Side } from '../../../workers/agents/contracts'
import { useTranslation } from 'react-i18next'
import { useDebateStore } from './debate-context'
import { ArgumentCard } from './ArgumentCard'
import { AdvocateProgress } from './AdvocateProgress'
import { CounselorFigure, CounselorTag, counselorName } from './Counselor'

/** 상담사마다 하나의 패널: 그림, 이름표, 관점, 조언 쪽지. / One panel per counselor. */
export const AdvocateCard = ({ side }: { side: Side }) => {
  const { t } = useTranslation()
  const stance = useDebateStore(
    (state) => state.view.plan?.stances[{ A: 0, B: 1 }[side]],
  )
  const finding = useDebateStore((state) => state.view.findings[side])

  return (
    <article
      data-side={side}
      aria-label={t(counselorName[side])}
      className="mx-inset min-w-0 rounded-panel bg-side-panel pb-[3cqw]"
    >
      <header className="grid grid-cols-[24cqw_1fr] items-start">
        <CounselorFigure
          side={side}
          className="-mt-[1.6cqw] -ml-[1cqw] block w-[24cqw]"
        />
        <div className="pt-[4cqw] pr-[4cqw]">
          <CounselorTag side={side} />
          <h2
            data-arrived={Boolean(finding)}
            className="mt-[2.4cqw] text-[max(17px,4.7cqw)] leading-[1.38] font-extrabold tracking-[-0.03em] text-side-stance data-[arrived=false]:sr-only"
          >
            {stance ?? t('counselor.waiting')}
          </h2>
          {finding && (
            <p className="arrive mt-[1.6cqw] text-[max(14px,3.3cqw)] leading-[1.6] text-ink-soft">
              {finding.opening}
            </p>
          )}
          {!finding && <AdvocateProgress side={side} />}
        </div>
      </header>
      {finding && (
        <div className="arrive">
          <ol
            aria-label={t('counselor.adviceCount', {
              name: t(counselorName[side]),
              n: finding.arguments.length,
            })}
            className="mx-[2.7cqw] mt-[2.6cqw] grid gap-[2.6cqw]"
          >
            {finding.arguments.map((_argument, index) => (
              <ArgumentCard
                key={`${side}-${index}`}
                side={side}
                index={index}
              />
            ))}
            <li className="rounded-note bg-white/70 px-[4cqw] py-[3.6cqw]">
              <p className="text-body-lead leading-[1.6] font-bold text-ink">
                {finding.closing}
              </p>
            </li>
          </ol>
          <div className="mx-[4cqw]">
            <AdvocateProgress side={side} />
          </div>
        </div>
      )}
    </article>
  )
}
