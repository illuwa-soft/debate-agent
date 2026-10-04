import {
  defineTool,
  useAgentFinish,
  useDataWriter,
  usePersistentState,
  useResponseFinish,
  useResponseStart,
  useSubagent,
  useTool,
} from '@flue/runtime'
import { registerRuntimeTelemetry } from './telemetry.ts'
import * as v from 'valibot'
import {
  DebateProgressSchema,
  DebateResultSchema,
  DebateTaskSchema,
  ErrorCodeSchema,
  EvidenceListSchema,
  PlanningTaskSchema,
  RunIdSchema,
  TopicSchema,
  requireDebate,
  type DebateResult,
  type Failure,
  type OrchestratorTask,
} from './contracts.ts'
import { createOrchestratorSubagent } from './Orchestrator.ts'
import {
  debateProgressAdapter,
  type PublishProgress,
} from './debateProgress.ts'
import { createProgressReporter } from './ProgressReporter.ts'
import { sanitizeError } from '../observability/sanitizeError.ts'

// Module scope: once per isolate, including the CLI entry which does not load app.ts.
registerRuntimeTelemetry({ logLabel: 'debate.runtime', agents: ['Debate'] })

/** Only the root's pending handoff/result is stored here. Child tasks own their own checkpoints. */
export type DebateState = { task: OrchestratorTask; result?: DebateResult }
type SaveState = (state: DebateState) => void

/** 자식 결과의 JSON 형식을 검사합니다. / Parses a child result and reports malformed JSON. */
function parseChildResult(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    requireDebate(
      false,
      'INVALID_OUTPUT',
      '자식 결과가 유효한 JSON이 아닙니다.',
    )
  }
}

/** 응답 시작 시각이 있을 때 경과 시간을 계산합니다. / Calculates response duration when the start time is known. */
function responseDuration(startedAt: number | undefined): number | undefined {
  if (startedAt === undefined) return

  return Math.max(0, Date.now() - startedAt)
}

