import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  const argument = useDebateStore(
    (state) => state.view.findings[side]?.arguments[index],
  )
  const { ref, read } = useRead()

  if (!argument) {
    return null
  }
  const characters = Array.from(argument.point)

  return (
    <li
      ref={ref}
      data-fresh={!read}
      className="advice-note grid grid-cols-[auto_minmax(0,1fr)] content-start gap-[3cqw] rounded-note px-[2.6cqw] py-[3.6cqw]"
    >
      <span
        aria-hidden="true"
        className="flex size-[7.9cqw] min-h-8 min-w-8 items-center justify-center rounded-full bg-numeral text-[0.975rem] font-extrabold text-ink"
      >
        {index + 1}
      </span>
      <div className="pt-[0.6cqw]">
        <h3 className="text-body-lead leading-[1.5] font-normal text-ink">
          <span className="sr-only">
            {t('argument.heading', { n: index + 1 })}
          </span>
          {characters.slice(0, -1).join('')}
          <span className="whitespace-nowrap">
            {characters.at(-1)}
            <CitationMarks sourceIds={argument.sourceIds} />
          </span>
        </h3>
        <p className="mt-[1.2cqw] text-body leading-[1.65] whitespace-pre-wrap text-ink-soft">
          {argument.reasoning}
        </p>
        {!read && <span className="sr-only">{t('argument.fresh')}</span>}
      </div>
    </li>
  )
}
