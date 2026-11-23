import * as v from 'valibot'
import {
  createProgressSchema,
  ProgressEventSchema,
} from './ProgressReporter.ts'

/**
 * 앞뒤 공백을 제거한 뒤 1~max 길이를 요구하는 문자열 스키마를 만듭니다.
 * Creates a trimmed, non-empty string schema with the specified maximum length.
 */
const text = (max: number) =>
  v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(max))

/** 사용자에게 공개할 짧은 작업 안내입니다. / A bounded public work summary, not private reasoning. */
export const PublicWorkSummarySchema = text(240)

/**
 * 메인·오케스트레이터·대변인 사이에서 같은 토론을 식별하는 실행 ID입니다.
 * Identifies the same debate run across the main agent, orchestrator, and advocates.
 */
export const RunIdSchema = text(250)

/**
 * 대변인의 배정 위치를 A 또는 B로 제한합니다.
 * Restricts an advocate's assigned side to A or B.
 */
export const SideSchema = v.picklist(['A', 'B'])

/**
 * 진행 이벤트와 실패 결과에서 사용할 토론 처리 단계입니다.
 * Defines the debate stages used in progress events and failure results.
 */
export const StageSchema = v.picklist([
  'planning',
  'search',
  'research',
  'judging',
  'validation',
  'orchestration',
])

/**
 * 검증 코드와 에이전트의 실패 보고 도구가 공유하는 오류 분류입니다.
 * Defines error categories shared by validation code and agent failure-reporting tools.
 */
export const ErrorCodeSchema = v.picklist([
  'INVALID_INPUT',
  'INVALID_OUTPUT',
  'STANCE_MISMATCH',
  'MISSING_FINDINGS',
  'MODEL_ERROR',
  'TOOL_ERROR',
  'RECURSIVE_TOOL_CALL',
  'TIMEOUT',
  'CANCELLED',
  'INCOMPLETE',
])

/**
 * 실행 ID·실패 단계·담당자·원인 코드·도구 호출 ID를 부모에게 전달하는 실패 결과입니다.
 * Carries the run, failing stage, actor, error code, and tool-call identity back to the parent.
 */
export const FailureSchema = v.object({
  status: v.literal('error'),
  runId: RunIdSchema,
  stage: StageSchema,
  actor: v.picklist(['main', 'orchestrator', 'A', 'B']),
  code: ErrorCodeSchema,
  message: text(1000),
  toolCallId: text(250),
})

/**
 * 공통 진행 이벤트를 토론의 단계·담당자·전체 상태·오류 코드로 제한합니다.
 * Specializes shared progress events with debate stages, actors, run states, and error codes.
 */
export const DebateEventSchema = v.object({
  ...ProgressEventSchema.entries,
  runId: RunIdSchema,
  stage: StageSchema,
  actor: v.picklist(['main', 'orchestrator', 'A', 'B']),
  runStatus: v.picklist([
    'planning',
    'search',
    'research',
    'judging',
    'complete',
    'error',
  ]),
  code: v.optional(ErrorCodeSchema),
  /** 공개할 작업 범위이며 내부 추론이 아닙니다. / Public work scope, not private reasoning. */
  activity: v.optional(
    v.object({
      step: v.picklist(['received', 'reviewing', 'submitted']),
      focus: PublicWorkSummarySchema,
      sourceIds: v.pipe(v.array(text(250)), v.maxLength(20)),
      sourceCount: v.pipe(
        v.number(),
        v.integer(),
        v.minValue(0),
        v.maxValue(20),
      ),
    }),
  ),
  /** 과거 진행 기록의 검색 집계 호환 필드입니다. / Preserves search counts from earlier progress records. */
  searchSummary: v.optional(
    v.object({
      found: v.number(),
      empty: v.number(),
      error: v.number(),
      not_allowed: v.number(),
    }),
  ),
})

/**
 * FE 데이터 파트의 버전과 토론 이벤트 배열을 검증하는 전송 봉투입니다.
 * Validates the versioned debate-event envelope sent through client data parts.
 */