export function createMainDebateTools(
  state: DebateState | null,
  save: SaveState,
  publish: PublishProgress,
) {
  const reporter = createProgressReporter({
    adapter: debateProgressAdapter,
    logLabel: 'debate.progress',
    publish,
  })

  return [
    defineTool({
      name: 'begin_debate',
      description: '토론 실행 ID와 계획 task 입력을 체크포인트한다.',
      input: v.object({
        topic: TopicSchema,
        search: v.picklist(['request', 'skip']),
      }),
      durable: true,
      async run(ctx) {
        const runId = `debate-${ctx.toolCallId}`
        const record = await ctx.step.do('planning-task', () =>
          reporter.recordResult(
            ctx,
            {
              runId,
              stage: 'planning',
              actor: 'main',
              status: 'started',
              runStatus: 'planning',
              tool: 'begin_debate',
            },
            () => {
              requireDebate(
                !state ||
                  state.result?.status === 'complete' ||
                  state.result?.status === 'error',
                'INVALID_INPUT',
                '현재 토론을 완료한 뒤 새 토론을 시작하세요.',
              )

              return v.parse(PlanningTaskSchema, {
                mode: 'plan',
                runId,
                ...ctx.data,
              })
            },
          ),
        )
        ctx.signal?.throwIfAborted()

        // State writes are outside step.do: replay must re-apply writes rolled back with the tool batch.
        if ('mode' in record.output) save({ task: record.output })

        return reporter.publishResult(ctx, record)
      },
    }),
    defineTool({
      name: 'provide_debate_evidence',
      description:
        '요청 검색어별 결과를 검증하고 재개할 토론 task 입력을 체크포인트한다.',
      input: v.object({ runId: RunIdSchema, evidence: EvidenceListSchema }),
      durable: true,
      async run(ctx) {
        const record = await ctx.step.do('debate-task', () =>
          reporter.recordResult(
            ctx,
            {
              runId: ctx.data.runId,
              stage: 'search',
              actor: 'main',
              status: 'completed',
              runStatus: 'research',
              tool: 'provide_debate_evidence',
            },
            () => {
              if (
                state?.task.runId === ctx.data.runId &&
                (state.result?.status === 'error' ||
                  state.result?.status === 'complete')
              )
                return state.result
              requireDebate(
                state?.task.runId === ctx.data.runId &&
                  state.result?.status === 'needs_evidence',
                'INVALID_INPUT',
                '이 실행에서 검색 결과를 기다리고 있지 않습니다.',
              )
              const request = state.result
              const evidence = v.parse(EvidenceListSchema, ctx.data.evidence)
              requireDebate(
                evidence.length === request.queries.length &&
                  request.queries.every(
                    (query) =>
                      evidence.filter((item) => item.query === query).length ===
                      1,
                  ),
                'INVALID_INPUT',
                '요청된 검색어마다 성공·실패 결과가 정확히 하나씩 필요합니다.',
              )

              return v.parse(DebateTaskSchema, {
                mode: 'debate',
                runId: ctx.data.runId,
                plan: request.plan,
                evidence,
              })
            },
          ),
        )
        ctx.signal?.throwIfAborted()

        if ('mode' in record.output) save({ task: record.output })

        if (!('mode' in record.output) && state?.task.runId === ctx.data.runId)
          save({ ...state, result: record.output })

        return reporter.publishResult(ctx, record)
      },
    }),
    defineTool({
      name: 'validate_debate_result',
      description:
        '자식 반환값과 위임한 실행·계획·근거를 검증하고 루트에 결과를 기록한다.',
      input: v.object({
        runId: RunIdSchema,
        result: v.pipe(v.string(), v.maxLength(180_000)),
      }),
      output: DebateResultSchema,
      durable: true,
      async run(ctx) {
        const record = await ctx.step.do('validated-handoff', () =>
          reporter.recordResult(
            ctx,
            {
              runId: ctx.data.runId,
              stage: 'validation',
              actor: 'main',
              status: 'completed',
              runStatus: ({ plan: 'search', debate: 'complete' } as const)[
                state?.task.mode ?? 'plan'
              ],
              tool: 'validate_debate_result',
            },
            () => {
              requireDebate(
                state?.task.runId === ctx.data.runId,
                'INVALID_INPUT',
                '현재 위임한 실행 ID와 다릅니다.',
              )

              if (
                state.result?.status === 'error' ||
                state.result?.status === 'complete'
              )
                return state.result
              requireDebate(
                !ctx.data.result.startsWith('prompt failed:'),
                'MODEL_ERROR',
                sanitizeError(ctx.data.result),
              )
              const value = parseChildResult(ctx.data.result)
              const result = v.parse(DebateResultSchema, value)
              requireDebate(
                result.runId === ctx.data.runId,
                'INVALID_INPUT',
                '다른 실행의 결과가 반환됐습니다.',
              )

              if (result.status === 'error') return result

              if (state.task.mode === 'plan') {
                const expected = { request: 'needs_evidence', skip: 'ready' }[
                  state.task.search
                ]
                requireDebate(
                  result.status === expected,
                  'INVALID_OUTPUT',
                  '계획 단계에서 허용되지 않은 결과입니다.',
                )

                if (result.status === 'ready')
                  requireDebate(
                    result.evidence.length === 0,
                    'INVALID_OUTPUT',
                    '계획 단계에서 허용되지 않은 결과입니다.',
                  )

                return result
              }
              requireDebate(
                result.status === 'complete',
                'INVALID_OUTPUT',
                '토론 완료 결과가 필요합니다.',
              )
              requireDebate(
                JSON.stringify(result.plan) ===
                  JSON.stringify(state.task.plan) &&
                  JSON.stringify(result.evidence) ===
                    JSON.stringify(state.task.evidence),
                'INVALID_OUTPUT',
                '위임한 계획 또는 근거가 변경됐습니다.',
              )

              return result
            },
          ),
        )
        ctx.signal?.throwIfAborted()

        if (state?.task.runId === ctx.data.runId) {
          const result = record.output

          if (result.status === 'ready')
            save({
              task: v.parse(DebateTaskSchema, { mode: 'debate', ...result }),
            })

          if (result.status !== 'ready') save({ ...state, result })
        }

        return reporter.publishResult(ctx, record)
      },
    }),
    defineTool({
      name: 'report_debate_dispatch_failure',
      description: '토론 task 실행 자체의 오류를 체크포인트한다.',
      input: v.object({
        runId: RunIdSchema,
        code: ErrorCodeSchema,
        message: v.pipe(v.string(), v.minLength(1), v.maxLength(1000)),
      }),
      output: DebateResultSchema,
      durable: true,
      async run(ctx) {
        const record = await ctx.step.do('dispatch-failure', () =>
          reporter.recordResult(
            ctx,
            {
              runId: ctx.data.runId,
              stage: 'orchestration',
              actor: 'main',
              status: 'failed',
              runStatus: 'error',
              tool: 'report_debate_dispatch_failure',
            },
            (): DebateResult => {
              requireDebate(
                state?.task.runId === ctx.data.runId,
                'INVALID_INPUT',
                '현재 실행 ID와 다릅니다.',
              )

              if (
                state.result?.status === 'error' ||
                state.result?.status === 'complete'
              )
                return state.result

              return {
                status: 'error',
                runId: ctx.data.runId,
                stage: 'orchestration',
                actor: 'main',
                code: ctx.data.code,
                message: sanitizeError(ctx.data.message),
                toolCallId: ctx.toolCallId,
              }
            },
          ),
        )
        ctx.signal?.throwIfAborted()

        if (state?.task.runId === ctx.data.runId)
          save({ ...state, result: record.output })

        return reporter.publishResult(ctx, record)
      },
    }),
  ]
}

