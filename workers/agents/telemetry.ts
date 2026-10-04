import { observe, type FlueObservation } from '@flue/runtime'
import { sanitizeError } from '../observability/sanitizeError.ts'

/** 로그로 요약할 수 있는 Flue 이벤트 종류. / Flue event types supported by the log summarizer. */
export type RuntimeTelemetryEventType =
  | 'tool_start'
  | 'tool'
  | 'task_start'
  | 'task'
  | 'turn_start'
  | 'turn'
  | 'submission_settled'

/** JSON 로그 문자열을 받는 출력 대상. / A destination for JSON log strings. */
export type RuntimeTelemetryLogger = {
  info(message: string): void
  error(message: string): void
}

/** 범용 런타임 로그 설정. / Configuration for reusable runtime logging. */
export type RuntimeTelemetryOptions = {
  /** 출력 JSON의 event 값이며 필터가 아닙니다. / The output JSON's event label, not an event filter. */
  logLabel?: string
  /** 생략하면 모든 에이전트, 빈 배열이면 아무 에이전트도 선택하지 않습니다. / Omit for all agents; an empty array selects none. */
  agents?: readonly string[]
  /** 생략하면 지원되는 모든 이벤트를 기록합니다. / Omit to log every supported event type. */
  eventTypes?: readonly RuntimeTelemetryEventType[]
  /** 기본 출력 대상은 console입니다. / Defaults to console. */
  logger?: RuntimeTelemetryLogger
}

const supportedEventTypes = new Set<FlueObservation['type']>([
  'tool_start',
  'tool',
  'task_start',
  'task',
  'turn_start',
  'turn',
  'submission_settled',
])

/**
 * 로그 분류 이름의 공백을 정리하고 빈 이름을 거부합니다.
 * Trims the log label and rejects empty labels.
 */
function normalizeLogLabel(logLabel: string): string {
  const normalized = logLabel.trim()

  if (!normalized)
    throw new Error('Runtime telemetry logLabel must not be empty.')

  return normalized
}

/**
 * 에이전트 필터를 복사하며, 생략된 필터는 전체 에이전트를 의미합니다.
 * Copies the agent filter; an omitted filter represents all agents.
 */
function createAgentFilter(
  agents: readonly string[] | undefined,
): ReadonlySet<string> | undefined {
  if (agents === undefined) return

  return new Set(agents)
}

/**
 * 이벤트의 에이전트가 설정된 필터에 포함되는지 판별합니다.
 * Checks whether the event's agent matches the configured filter.
 */
function matchesAgentFilter(
  observation: FlueObservation,
  agents: ReadonlySet<string> | undefined,
): boolean {
  if (agents === undefined) return true

  if (!observation.agentName) return false

  return agents.has(observation.agentName)
}

/**
 * 실행 이벤트를 서로 연결할 수 있도록 공통 식별자와 발생 시각을 추출합니다.
 * Extracts shared identifiers and timestamps for correlating execution events.
 */
function extractCorrelationFields(
  observation: FlueObservation,
  logLabel: string,
): Record<string, unknown> {
  return {
    event: logLabel,
    type: observation.type,
    timestamp: observation.timestamp,
    agentName: observation.agentName,
    instanceId: observation.instanceId,
    conversationId: observation.conversationId,
    submissionId: observation.submissionId,
    session: observation.session,
    parentSession: observation.parentSession,
    operationId: observation.operationId,
    taskId: observation.taskId,
    toolCallId: observation.toolCallId,
  }
}

/**
 * 이벤트에 존재하는 도구·위임 대상, 소요 시간, 오류 여부와 종료 상태를 추출합니다.
 * Extracts available tool, delegate, duration, error, and settlement fields.
 */
function extractExecutionFields(
  observation: FlueObservation,
): Record<string, unknown> {
  const fields: Record<string, unknown> = {}

  if (observation.type === 'tool' || observation.type === 'tool_start')
    fields.tool = observation.toolName

  if (observation.type === 'task' || observation.type === 'task_start')
    fields.agent = observation.agent

  if ('durationMs' in observation) fields.durationMs = observation.durationMs

  if ('isError' in observation) fields.isError = observation.isError

  if (observation.type === 'submission_settled')
    fields.outcome = observation.outcome

  return fields
}

/**
 * 모델 턴의 식별자와 완료 정보를 추출하며, 모델 이벤트가 아니면 빈 객체를 반환합니다.
 * Extracts model-turn identifiers and completion details, returning an empty object for other events.
 */
function extractModelFields(
  observation: FlueObservation,
): Record<string, unknown> {
  if (observation.type === 'turn_start') return { turnId: observation.turnId }

  if (observation.type !== 'turn') return {}

  return {
    turnId: observation.turnId,
    model: observation.request.requestedModel,
    provider: observation.request.providerId,
    usage: observation.response.usage,
    finishReason: observation.response.finishReason,
  }
}

