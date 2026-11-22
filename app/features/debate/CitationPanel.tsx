import { useEffect, useRef } from 'react'
import { sourceDomain } from './debate-view'
import { useDebateStore } from './debate-context'

/** 논거와 원문 사이의 접근 가능한 연결입니다. / Opens the source behind an explicit citation. */
export const CitationMarks = ({ sourceIds }: { sourceIds?: string[] }) => {
  const allSources = useDebateStore((state) => state.view.sources)
  const openSource = useDebateStore((state) => state.openSource)
  const sources = allSources.filter((source) => sourceIds?.includes(source.id))

  return (
    <sup className="ml-1 inline-flex gap-0.5 align-super text-[0.72em] font-bold">
      {sources.map((source) => (
        <button
          key={source.id}
          type="button"
          onClick={() => openSource(source.id)}
          aria-label={`출처 ${source.number}: ${source.title} 보기`}
          aria-haspopup="dialog"
          className="citation-mark cursor-pointer rounded px-1 py-0.5 text-route underline decoration-route/40 underline-offset-4 hover:bg-route hover:text-white"
        >
          [{source.number}]
        </button>
      ))}
    </sup>
  )
}

/** 같은 패널을 우측과 하단에 배치합니다. / Presents one responsive native dialog with focus restoration. */
export const CitationPanel = () => {
  const sources = useDebateStore((state) => state.view.sources)
  const runId = useDebateStore((state) => state.view.runId)
  const selection = useDebateStore((state) => state.selection)
  const openSource = useDebateStore((state) => state.openSource)
  const closeSource = useDebateStore((state) => state.closeSource)
  const source = sources.find(
    (entry) => selection?.runId === runId && entry.id === selection?.sourceId,
  )
  const ref = useRef<HTMLDialogElement>(null)
  const opened = Boolean(source)
  useEffect(() => {
    const dialog = ref.current

    if (!opened || !dialog) {
      return
    }
    const previous = document.activeElement
    dialog.showModal()

    return () => {
      dialog.close()

      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus()

        return
      }
      document.getElementById('debate-topic')?.focus()
    }
  }, [opened])

  if (!source) {
    return null
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="source-title"
      onCancel={closeSource}
      className="m-0 mt-auto ml-auto h-[80dvh] max-h-none w-full max-w-none rounded-t-2xl bg-box p-0 text-ink backdrop:bg-night/70 lg:mt-0 lg:h-dvh lg:w-[440px] lg:rounded-none"
    >
      <div className="flex h-full flex-col">
        <header className="led-board flex items-center justify-between px-5 py-3">
          <span className="led-text text-2xl leading-none">
            [{source.number}] 근거 노트
          </span>
          <button
            type="button"
            onClick={closeSource}
            aria-label="출처 패널 닫기"
            autoFocus
            className="flex size-11 cursor-pointer items-center justify-center rounded-full text-led hover:bg-white/10"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 sm:p-8">
          <p className="text-sm font-bold text-route">
            {sourceDomain(source.url)}
          </p>
          <h2
            id="source-title"
            className="mt-2 text-xl leading-relaxed font-extrabold break-words"
          >
            {source.title}
          </h2>
          <div className="taped-slip mt-8 rounded-[3px] px-5 pt-6 pb-5">
            <p className="text-xs font-bold text-ink-soft">검색 자료의 발췌</p>
            <blockquote className="mt-2 text-base leading-[1.8] break-words whitespace-pre-wrap">
              {source.excerpt}
            </blockquote>
          </div>
          <div className="mt-6 text-sm leading-relaxed text-ink-soft">
            <p className="font-bold text-ink">어떤 질문으로 찾았나요?</p>
            <p className="mt-1">{source.query}</p>
            <p className="mt-4">
              조언에 참고한 자료예요. 원문의 맥락도 함께 살펴보세요.
            </p>
          </div>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 flex min-h-12 items-center justify-between rounded-xl bg-amber px-5 py-3 text-base font-extrabold text-ink hover:bg-amber-deep"
          >
            원문에서 확인하기
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 17 17 7M8 7h9v9" />
            </svg>
          </a>
        </div>
        <nav
          aria-label="다른 출처 보기"
          className="flex shrink-0 flex-wrap gap-2 border-t border-black/10 p-5"
        >
          {sources.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-label={`출처 ${entry.number} 보기`}
              aria-pressed={entry.id === source.id}
              onClick={() => openSource(entry.id)}
              className="min-h-11 min-w-11 cursor-pointer rounded-lg bg-black/[0.05] text-sm font-bold hover:bg-black/10 aria-pressed:bg-route aria-pressed:text-white"
            >
              [{entry.number}]
            </button>
          ))}
        </nav>
      </div>
    </dialog>
  )
}