export const DebateProgressSchema = createProgressSchema(DebateEventSchema)
export type DebateEvent = v.InferOutput<typeof DebateEventSchema>

/**
 * 토론 주제를 공백 제거 후 1~2000자로 제한합니다.
 * Restricts the trimmed debate topic to 1–2000 characters.
 */
export const TopicSchema = text(2000)

/**
 * 고민과 서로 다른 두 조언 방향을 검증합니다. 관점의 차이는 모델이 정합니다.
 * Validates a concern and two distinct advice directions; they need not be mutually exclusive.
 */
export const PlanSchema = v.pipe(
  v.object({
    topic: TopicSchema,
    // Gemini 호환을 위해 단일 items 스키마의 배열을 사용합니다. / Use a single items schema for Gemini compatibility.
    stances: v.pipe(v.array(text(500)), v.length(2)),
  }),
  v.check(
    ({ stances }) => stances[0] !== stances[1],
    '입장은 서로 달라야 합니다.',
  ),
)

/**
 * 검색어 하나의 상태와 최대 다섯 출처를 검증합니다. 성공에는 출처가 필요하고 나머지는 빈 배열이어야 합니다.
 * Validates one query and up to five sources; successful searches require sources, while other statuses require none.
 */
export const EvidenceSchema = v.pipe(
  v.object({
    query: text(500),
    status: v.picklist(['found', 'empty', 'error', 'not_allowed']),
    /** 실제 제목·HTTP(S) 주소·발췌를 가진 검색 출처입니다. / A search source with its title, HTTP(S) URL, and excerpt. */
    sources: v.pipe(
      v.array(
        v.object({
          title: text(500),
          url: v.pipe(v.string(), v.url(), v.regex(/^https?:\/\//)),
          excerpt: text(4000),
          language: v.optional(text(100)),
          sourceId: v.optional(text(250)),
        }),
      ),
      v.maxLength(5),
    ),
  }),
  v.check(({ status: searchStatus, sources }) => {
    if (searchStatus === 'found') return sources.length > 0

    return sources.length === 0
  }, '검색 성공에는 출처가 필요하고, 실패·빈 결과에는 출처가 없어야 합니다.'),
)

/**
 * 한 번의 검색 왕복에서 전달할 검색어별 근거를 최대 네 개로 제한합니다.
 * Limits the per-query evidence supplied in one search round trip to four entries.
 */
export const EvidenceListSchema = v.pipe(
  v.array(EvidenceSchema),
  v.maxLength(4),
)

/** 짧은 공개 조사 보고의 입력입니다. / A short public research update, without a reasoning transcript. */
export const ResearchProgressSchema = v.object({
  focus: PublicWorkSummarySchema,
  sourceIds: v.pipe(v.array(text(250)), v.maxLength(20)),
})

/**
 * 대변인의 입장·서론·정확히 세 논거·결론을 검증합니다. 배정 입장과의 일치는 제출 도구가 확인합니다.
 * Validates an advocate's stance, opening, exactly three arguments, and closing; the submission tool checks the assigned stance.
 */
export const FindingSchema = v.object({
  stance: text(500),
  opening: text(2000),
  /** 각 논거는 주장과 이를 뒷받침하는 설명을 가집니다. / Each argument includes a point and supporting reasoning. */
  arguments: v.pipe(
    v.array(
      v.object({
        point: text(1000),
        reasoning: text(4000),
        // Older saved findings have no citation field. Never infer their citations.
        sourceIds: v.optional(v.pipe(v.array(text(250)), v.maxLength(20))),
      }),
    ),
    v.length(3),
  ),
  closing: text(2000),
})

/**
 * 먼저 생각해볼 방향 A/B와 연결된 조언·요약·조건을 검증합니다. winner는 내부 식별자입니다.
 * Validates the suggested direction and advice references; winner is an internal identifier, not a public ranking.
 */
export const VerdictSchema = v.object({
  winner: v.picklist(['A', 'B']),
  decisiveArgument: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(1),
    v.maxValue(3),
  ),
  opposingArgument: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(1),
    v.maxValue(3),
  ),
  explanation: text(6000),
  summaryA: text(3000),
  summaryB: text(3000),
  limitations: text(3000),
})

