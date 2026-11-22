import { useDebateStore } from './debate-context'
import { ProgressStrip } from './ProgressStrip'
import { Moderator } from './Moderator'
import { AdvocateCard } from './AdvocateCard'
import { EvidenceShelf } from './EvidenceShelf'
import { Verdict } from './Verdict'

/** 상담이 끝나면 새 고민을 받을 수 있습니다. / Offers a fresh story once the run has stopped. */
const RestartButton = () => {
  const busy = useDebateStore((state) => state.busy)
  const submit = useDebateStore((state) => state.submit)

  if (busy) {
    return null
  }

  return (
    <button
      type="button"
      onClick={() => void submit()}
      className="mx-[3.9cqw] mt-[6cqw] flex min-h-13 w-[calc(100%-7.8cqw)] cursor-pointer items-center justify-center rounded-[2.6cqw] bg-amber py-[3.2cqw] text-[max(17px,4.4cqw)] font-extrabold text-ink transition-colors hover:bg-amber-deep"
    >
      다른 고민 나누기
    </button>
  )
}

/** 상태를 전달하지 않고 독립된 무대 조각을 배치합니다. / Composes independently subscribed arena sections. */
export const DebateArena = () => {
  const started = useDebateStore((state) => Boolean(state.startedAt))

  if (!started) {
    return null
  }

  return (
    <section aria-label="두 상담사의 조언" className="mt-[3.8cqw]">
      <ProgressStrip />
      <div className="mt-[4.4cqw] grid gap-[4.8cqw]">
        <AdvocateCard side="A" />
        <AdvocateCard side="B" />
      </div>
      <Moderator />
      <EvidenceShelf />
      <Verdict />
      <RestartButton />
    </section>
  )
}
