import type {
  FlueConversationMessage,
  FlueConversationSettlement,
} from '@flue/react'
import { createProgressReader } from '../../../workers/agents/client.ts'
import {
  DebateEventSchema,
  type DebateEvent,
  type DebateResult,
  type DebateTask,
  type FindingResult,
  type Side,
} from '../../../workers/agents/contracts.ts'
import { readDebateView } from '../../../workers/agents/debateView.ts'
import { hasSearchErrors, moderatorWork } from './moderator-work.ts'
import {
  isGatewayPolicyBlock,
  SERVICE_POLICY_MESSAGE,
} from '../../../workers/providers/gatewayPolicy.ts'

export type Finding = FindingResult['finding']
export type Evidence = DebateTask['evidence']
export type CompleteResult = Extract<DebateResult, { status: 'complete' }>
export type ArenaPhase =
  | 'idle'
  | 'planning'
  | 'search'
  | 'research'
  | 'judging'
  | 'validation'
  | 'complete'
  | 'error'
export type CitationSource = {
  id: string
  number: number
  title: string
  url: string
  excerpt: string
  query: string
}
export type ArenaView = {
  runId?: string
  plan?: DebateTask['plan']
  queries: string[]
  searchWork: {
    requests: number
    responses: number
    active: number
    failures: number
  }
  moderator: ReturnType<typeof moderatorWork>
  evidence: Evidence
  sources: CitationSource[]
  findings: Partial<Record<Side, Finding>>
  result?: CompleteResult
  events: DebateEvent[]
  phase: ArenaPhase
  failure?: string
}

const readProgress = createProgressReader({
  dataPartName: 'debate-progress',
  eventSchema: DebateEventSchema,
})

/** 근거 수락 순서로 번호를 고정합니다. / Numbers sources independently of advocate arrival order. */
export function numberSources(evidence: Evidence): CitationSource[] {
  const sources = new Map<string, CitationSource>()
  evidence.forEach((item) =>
    item.sources.forEach((source) => {
      const id = source.sourceId ?? `legacy:${source.url}`

      if (sources.has(id)) return
      sources.set(id, {
        ...source,
        id,
        query: item.query,
        number: sources.size + 1,
      })
    }),
  )

  return [...sources.values()]
}

/** 마지막 제출에 속한 메시지만 연결합니다. / Isolates the latest submission, including coalesced replies. */
function currentMessages(
  messages: FlueConversationMessage[],
  settlements: FlueConversationSettlement[],
) {
  const user = messages.filter((message) => message.role === 'user').at(-1)

  if (user && !user.submissionId) return { messages: [], settlement: undefined }
  const submissionId = user?.submissionId ?? messages.at(-1)?.submissionId
  const settlement = settlements.find(
    (entry) => entry.submissionId === submissionId,
  )
  const identifiers = [submissionId, settlement?.answeredBySubmissionId].filter(
    Boolean,
  )

  if (!identifiers.length) return { messages, settlement }

  return {
    messages: messages.filter((message) =>
      identifiers.includes(message.submissionId),
    ),
    settlement,
  }
}

