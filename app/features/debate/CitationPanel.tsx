import { useEffect, useRef } from 'react'
import { sourceDomain } from './debate-view'
import { useDebateStore } from './debate-context'

/** 논거와 원문 사이의 접근 가능한 연결입니다. / Opens the source behind an explicit citation. */
export function CitationMarks({ sourceIds }: { sourceIds?: string[] }) {
  const allSources = useDebateStore((state) => state.view.sources)
  const openSource = useDebateStore((state) => state.openSource)
  const sources = allSources.filter((source) => sourceIds?.includes(source.id))

  return (
    <sup className="ml-1 inline-flex gap-0.5 align-super font-mono text-xs font-normal">
      {sources.map((source) => (
        <button
          key={source.id}
          type="button"
          onClick={() => openSource(source.id)}
          aria-label={`출처 ${source.number}: ${source.title} 보기`}
          aria-haspopup="dialog"
          className="citation-mark cursor-pointer px-1 py-1 underline decoration-neutral-400 underline-offset-4 hover:bg-neutral-950 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          [{source.number}]
        </button>
      ))}
    </sup>
  )
}

/** 같은 패널을 우측과 하단에 배치합니다. / Presents one responsive native dialog with focus restoration. */
export function CitationPanel() {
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

    if (!opened || !dialog) return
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

  if (!source) return null

  return (
    <dialog
      ref={ref}
      aria-labelledby="source-title"
      onCancel={closeSource}
      className="m-0 mt-auto ml-auto h-[80dvh] max-h-none w-full max-w-none border-0 border-t-2 border-neutral-950 bg-[var(--paper)] p-0 text-[var(--ink)] backdrop:bg-black/35 lg:mt-0 lg:h-dvh lg:w-[440px] lg:border-t-0 lg:border-l-2"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b-2 border-neutral-950 px-6 py-4">
          <span className="font-mono text-xs tracking-widest">
            THE SOURCE / 근거 노트
          </span>
          <button
            type="button"
            onClick={closeSource}
            aria-label="출처 패널 닫기"
            autoFocus
            className="flex size-11 cursor-pointer items-center justify-center border border-neutral-950 text-2xl hover:bg-neutral-950 hover:text-white"
          >
            ×
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 sm:p-8">
          <p className="mb-8 flex items-end justify-between font-mono text-xs">
            <span className="font-display text-[56px] leading-none">
              [{source.number}]
            </span>
            <span>{sourceDomain(source.url)}</span>
          </p>
          <h2
            id="source-title"
            className="text-xl leading-relaxed font-bold break-words"
          >
            {source.title}
          </h2>
          <div className="my-8 border-t border-neutral-300 pt-6">
            <p className="mb-3 text-xs font-bold tracking-widest">
              검색 자료의 발췌
            </p>
            <blockquote className="whitespace-pre-wrap break-words text-base leading-[1.8]">
              {source.excerpt}
            </blockquote>
          </div>
          <div className="border-t border-neutral-300 pt-5 text-xs leading-relaxed text-neutral-600">
            <p className="mb-2 font-bold text-neutral-950">
              어떤 질문으로 찾았나요?
            </p>
            <p>{source.query}</p>
            <p className="mt-5">
              조언에 참고한 자료예요. 원문의 맥락도 함께 살펴보세요.
            </p>
          </div>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 flex min-h-12 items-center justify-between border-2 border-neutral-950 bg-neutral-950 px-5 py-3 text-sm font-bold text-white hover:bg-neutral-700"
          >
            원문에서 확인하기 <span aria-hidden="true">↗</span>
          </a>
        </div>
        <nav
          aria-label="다른 출처 보기"
          className="flex shrink-0 flex-wrap gap-2 border-t border-neutral-300 p-5"
        >
          {sources.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-label={`출처 ${entry.number} 보기`}
              aria-pressed={entry.id === source.id}
              onClick={() => openSource(entry.id)}
              className="min-h-11 min-w-11 cursor-pointer border border-neutral-300 font-mono text-xs hover:border-neutral-950 aria-pressed:border-neutral-950 aria-pressed:bg-neutral-950 aria-pressed:text-white"
            >
              [{entry.number}]
            </button>
          ))}
        </nav>
      </div>
    </dialog>
  )
}