/**
 * 관측 오류 정보를 우선 사용하고, 없으면 모델 응답 또는 요청 종료의 오류를 확인합니다.
 * Prefers observation error details, falling back to model-response or submission-settlement errors.
 *
 * @returns 선택된 오류 정보 또는 undefined. / The selected error details, or undefined.
 */
function resolveRuntimeError(observation: FlueObservation) {
  if (observation.errorInfo) return observation.errorInfo

  if (observation.type === 'turn') return observation.response.error

  if (observation.type === 'submission_settled') return observation.error
}

/**
 * 진단 메시지의 민감한 값을 정제하며, 메시지가 비어 있으면 undefined를 반환합니다.
 * Sanitizes sensitive values in diagnostic messages, returning undefined for empty messages.
 */
function sanitizeDiagnosticMessage(
  message: string | undefined,
): string | undefined {
  if (!message) return

  return sanitizeError(message)
}

/**
 * 오류 유형·이름·정제된 메시지를 추출하며, 오류가 없으면 빈 객체를 반환합니다.
 * Extracts the error type, name, and sanitized message, returning an empty object when no error exists.
 */
function extractErrorFields(
  observation: FlueObservation,
): Record<string, unknown> {
  const error = resolveRuntimeError(observation)

  if (!error) return {}

  return {
    error: {
      type: error.type,
      name: error.name,
      message: sanitizeDiagnosticMessage(error.message),
    },
  }
}

/**
 * 허용된 이벤트의 진단 필드만 조합합니다. 전체 모델 요청·도구 인자·결과·추론은 포함하지 않습니다.
 * Combines allowlisted diagnostic fields without full model requests, tool arguments, results, or reasoning.
 *
 * @returns 로그 요약 또는 대상이 아닌 이벤트의 경우 undefined. / A log summary, or undefined for unsupported events.
 */
export function summarizeRuntimeEvent(
  observation: FlueObservation,
  logLabel = 'agent.runtime',
): Record<string, unknown> | undefined {
  if (!supportedEventTypes.has(observation.type)) return

  return {
    ...extractCorrelationFields(observation, normalizeLogLabel(logLabel)),
    ...extractExecutionFields(observation),
    ...extractModelFields(observation),
    ...extractErrorFields(observation),
  }
}

/**
 * 실행 오류 또는 실패·취소 종료 상태인지 판별합니다.
 * Checks for execution errors or failed or aborted settlement outcomes.
 */
function isFailedExecution(summary: Record<string, unknown>): boolean {
  return (
    Boolean(summary.isError) ||
    summary.outcome === 'failed' ||
    summary.outcome === 'aborted'
  )
}

/**
 * 요약을 JSON 로그로 출력합니다. 실패·취소는 error, 나머지는 info 수준을 사용합니다.
 * Writes a JSON log at error level for failures or aborts, and at info level otherwise.
 */
function writeRuntimeLog(
  summary: Record<string, unknown>,
  logger: RuntimeTelemetryLogger,
): void {
  const line = JSON.stringify(summary)

  if (isFailedExecution(summary)) {
    logger.error(line)

    return
  }
  logger.info(line)
}

/**
 * 설정된 필터와 출력 대상을 사용하는 콜백을 생성합니다. 이 함수만으로는 구독하지 않습니다.
 * Creates a callback with configured filters and a logger without registering a subscription.
 */
export function createRuntimeTelemetryObserver(
  options: RuntimeTelemetryOptions = {},
): (observation: FlueObservation) => void {
  const logLabel = normalizeLogLabel(options.logLabel ?? 'agent.runtime')
  const agents = createAgentFilter(options.agents)
  const eventTypes = new Set<FlueObservation['type']>(
    options.eventTypes ?? supportedEventTypes,
  )
  const logger = options.logger ?? console

  /**
   * 선택된 에이전트·이벤트를 요약하고 지정된 출력 대상에 기록합니다.
   * Summarizes selected agent events and writes them to the configured logger.
   */
  return function logObservedRuntimeEvent(observation: FlueObservation): void {
    if (!matchesAgentFilter(observation, agents)) return

    if (!eventTypes.has(observation.type)) return
    const summary = summarizeRuntimeEvent(observation, logLabel)

    if (!summary) return
    writeRuntimeLog(summary, logger)
  }
}

/**
 * Flue 런타임 로그를 명시적으로 구독합니다. 앱 시작 시 모듈 수준에서 한 번 호출합니다.
 * Explicitly subscribes to Flue runtime logging. Call once at module scope during application startup.
 *
 * @returns 구독 해제 함수. / The unsubscribe function.
 */
export function registerRuntimeTelemetry(
  options: RuntimeTelemetryOptions = {},
): () => void {
  return observe(createRuntimeTelemetryObserver(options))
}
