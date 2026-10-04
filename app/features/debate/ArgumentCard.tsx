import type { Side } from '../../../workers/agents/contracts'
import { useDebateStore } from './debate-context'
import { CitationMarks } from './CitationPanel'

/** 논거와 인용을 직접 구독합니다. / Selects an argument by identity, without drilling data or actions. */
export function ArgumentCard({ side, index }: { side: Side; index: number }) {
  const argument = useDebateStore(
    (state) => state.view.findings[side]?.arguments[index],
  )

  if (!argument) return null

  return (
    <li className="grid grid-cols-[24px_1fr] gap-3">
      <span className="pt-1 font-mono text-xs text-neutral-500">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div>
        <h3 className="text-base leading-relaxed font-bold">
          {argument.point}
          <CitationMarks sourceIds={argument.sourceIds} />
        </h3>
        <p className="mt-3 whitespace-pre-wrap text-base leading-[1.8] text-neutral-600">
          {argument.reasoning}
        </p>
      </div>
    </li>
  )
}
