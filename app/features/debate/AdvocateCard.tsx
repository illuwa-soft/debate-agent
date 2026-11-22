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
      <header className="grid grid-cols-[36.6cqw_1fr] items-start">
        <CounselorFigure
          side={side}
          className="-mt-[2cqw] -ml-[1.4cqw] block w-[36.6cqw]"
        />
        <div className="pt-[6.8cqw] pr-[4cqw]">
          <CounselorTag side={side} />
          <h2
            data-side={side}
            data-arrived={Boolean(finding)}
            className="mt-[3cqw] text-[max(17px,4.7cqw)] leading-[1.38] font-extrabold tracking-[-0.03em] text-stance-a data-[arrived=false]:sr-only data-[side=B]:text-stance-b"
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
            tabIndex={0}
            aria-label={`${counselorName[side]}의 조언 ${finding.arguments.length}가지, 옆으로 넘겨 읽기`}
            className="mt-[2.6cqw] grid snap-x snap-mandatory auto-cols-[100%] grid-flow-col gap-[5cqw] overflow-x-auto overscroll-x-contain scroll-px-[2.7cqw] px-[2.7cqw] pb-[1cqw] [scrollbar-width:none] focus-visible:outline-offset-[-3px]"
          >
            {finding.arguments.map((_argument, index) => (
              <ArgumentCard
                key={`${side}-${index}`}
                side={side}
                index={index}
              />
            ))}
            <li className="flex snap-start items-center rounded-[2.4cqw] bg-white/70 px-[4cqw] py-[3.6cqw]">
              <p className="text-[max(15px,4.1cqw)] leading-[1.6] font-bold text-ink">
                {finding.closing}
              </p>
            </li>
          </ol>
          <p
            aria-hidden="true"
            className="mx-[4cqw] mt-[1.6cqw] flex items-center justify-end gap-[0.4em] text-[max(12px,2.9cqw)] text-ink-soft"
          >
            옆으로 넘기면 조언 {finding.arguments.length}가지와 마무리 말이
            이어져요
            <svg
              viewBox="0 0 24 24"
              className="size-[1.1em] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </p>
          <div className="mx-[4cqw]">
            <AdvocateProgress side={side} />
          </div>
        </div>
      )}
    </article>
  )
}
