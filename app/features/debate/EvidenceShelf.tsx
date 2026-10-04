import { useDebateStore } from './debate-context'
import { sourceDomain } from './debate-view'

/** 검색 출처 목록이 직접 패널 액션을 호출합니다. / Opens sources directly from the shared evidence shelf. */
export function EvidenceShelf() {
  const sources = useDebateStore((state) => state.view.sources)
  const openSource = useDebateStore((state) => state.openSource)

  if (!sources.length) return null

  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-neutral-300 py-4 text-xs">
      <span className="font-mono font-bold tracking-wider">
        참고한 이야기 / {sources.length}
      </span>
      {sources.slice(0, 3).map((source) => (
        <button
          type="button"
          key={source.id}
          onClick={() => openSource(source.id)}
          className="min-h-8 cursor-pointer border-b border-neutral-400 hover:border-neutral-950"
        >
          <span className="mr-2 font-mono">[{source.number}]</span>
          {sourceDomain(source.url)} <span aria-hidden="true">↗</span>
        </button>
      ))}
      {sources.length > 3 && (
        <button
          type="button"
          onClick={() => openSource(sources[0].id)}
          className="ml-auto min-h-8 cursor-pointer font-bold underline underline-offset-4"
        >
          전체 {sources.length}개 보기 ↗
        </button>
      )}
    </div>
  )
}
