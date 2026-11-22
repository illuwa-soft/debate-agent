import type { Side } from '../../../workers/agents/contracts'
import { useDebateStore } from './debate-context'
import { ArgumentCard } from './ArgumentCard'
import { AdvocateProgress } from './AdvocateProgress'
import { CounselorFigure, CounselorTag, counselorName } from './Counselor'

/** 상담사마다 하나의 패널: 그림, 이름표, 관점, 조언 쪽지. / One panel per counselor. */
export const AdvocateCard = ({ side }: { side: Side }) => {
  const stance = useDebateStore(
    (state) => state.view.plan?.stances[{ A: 0, B: 1 }[side]],
  )
  const finding = useDebateStore((state) => state.view.findings[side])

  return (
    <article
      data-side={side}
      aria-label={counselorName[side]}
      className="mx-[3.9cqw] min-w-0 rounded-[3cqw] bg-panel-a pb-[3cqw] data-[side=B]:bg-panel-b"
    >
      <header className="grid grid-cols-[24cqw_1fr] items-start">
        <CounselorFigure
          side={side}
          className="-mt-[1.6cqw] -ml-[1cqw] block w-[24cqw]"
        />
        <div className="pt-[4cqw] pr-[4cqw]">
          <CounselorTag side={side} />
          <h2
            data-side={side}
            data-arrived={Boolean(finding)}
            className="mt-[2.4cqw] text-[max(17px,4.7cqw)] leading-[1.38] font-extrabold tracking-[-0.03em] text-stance-a data-[arrived=false]:sr-only data-[side=B]:text-stance-b"
          >
            {stance ?? '당신의 이야기를 기다리고 있어요'}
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
            aria-label={`${counselorName[side]}의 조언 ${finding.arguments.length}가지`}
            className="mx-[2.7cqw] mt-[2.6cqw] grid gap-[2.6cqw]"
          >
            {finding.arguments.map((_argument, index) => (
              <ArgumentCard
                key={`${side}-${index}`}
                side={side}
                index={index}
              />
            ))}
            <li className="rounded-[2.4cqw] bg-white/70 px-[4cqw] py-[3.6cqw]">
              <p className="text-[max(15px,4.1cqw)] leading-[1.6] font-bold text-ink">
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
