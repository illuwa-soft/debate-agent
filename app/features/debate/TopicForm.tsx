import { useDebateStore } from './debate-context'
import { debateErrorCopy } from './debate-error-copy'
import { CounselorFigure, CounselorTag } from './Counselor'

const suggestions = [
  {
    label: '이직 고민',
    text: '이직하고 싶은데 안정적인 직장을 떠나기가 두려워요.',
  },
  {
    label: '서운한 마음',
    text: '친구에게 서운한 마음을 솔직히 말해도 될까요? 관계가 어색해질까 걱정이에요.',
  },
  {
    label: '잠시 쉬어가기',
    text: '쉬고 싶은데 뒤처질까 봐 마음이 조급해요. 잠시 쉬어가도 괜찮을까요?',
  },
]

/** 상담 전, 벤치에서 기다리는 두 상담사입니다. / Both counselors waiting before the first story. */
const WaitingPair = () => {
  return (
    <ul
      className="mt-[3.4cqw] grid grid-cols-2 gap-[3cqw]"
      aria-label="두 상담사"
    >
      {(['A', 'B'] as const).map((side) => (
        <li key={side} className="flex flex-col items-center text-center">
          <CounselorFigure side={side} className="block size-[26cqw]" />
          <CounselorTag side={side} />
          <span className="mt-[1.6cqw] text-[max(13px,3.2cqw)] leading-snug text-ink-soft">
            당신의 이야기를 기다리고 있어요
          </span>
        </li>
      ))}
    </ul>
  )
}

const LockIcon = () => {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[1.1em] shrink-0"
      fill="currentColor"
    >
      <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z" />
    </svg>
  )
}

/** 상담이 시작되면 고민은 테이프로 붙인 쪽지가 됩니다. / Once sent, the worry becomes a taped slip. */
const TopicSlip = () => {
  const topic = useDebateStore(
    (state) => state.board.plan?.topic ?? state.topic,
  )

  return (
    <section
      id="debate-topic"
      tabIndex={-1}
      aria-label="나의 고민"
      className="taped-slip mx-[8.4cqw] rounded-[3px] px-[3.8cqw] py-[4.4cqw] focus:outline-none"
    >
      <p className="text-[max(16px,5.1cqw)] leading-[1.4] text-ink">{topic}</p>
    </section>
  )
}

/** 주제 입력과 전송 액션을 직접 구독합니다. / Selects the draft and submit action without callback drilling. */
export const TopicForm = () => {
  const input = useDebateStore((state) => state.input)
  const startedAt = useDebateStore((state) => state.startedAt)
  const busy = useDebateStore((state) => state.busy)
  const setInput = useDebateStore((state) => state.setInput)
  const submit = useDebateStore((state) => state.submit)

  if (startedAt) {
    return <TopicSlip />
  }

  return (
    <section aria-labelledby="arena-title" className="px-[6cqw]">
      <h1
        id="arena-title"
        className="text-center text-[max(24px,6.6cqw)] leading-[1.3] font-extrabold tracking-[-0.02em] text-balance text-ink"
      >
        하나의 고민,
        <br />두 사람의{' '}
        <span className="bg-[linear-gradient(transparent_62%,var(--color-led)_62%)] px-[0.1em]">
          다른 시선
        </span>
      </h1>
      <WaitingPair />
      <form
        className="mt-[4.4cqw]"
        onSubmit={(formEvent) => {
          formEvent.preventDefault()
          void submit()
        }}
      >
        <label
          htmlFor="debate-topic"
          className="block text-[max(16px,4.3cqw)] font-extrabold text-ink"
        >
          어떤 고민이 마음에 남아 있나요?
        </label>
        <textarea
          id="debate-topic"
          name="topic"
          value={input}
          onChange={(change) => setInput(change.target.value)}
          maxLength={2000}
          required
          rows={3}
          placeholder={
            '예: 요즘 이직을 고민하고 있어요.\n새로운 일을 해보고 싶지만, 지금의 안정감을 놓치기가 두려워요.'
          }
          autoComplete="off"
          className="mt-[2.4cqw] block min-h-24 w-full resize-y rounded-[2.4cqw] border border-black/15 bg-white px-[3.4cqw] py-[2.8cqw] text-[max(16px,3.9cqw)] leading-relaxed text-ink placeholder:text-ink-soft focus:border-route focus:outline-none"
        />
        <p className="mt-[2cqw] flex items-center justify-between gap-3 text-[max(13px,3.1cqw)] text-ink-soft">
          <span className="flex items-center gap-[0.4em]">
            <LockIcon />
            익명으로, 한 시간에 두 번까지
          </span>
          <span aria-hidden="true">{input.length}/2000</span>
        </p>
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="mt-[3.4cqw] flex min-h-13 w-full cursor-pointer items-center justify-center gap-[0.5em] rounded-[2.6cqw] bg-amber py-[3.2cqw] text-[max(17px,4.4cqw)] font-extrabold text-ink transition-colors enabled:hover:bg-amber-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          두 사람에게 털어놓기
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-[1.1em]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
      <div className="mt-[4.4cqw]">
        <p className="text-[max(13px,3.1cqw)] text-ink-soft">
          이런 고민도 괜찮아요
        </p>
        <div className="mt-[2cqw] flex flex-wrap gap-[2cqw]">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              onClick={() => {
                setInput(suggestion.text)
                document.getElementById('debate-topic')?.focus()
              }}
              className="min-h-11 cursor-pointer rounded-full border border-black/12 bg-white px-[3.6cqw] text-[max(14px,3.4cqw)] text-ink transition-colors hover:border-route hover:text-route"
            >
              {suggestion.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

/** 오류는 작성된 논거와 함께 남깁니다. / Keeps completed arguments visible alongside a failure. */
export const DebateError = () => {
  const error = useDebateStore((state) => state.error)
  const quotaRetryAt = useDebateStore((state) => state.quotaRetryAt)

  if (!error) {
    return null
  }
  const { heading, description, retry } = debateErrorCopy(error, quotaRetryAt)

  return (
    <div
      role="alert"
      className="mx-[3.9cqw] mt-[5cqw] rounded-[3cqw] border-2 border-alert bg-white px-[4.4cqw] py-[4cqw]"
    >
      <p className="text-[max(16px,4.3cqw)] font-extrabold text-alert">
        {heading}
      </p>
      <p className="mt-[1.6cqw] text-[max(14px,3.6cqw)] leading-relaxed break-words text-ink">
        {description}
      </p>
      {retry && (
        <p className="mt-[1.6cqw] text-[max(13px,3.1cqw)] text-ink-soft">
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
      )}
    </div>
  )
}
