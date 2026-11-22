import { useEffect, useRef, useState } from 'react'
import type { Side } from '../../../workers/agents/contracts'
import { useDebateStore } from './debate-context'
import { CitationMarks } from './CitationPanel'

/** 화면에 충분히 머문 쪽지를 읽은 것으로 봅니다. / Marks a note read once it has stayed in view. */
const useRead = () => {
  const ref = useRef<HTMLLIElement>(null)
  const [read, setRead] = useState(false)
  useEffect(() => {
    const element = ref.current

    if (!element || read) {
      return
    }
    const timers = new Set<number>()
    const observer = new IntersectionObserver(
      ([entry]) => {
        timers.forEach((timer) => window.clearTimeout(timer))
        timers.clear()

        if (!entry.isIntersecting) {
          return
        }
        timers.add(window.setTimeout(() => setRead(true), 2400))
      },
      { threshold: 0.75 },
    )
    observer.observe(element)

    return () => {
      observer.disconnect()
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [read])

  return { ref, read }
}

/** 조언 하나가 쪽지로 도착합니다. / One piece of advice arrives as a note. */
export const ArgumentCard = ({
  side,
  index,
}: {
  side: Side
  index: number
}) => {
  const argument = useDebateStore(
    (state) => state.view.findings[side]?.arguments[index],
  )
  const { ref, read } = useRead()

  if (!argument) {
    return null
  }
  const words = argument.point.split(' ')

  return (
    <li
      ref={ref}
      data-fresh={!read}
      className="advice-note grid snap-start grid-cols-[7.9cqw_1fr] content-start gap-[3cqw] rounded-[2.4cqw] px-[2.6cqw] py-[3.6cqw]"
    >
      <span
        aria-hidden="true"
        className="flex size-[7.9cqw] min-h-8 min-w-8 items-center justify-center rounded-full bg-numeral text-[max(15px,4cqw)] font-extrabold text-white"
      >
        {index + 1}
      </span>
      <div className="pt-[0.6cqw]">
        <h3 className="text-[max(15px,4.1cqw)] leading-[1.5] font-normal text-ink">
          <span className="sr-only">{index + 1}번째 조언: </span>
          {words.slice(0, -1).join(' ')}{' '}
          <span className="whitespace-nowrap">
            {words.at(-1)}
            <CitationMarks sourceIds={argument.sourceIds} />
          </span>
        </h3>
        <p className="mt-[1.2cqw] text-[max(14px,3.4cqw)] leading-[1.65] whitespace-pre-wrap text-ink-soft">
          {argument.reasoning}
        </p>
        {!read && <span className="sr-only">새로 도착한 조언</span>}
      </div>
    </li>
  )
}
