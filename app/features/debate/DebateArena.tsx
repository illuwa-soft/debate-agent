import { useDebateStore } from './debate-context'
import { ProgressStrip } from './ProgressStrip'
import { Moderator } from './Moderator'
import { AdvocateCard } from './AdvocateCard'
import { EvidenceShelf } from './EvidenceShelf'
import { Verdict } from './Verdict'

/** 상태를 전달하지 않고 독립된 무대 조각을 배치합니다. / Composes independently subscribed arena sections. */
export function DebateArena() {
  const topic = useDebateStore(
    (state) => state.board.plan?.topic ?? state.topic,
  )

  return (
    <section aria-label="두 상담사의 조언" className="mt-10">
      <ProgressStrip />
      {topic && (
        <div className="mb-7 flex gap-4 border-b border-neutral-300 pb-6">
          <span className="pt-1 font-mono text-xs text-neutral-500">
            YOUR STORY
          </span>
          <p className="text-base leading-relaxed font-bold">{topic}</p>
        </div>
      )}
      <Moderator />
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <AdvocateCard side="A" />
        <AdvocateCard side="B" />
      </div>
      <EvidenceShelf />
      <Verdict />
    </section>
  )
}