/**
 * 메인에게 검색을 요청할 때 유지할 계획과 1~4개의 검색어입니다.
 * Defines the plan and one to four queries handed to the main agent for evidence gathering.
 */
export const EvidenceRequestSchema = v.object({
  plan: PlanSchema,
  queries: v.pipe(v.array(text(500)), v.minLength(1), v.maxLength(4)),
})

/**
 * 오케스트레이터의 검색 요청·준비 완료·최종 판정·실패를 구분합니다. 판정의 입장과 인용은 논거와 대조합니다.
 * Distinguishes evidence requests, ready handoffs, final verdicts, and failures, cross-checking verdict stances and quotations.
 */
export const DebateResultSchema = v.variant('status', [
  /** 메인이 검색한 뒤 토론을 재개해야 하는 결과입니다. / Requests evidence before the debate can resume. */
  v.object({
    status: v.literal('needs_evidence'),
    runId: RunIdSchema,
    ...EvidenceRequestSchema.entries,
  }),
  /** 검색을 생략하고 토론 단계로 넘길 계획과 근거입니다. / Hands off the plan and evidence for a search-free debate. */
  v.object({
    status: v.literal('ready'),
    runId: RunIdSchema,
    plan: PlanSchema,
    evidence: EvidenceListSchema,
  }),
  /** 전달된 양쪽 논거와 일치하는 승자·인용을 요구하는 최종 결과입니다. / Requires the final winner and quotations to match the supplied findings. */
  v.pipe(
    v.object({
      status: v.literal('complete'),
      runId: RunIdSchema,
      plan: PlanSchema,
      evidence: EvidenceListSchema,
      findings: v.pipe(v.array(FindingSchema), v.length(2)),
      verdict: VerdictSchema,
      winningStance: text(500),
      decisivePoint: text(1000),
      opposingPoint: text(1000),
    }),
    v.check(
      ({
        plan,
        findings,
        verdict,
        winningStance,
        decisivePoint,
        opposingPoint,
        evidence,
      }) => {
        const winner = { A: 0, B: 1 }[verdict.winner]
        const loser = 1 - winner

        return (
          findings.every(
            (finding, index) =>
              finding.stance === plan.stances[index] &&
              hasValidFindingSources(finding, evidence),
          ) &&
          winningStance === plan.stances[winner] &&
          decisivePoint ===
            findings[winner].arguments[verdict.decisiveArgument - 1]?.point &&
          opposingPoint ===
            findings[loser].arguments[verdict.opposingArgument - 1]?.point
        )
      },
      '판정의 입장과 인용 논거가 제출된 결과와 일치해야 합니다.',
    ),
  ),
  FailureSchema,
])

export type DebateResult = v.InferOutput<typeof DebateResultSchema>
export type Failure = v.InferOutput<typeof FailureSchema>
export type Side = v.InferOutput<typeof SideSchema>

/**
 * 메인이 계획 생성 task에 전달하는 실행 ID·주제·검색 정책입니다.
 * Defines the run identity, topic, and search policy passed to the planning task.
 */
export const PlanningTaskSchema = v.object({
  mode: v.literal('plan'),
  runId: RunIdSchema,
  topic: TopicSchema,
  search: v.picklist(['request', 'skip']),
})

/**
 * 토론 task 재호출에 필요한 실행 ID·계획·근거를 모두 포함하는 입력입니다.
 * Includes the run identity, plan, and evidence required for a self-contained debate task.
 */
export const DebateTaskSchema = v.object({
  mode: v.literal('debate'),
  runId: RunIdSchema,
  plan: PlanSchema,
  evidence: EvidenceListSchema,
})

/**
 * mode에 따라 계획 생성과 토론 실행 task의 입력을 구분합니다.
 * Selects the planning or debate task input contract by mode.
 */