export function useDebate() {
  const [state, setState] = usePersistentState<DebateState | null>(
    'debate-v3',
    null,
  )
  const write = useDataWriter('debate-progress', {
    schema: DebateProgressSchema,
  })
  // Fixed identities on every render. Child writes are immediate durable data parts, not root state mutations.
  const writers: Record<string, typeof write> = {}
  for (const stage of [
    'planning',
    'search',
    'research',
    'judging',
    'validation',
    'orchestration',
  ]) {
    for (const actor of ['main', 'orchestrator', 'A', 'B']) {
      const key = `${stage}-${actor}`
      writers[key] = useDataWriter(`debate-progress-${key}`, {
        schema: DebateProgressSchema,
      })
    }
  }
  const publish: PublishProgress = (progressEvent) => {
    const snapshot = { version: 1 as const, events: [progressEvent] }
    writers[`${progressEvent.stage}-${progressEvent.actor}`](snapshot)
    write(snapshot)
  }
  const reporter = createProgressReporter({
    adapter: debateProgressAdapter,
    logLabel: 'debate.progress',
    publish,
  })
  useAgentFinish(async ({ append, log, signal }) => {
    if (
      !state ||
      state.result?.status === 'complete' ||
      state.result?.status === 'error'
    )
      return
    const ctx = { toolCallId: `finish-${state.task.runId}`, log, signal }
    const record = await reporter.recordResult(
      ctx,
      {
        runId: state.task.runId,
        stage: 'orchestration',
        actor: 'main',
        status: 'failed',
        runStatus: 'error',
        tool: 'response_finish',
      },
      (): Failure => ({
        status: 'error',
        runId: state.task.runId,
        stage: 'orchestration',
        actor: 'main',
        code: 'INCOMPLETE',
        message:
          '토론이 미완료인 상태로 메인 응답이 종료됐습니다. task/tool 로그를 확인하세요.',
        toolCallId: ctx.toolCallId,
      }),
    )
    // Event hooks have their own native Flue checkpoint/atomic commit boundary.
    setState({ ...state, result: record.output })
    reporter.publishResult(ctx, record)
    append({
      kind: 'signal',
      type: 'debate_incomplete',
      body: `다음 오류를 사용자에게 알리세요: ${JSON.stringify(record.output)}`,
    })
  })
  useResponseStart(() => ({ debateTelemetry: { startedAt: Date.now() } }))
  useResponseFinish(({ metadata, response }) => {
    const started = (
      metadata.debateTelemetry as { startedAt?: number } | undefined
    )?.startedAt

    return {
      debateTelemetry: {
        durationMs: responseDuration(started),
        usage: response.usage,
        failedTools: response.toolCalls
          .filter((call) => call.isError)
          .map((call) => call.tool),
      },
    }
  })
  useSubagent(createOrchestratorSubagent(publish))
  for (const tool of createMainDebateTools(state, setState, publish))
    useTool(tool)
}

export const debateDelegationInstructions = `
토론·찬반 비교·아이디어 평가는 debate_orchestrator에 위임한다.
1. begin_debate에 {topic: 사용자 주제, search: "request"}를 전달한다.
검색 없이 비교하라는 요청이면 search: "skip"을 사용한다.
반환된 {mode, runId, topic, search} 전체를 task(debate_orchestrator)의 prompt JSON에 넣는다.
2. 정상 task 응답을 validate_debate_result에 {runId, result: 원문 문자열}로 전달한다.
task 자체가 실패하면 report_debate_dispatch_failure에 실제 code/message를 기록한다.
3. needs_evidence면 요청된 검색어마다 mcp__web_search__ 도구로 한 번 검색한다.
Code Mode 서버라면 도구 설명과 엔드포인트 스키마를 먼저 확인한다.
각 결과는 {query: 요청된 검색어 그대로, status: "found" | "empty" | "error" | "not_allowed",
sources: [{title, url, excerpt}]}다. 검색어별 정확히 하나씩, 최대 다섯 출처, excerpt 최대 4000자.
실제 URL과 발췌만 사용하라. 실패/빈 결과/불가이면 sources: []로 보존한다. 임의 재검색하지 마라.
provide_debate_evidence({runId, evidence})의 반환값 전체를 새 task prompt로 전달한다.
4. ready면 {mode: "debate", runId, plan, evidence}로 새 task를 호출한다.
새 task에는 계획과 근거가 모두 필요하다. 메인의 상태를 자식이 직접 읽는다고 가정하지 마라.
5. 토론 task 결과도 validate_debate_result로 검증한다.
complete면 승자, 결정적 논거 번호·인용, 상대 논거 비교, 양쪽 요약, 근거 한계와 출처를 답한다.
error면 runId, stage, actor, code, message를 보존해 설명한다. 임의의 판정을 만들지 마라.
단계별 진행 데이터와 오류는 FE 스트림으로 전달된다. 관찰하지 않은 내부 추론을 만들어 설명하지 마라.
`
