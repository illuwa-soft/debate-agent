import { useDebateStore } from './debate-context'
import { debateErrorCopy } from './debate-error-copy'
import { CounselorFigure, CounselorTag } from './Counselor'
import { Icon } from '../../components/ui/Icon'
import { PrimaryButton } from '../../components/ui/Button'
import { Panel } from '../../components/ui/Panel'
import { Trans, useTranslation } from 'react-i18next'
import { CONSULTATION_LIMIT, CONSULTATION_WINDOW_MS } from '../../consultation'

const suggestions = ['jobChange', 'friendship', 'rest'] as const

/** 상담 전, 벤치에서 기다리는 두 상담사입니다. / Both counselors waiting before the first story. */
const WaitingPair = () => {
  const { t } = useTranslation()

  return (
    <ul
      className="mt-[3.4cqw] grid grid-cols-2 gap-[3cqw]"
      aria-label={t('topicForm.advisors')}
    >
      {(['A', 'B'] as const).map((side) => (
        <li key={side} className="flex flex-col items-center text-center">
          <CounselorFigure side={side} className="block size-[26cqw]" />
          <CounselorTag side={side} />
          <span className="mt-[1.6cqw] text-[max(13px,3.2cqw)] leading-snug text-ink-soft">
            {t('topicForm.waiting')}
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
  const { t } = useTranslation()
  const topic = useDebateStore(
    (state) => state.board.plan?.topic ?? state.topic,
  )

  return (
    <section
      id="debate-topic"
      tabIndex={-1}
      aria-label={t('topicForm.title')}
      className="taped-slip mx-[8.4cqw] rounded-[3px] px-[3.8cqw] py-[4.4cqw] focus:outline-none"
    >
      <p className="mb-[2cqw] text-label font-bold text-ink-soft">
        {t('topicForm.title')}
      </p>
      <p className="text-[max(16px,5.1cqw)] leading-[1.4] text-ink">{topic}</p>
    </section>
  )
}

/** 주제 입력과 전송 액션을 직접 구독합니다. / Selects the draft and submit action without callback drilling. */
export const TopicForm = () => {
  const { t } = useTranslation()
  const input = useDebateStore((state) => state.input)
  const startedAt = useDebateStore((state) => state.startedAt)
  const busy = useDebateStore((state) => state.busy)
  const setInput = useDebateStore((state) => state.setInput)
  const submit = useDebateStore((state) => state.submit)

  if (startedAt) {
    return (
      <>
        <h1 className="sr-only">{t('service.name')}</h1>
        <TopicSlip />
      </>
    )
  }

  return (
    <section aria-labelledby="arena-title" className="px-[6cqw]">
      <h1
        id="arena-title"
        className="text-center text-[max(24px,6.6cqw)] leading-[1.3] font-extrabold tracking-[-0.02em] text-balance text-ink"
      >
        {t('service.name')}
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
          {t('topicForm.question')}
        </label>
        <textarea
          id="debate-topic"
          name="topic"
          value={input}
          onChange={(change) => setInput(change.target.value)}
          maxLength={2000}
          required
          rows={3}
          placeholder={t('topicForm.placeholder')}
          autoComplete="off"
          className="mt-[2.4cqw] block min-h-24 w-full resize-y rounded-note border border-black/15 bg-white px-[3.4cqw] py-[2.8cqw] text-[max(16px,3.9cqw)] leading-relaxed text-ink placeholder:text-ink-soft focus:border-route focus:outline-none"
        />
        <p className="mt-[2cqw] flex items-center justify-between gap-3 text-label text-ink-soft">
          <span className="flex items-center gap-[0.4em]">
            <LockIcon />
            {t('error.limit.allowance', {
              hours: CONSULTATION_WINDOW_MS / (60 * 60 * 1000),
              count: CONSULTATION_LIMIT,
            })}
          </span>
          <span aria-hidden="true">{input.length}/2000</span>
        </p>
        <PrimaryButton
          type="submit"
          disabled={busy || !input.trim()}
          className="mt-[3.4cqw] w-full"
        >
          {t('topicForm.submit')}
          <Icon name="arrow" strokeWidth={2.6} className="size-[1.1em]" />
        </PrimaryButton>
      </form>
      <div className="mt-[4.4cqw]">
        <p className="text-label text-ink-soft">
          {t('topicForm.examplesTitle')}
        </p>
        <div className="mt-[2cqw] flex flex-wrap gap-[2cqw]">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                setInput(t(`topicForm.examples.${suggestion}.text`))
                document.getElementById('debate-topic')?.focus()
              }}
              className="min-h-11 cursor-pointer rounded-full border border-black/12 bg-white px-[3.6cqw] text-body text-ink transition-colors hover:border-route hover:text-route"
            >
              {t(`topicForm.examples.${suggestion}.label`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

/** 오류는 작성된 논거와 함께 남깁니다. / Keeps completed arguments visible alongside a failure. */
export const DebateError = () => {
  const { t } = useTranslation()
  const error = useDebateStore((state) => state.error)
  const quotaRetryAt = useDebateStore((state) => state.quotaRetryAt)

  if (!error) {
    return null
  }
  const { heading, description, retry } = debateErrorCopy(
    error,
    t,
    quotaRetryAt,
  )

  return (
    <Panel role="alert" tone="alert" className="mt-[5cqw]">
      <p className="text-[max(16px,4.3cqw)] font-extrabold text-alert">
        {heading}
      </p>
      <p className="mt-[1.6cqw] text-[max(14px,3.6cqw)] leading-relaxed break-words text-ink">
        {description}
      </p>
      {retry && (
        <p className="mt-[1.6cqw] text-label text-ink-soft">
          {quotaRetryAt && (
            <Trans
              t={t}
              i18nKey="error.limit.retryAt"
              values={{ retryAt: new Date(quotaRetryAt) }}
              components={{ time: <time dateTime={quotaRetryAt} /> }}
            />
          )}
          {!quotaRetryAt && t('error.retry')}
        </p>
      )}
    </Panel>
  )
}
