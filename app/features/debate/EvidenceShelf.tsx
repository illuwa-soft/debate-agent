import { useDebateStore } from './debate-context'
import { sourceDomain } from './debate-view'

/** 참고 자료를 같은 크기의 칸으로 모읍니다. / Collects sources as equal cells. */
export const EvidenceShelf = () => {
  const sources = useDebateStore((state) => state.view.sources)
  const openSource = useDebateStore((state) => state.openSource)

  if (!sources.length) {
    return null
  }

  return (
    <section aria-label="참고한 자료" className="mx-[3.9cqw] mt-[4.8cqw]">
      <h2 className="text-[max(13px,3.1cqw)] font-bold text-ink">
        참고한 자료 {sources.length}개
      </h2>
      <ul className="mt-[2cqw] grid grid-cols-2 gap-[1.6cqw]">
        {sources.map((source) => (
          <li key={source.id}>
            <button
              type="button"
              onClick={() => openSource(source.id)}
              aria-haspopup="dialog"
              className="flex min-h-11 w-full cursor-pointer items-center gap-[1.6cqw] rounded-[1.6cqw] bg-black/[0.04] px-[2.6cqw] py-[2cqw] text-left text-[max(13px,3.2cqw)] text-ink transition-colors hover:bg-route hover:text-white"
            >
              <span className="font-bold">[{source.number}]</span>
              <span className="min-w-0 truncate">
                {sourceDomain(source.url)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
