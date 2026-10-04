import * as v from 'valibot'
import {
  DebateResultSchema,
  DebateTaskSchema,
  EvidenceListSchema,
  FindingSchema,
  PlanSchema,
  RunIdSchema,
  SideSchema,
} from './contracts.ts'

const envelope = { version: v.literal(1), runId: RunIdSchema }

/** 공개된 토론 데이터만 전달하는 봉투입니다. / Transports public debate content, never hidden reasoning. */
export const DebateViewSchema = v.variant('kind', [
  v.object({
    ...envelope,
    kind: v.literal('plan'),
    plan: PlanSchema,
    queries: v.array(v.string()),
  }),
  v.object({
    ...envelope,
    kind: v.literal('evidence'),
    plan: PlanSchema,
    evidence: EvidenceListSchema,
  }),
  v.object({
    ...envelope,
    kind: v.literal('finding'),
    side: SideSchema,
    finding: FindingSchema,
  }),
  v.object({
    ...envelope,
    kind: v.literal('result'),
    result: DebateResultSchema,
  }),
])

export type DebateView = v.InferOutput<typeof DebateViewSchema>
export type PublishDebateView = (view: DebateView) => void

/** 루트가 수락한 결과를 화면 스냅샷으로 공개합니다. / Publishes only root-accepted handoffs and results. */
export function publishMainView(output: unknown, publish?: PublishDebateView) {
  const task = v.safeParse(DebateTaskSchema, output)

  if (task.success) {
    publish?.({ version: 1, kind: 'evidence', ...task.output })

    return
  }
  const parsed = v.safeParse(DebateResultSchema, output)

  if (!parsed.success) return
  const result = parsed.output

  if (result.status === 'needs_evidence') {
    publish?.({
      version: 1,
      kind: 'plan',
      runId: result.runId,
      plan: result.plan,
      queries: result.queries,
    })

    return
  }

  if (result.status === 'ready') {
    publish?.({
      version: 1,
      kind: 'plan',
      runId: result.runId,
      plan: result.plan,
      queries: [],
    })
    publish?.({
      version: 1,
      kind: 'evidence',
      runId: result.runId,
      plan: result.plan,
      evidence: result.evidence,
    })

    return
  }
  publish?.({ version: 1, kind: 'result', runId: result.runId, result })
}

/** 채널과 payload의 소유권도 확인합니다. / Validates both the payload and its channel identity. */
export function readDebateView(part: unknown): DebateView | undefined {
  const raw = v.safeParse(
    v.object({ type: v.string(), data: v.unknown() }),
    part,
  )

  if (!raw.success) return
  const result = v.safeParse(DebateViewSchema, raw.output.data)

  if (!result.success) return
  const value = result.output
  const channel = getViewChannel(value)

  if (raw.output.type !== `data-${channel}`) return

  if (value.kind === 'result' && value.runId !== value.result.runId) return

  return value
}

/** 역할마다 독립된 데이터 파트를 사용합니다. / Maps each snapshot to a stable, independent channel. */
export function getViewChannel(view: DebateView) {
  if (view.kind === 'finding') return `debate-finding-${view.side}` as const

  return `debate-${view.kind}` as const
}