/** 스냅샷과 종료 이벤트를 결합합니다. / Derives one view without copying streamed state into React state. */
export function deriveDebateView(
  messages: FlueConversationMessage[],
  settlements: FlueConversationSettlement[],
): ArenaView {
  const current = currentMessages(messages, settlements)
  const parts = current.messages.flatMap((message) => message.parts)
  const searchCalls = [
    ...new Map(
      parts
        .filter((part) => part.type === 'dynamic-tool')
        .filter((part) => part.toolName.startsWith('mcp__web_search__'))
        .map((part) => [part.toolCallId, part]),
    ).values(),
  ]
  const snapshots = parts
    .map(readDebateView)
    .filter((value) => value !== undefined)
  const allEvents = parts.flatMap((part) => readProgress(part) ?? [])
  const latestEvent = [...allEvents]
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .at(-1)
  const runId = latestEvent?.runId ?? snapshots.at(-1)?.runId
  const views = snapshots.filter((view) => view.runId === runId)
  const events = [
    ...new Map(
      allEvents
        .filter((progress) => progress.runId === runId)
        .map((progress) => [progress.eventId, progress]),
    ).values(),
  ]
  const resultView = views.filter((view) => view.kind === 'result').at(-1)
  const result = resultView?.result
  const planView = views
    .filter((view) => view.kind === 'plan' || view.kind === 'evidence')
    .at(-1)
  const planned = views.filter((view) => view.kind === 'plan').at(-1)
  const evidenceView = views.filter((view) => view.kind === 'evidence').at(-1)
  const findings: ArenaView['findings'] = {}
  views
    .filter((view) => view.kind === 'finding')
    .forEach((view) => {
      findings[view.side] = view.finding
    })
  const board: ArenaView = {
    runId,
    plan: planView?.plan,
    queries: planned?.queries ?? [],
    searchWork: {
      requests: searchCalls.length,
      responses: searchCalls.filter((call) => call.state !== 'input-available')
        .length,
      active: searchCalls.filter((call) => call.state === 'input-available')
        .length,
      failures: searchCalls.filter(
        (call) =>
          call.state === 'output-error' ||
          (call.state === 'output-available' && hasSearchErrors(call.output)),
      ).length,
    },
    moderator: moderatorWork(
      current.messages
        .filter(
          (message) =>
            message.role === 'assistant' && message.display !== 'hidden',
        )
        .flatMap((message) => message.parts),
    ),
    evidence: evidenceView?.evidence ?? [],
    sources: [],
    findings,
    events,
    phase: 'idle',
  }

  if (result?.status === 'complete') {
    board.result = result
    board.plan = result.plan
    board.evidence = result.evidence
    board.findings = { A: result.findings[0], B: result.findings[1] }
  }
  board.sources = numberSources(board.evidence)
  const failed = events.find(
    (progress) =>
      progress.status === 'failed' || progress.runStatus === 'error',
  )

  if (result?.status === 'error') board.failure = result.message

  if (!board.failure && failed)
    board.failure = failed.message ?? '토론을 진행하는 중 문제가 발생했습니다.'

  if (current.settlement?.outcome === 'failed')
    board.failure ??=
      '연결 또는 에이전트 실행이 실패했습니다. 잠시 후 새 토론을 시작해 주세요.'

  if (
    isGatewayPolicyBlock(board.failure) ||
    (current.settlement?.outcome === 'failed' &&
      isGatewayPolicyBlock(current.settlement.error))
  )
    board.failure = SERVICE_POLICY_MESSAGE

  if (current.settlement?.outcome === 'aborted')
    board.failure ??= '토론 실행이 중단되었습니다.'

  if (current.settlement?.outcome === 'completed' && !board.result)
    board.failure ??= '실행이 종료됐지만 검증된 최종 판정을 받지 못했습니다.'

  if (board.failure) {
    board.phase = 'error'

    return board
  }

  if (board.result) {
    board.phase = 'validation'

    if (current.settlement?.outcome === 'completed') board.phase = 'complete'

    return board
  }

  if (events.some((progress) => progress.stage === 'judging')) {
    board.phase = 'judging'

    return board
  }

  if (
    evidenceView ||
    Object.keys(findings).length ||
    events.some((progress) => progress.stage === 'research')
  ) {
    board.phase = 'research'

    return board
  }

  if (planView || events.some((progress) => progress.stage === 'search')) {
    board.phase = 'search'

    return board
  }

  if (runId) board.phase = 'planning'

  return board
}

/** 실제로 연결된 인용만 반환합니다. / Resolves only explicit argument references. */
export function argumentSources(
  argument: Finding['arguments'][number],
  sources: CitationSource[],
) {
  return sources.filter((source) => argument.sourceIds?.includes(source.id))
}

/** 원문 주소의 읽기 쉬운 도메인을 반환합니다. / Provides a readable source domain. */
export function sourceDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return '출처'
  }
}