export const OrchestratorTaskSchema = v.variant('mode', [
  PlanningTaskSchema,
  DebateTaskSchema,
])
export type OrchestratorTask = v.InferOutput<typeof OrchestratorTaskSchema>
export type DebateTask = v.InferOutput<typeof DebateTaskSchema>

/**
 * 대변인이 부모에게 반환하는 논거에 실행 ID와 A/B 위치를 연결합니다.
 * Associates an advocate's returned finding with its run identity and assigned side.
 */
export const FindingResultSchema = v.object({
  status: v.literal('finding'),
  runId: RunIdSchema,
  side: SideSchema,
  finding: FindingSchema,
})

/**
 * 대변인 결과가 정확히 두 개인지 검사합니다. A/B 구분과 실행·입장 일치는 validateFindings가 확인합니다.
 * Requires exactly two advocate results; validateFindings checks side coverage, run identity, and stance consistency.
 */
export const FindingsSchema = v.pipe(v.array(FindingResultSchema), v.length(2))
export type FindingResult = v.InferOutput<typeof FindingResultSchema>

/**
 * 업무 조건이 충족되지 않으면 분류 가능한 오류를 던집니다. 실행과 복구는 Flue가 담당합니다.
 * Throws a classified error for a failed domain condition; execution and recovery remain Flue's responsibility.
 */
export function requireDebate(
  condition: unknown,
  code: Failure['code'],
  message: string,
): asserts condition {
  if (!condition) throw Object.assign(new Error(message), { code })
}

/**
 * 같은 실행의 A/B 결과와 배정 입장을 검사하고 A, B 순서의 논거를 반환합니다.
 * Validates both sides, run identity, and assigned stances, then returns findings in A/B order.
 */
export function validateFindings(input: DebateTask, values: FindingResult[]) {
  const results = v.parse(FindingsSchema, values)
  const A = results.find((result) => result.side === 'A')
  const B = results.find((result) => result.side === 'B')
  requireDebate(
    A && B,
    'MISSING_FINDINGS',
    'A와 B의 결과가 각각 하나씩 필요합니다.',
  )
  requireDebate(
    results.every((result) => result.runId === input.runId),
    'INVALID_INPUT',
    '다른 토론 실행의 논거입니다.',
  )
  requireDebate(
    A.finding.stance === input.plan.stances[0] &&
      B.finding.stance === input.plan.stances[1],
    'STANCE_MISMATCH',
    '배정된 입장과 제출한 입장이 다릅니다.',
  )

  requireDebate(
    results.every((result) =>
      hasValidFindingSources(result.finding, input.evidence),
    ),
    'INVALID_OUTPUT',
    '제공된 검색 자료에 없는 출처를 인용했습니다.',
  )

  return [A.finding, B.finding]
}

/** 수락한 자료에 재실행에도 같은 ID를 붙입니다. / Assigns replay-stable IDs to accepted sources. */
export function identifyEvidence(
  evidence: v.InferOutput<typeof EvidenceListSchema>,
) {
  const sources = evidence.flatMap((item) => item.sources)

  return evidence.map((item) => ({
    ...item,
    sources: item.sources.map((source) => ({
      ...source,
      sourceId: `source-${sources.findIndex((entry) => entry.url === source.url) + 1}`,
    })),
  }))
}

/** 논거의 출처가 수락한 근거에 속하는지 검사합니다. / Checks citation membership, not factual truth. */
export function hasValidFindingSources(
  finding: v.InferOutput<typeof FindingSchema>,
  evidence: v.InferOutput<typeof EvidenceListSchema>,
) {
  const identifiers = new Set(
    evidence.flatMap((item) =>
      item.sources.flatMap((source) => {
        if (!source.sourceId) return []

        return [source.sourceId]
      }),
    ),
  )

  return finding.arguments.every((argument) =>
    (argument.sourceIds ?? []).every((identifier) =>
      identifiers.has(identifier),
    ),
  )
}
