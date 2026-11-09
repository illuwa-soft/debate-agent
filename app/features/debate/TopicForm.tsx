import { useDebateStore } from './debate-context'

const suggestions = [
  {
    label: '이직을 고민하고 있어요',
    text: '이직하고 싶은데 안정적인 직장을 떠나기가 두려워요.',
  },
  {
    label: '서운한 마음을 말해도 될까요?',
    text: '친구에게 서운한 마음을 솔직히 말해도 될까요? 관계가 어색해질까 걱정이에요.',
  },
  {
    label: '잠시 쉬어가도 괜찮을까요?',
    text: '쉬고 싶은데 뒤처질까 봐 마음이 조급해요. 잠시 쉬어가도 괜찮을까요?',
  },
]

/** 주제 입력과 전송 액션을 직접 구독합니다. / Selects the draft and submit action without callback drilling. */
export function TopicForm() {
  const input = useDebateStore((state) => state.input)
  const startedAt = useDebateStore((state) => state.startedAt)
  const busy = useDebateStore((state) => state.busy)
  const setInput = useDebateStore((state) => state.setInput)
  const submit = useDebateStore((state) => state.submit)

  return (
    <>
      <section
        className="grid gap-8 pt-12 pb-10 sm:pt-16 lg:grid-cols-[1.45fr_1fr] lg:items-end"
        aria-labelledby="arena-title"
      >
        <div>
          <p className="mb-5 flex items-center gap-3 font-mono text-xs tracking-[0.18em]">
            {!startedAt && (
              <span aria-hidden="true" className="size-2 bg-[var(--accent)]" />
            )}
            YOU DON’T HAVE TO FIGURE IT OUT ALONE
          </p>
          <h1
            id="arena-title"
            className="font-display text-[clamp(38px,5vw,56px)] leading-[1.15] font-black tracking-[-0.045em]"
          >
            하나의 고민.
            <br />두 가지 시선.
          </h1>
        </div>
        <div className="lg:max-w-[380px] lg:justify-self-end">
          <p className="text-base leading-[1.8] text-neutral-600">
            혼자 맴돌던 고민을 꺼내보세요.
            <br />
            서로 다른 관점을 가진 두 상담사가 당신을 위해 조언해요. 두 이야기를
            나란히 읽으며, 지금 나에게 맞는 길을 찾아보세요.
          </p>
          <p className="mt-5 flex items-center gap-3 font-mono text-xs tracking-wider">
            <span className="h-px w-8 bg-neutral-950" />
            TWO PERSPECTIVES. BOTH ON YOUR SIDE.
          </p>
        </div>
      </section>
      <section
        className="border-y-2 border-neutral-950 py-6"
        aria-label="고민 이야기하기"
      >
        <form
          onSubmit={(formEvent) => {
            formEvent.preventDefault()
            void submit()
          }}
        >
          <div className="mb-3 flex items-center justify-between gap-4">
            <label
              htmlFor="debate-topic"
              className="text-xs font-bold tracking-wide"
            >
              어떤 고민이 마음에 남아 있나요?
            </label>
            <span className="font-mono text-xs text-neutral-500">
              YOUR STORY / 01
            </span>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-0">
            <textarea
              id="debate-topic"
              name="topic"
              value={input}
              onChange={(change) => setInput(change.target.value)}
              readOnly={Boolean(startedAt)}
              maxLength={2000}
              required
              rows={3}
              placeholder={
                '예: 요즘 이직을 고민하고 있어요.\n새로운 일을 해보고 싶지만, 지금의 안정감을 놓치기가 두려워요.'
              }
              autoComplete="off"
              className="min-h-28 min-w-0 flex-1 resize-y border-2 border-neutral-300 bg-transparent px-4 py-3 text-base leading-relaxed placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none read-only:bg-neutral-100 sm:border-r-0"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex min-h-14 shrink-0 cursor-pointer items-center justify-between gap-8 border-2 border-neutral-950 bg-neutral-950 px-6 py-3 text-sm font-bold text-white transition-colors enabled:hover:border-[var(--accent)] enabled:hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-w-40"
            >
              {!startedAt && '함께 생각하기'}
              {startedAt && busy && '함께 생각하는 중'}
              {startedAt && !busy && '다른 고민 나누기'}
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        </form>
        {!startedAt && (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs">
            <span className="text-neutral-500">이런 고민도 괜찮아요</span>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.label}
                type="button"
                onClick={() => {
                  setInput(suggestion.text)
                  document.getElementById('debate-topic')?.focus()
                }}
                className="min-h-8 cursor-pointer border-b border-neutral-300 py-1 text-neutral-600 hover:border-neutral-950 hover:text-neutral-950"
              >
                {suggestion.label} <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        )}
        {startedAt && (
          <p className="mt-4 text-xs leading-relaxed text-neutral-500">
            서로 다른 관점으로, 같은 당신의 편에서 · 선택은 언제나 당신의
            몫이에요
          </p>
        )}
      </section>
    </>
  )
}

/** 오류는 작성된 논거와 함께 남깁니다. / Keeps completed arguments visible alongside a failure. */
export function DebateError() {
  const error = useDebateStore((state) => state.error)
  const quotaRetryAt = useDebateStore((state) => state.quotaRetryAt)

  if (!error) return null
  let heading = '이야기가 잠시 멈췄어요.'
  let description =
    '조언을 준비하는 중 문제가 생겼어요. 지금까지 도착한 이야기는 그대로 남겨둘게요.'

  if (quotaRetryAt) {
    heading = '이번 시간의 상담을 모두 이용했어요.'
    description =
      '최근 1시간 동안 상담 2건까지 이용할 수 있어요. 작성한 고민은 그대로 남겨둘게요.'
  }

  return (
    <div
      role="alert"
      className="mt-6 border-2 border-neutral-950 bg-neutral-100 p-5"
    >
      <p className="text-base font-bold">{heading}</p>
      <p className="mt-2 break-words text-sm leading-relaxed text-neutral-600">
        {description}
      </p>
      <p className="mt-3 text-xs text-neutral-500">
        {quotaRetryAt && (
          <>
            <time dateTime={quotaRetryAt}>
              {new Date(quotaRetryAt).toLocaleString('ko-KR')}
            </time>
            부터 다시 상담할 수 있어요.
          </>
        )}
        {!quotaRetryAt && '잠시 후 다시 이야기를 나눠주세요.'}
      </p>
    </div>
  )
}
