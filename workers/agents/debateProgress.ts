import * as v from 'valibot'
import {
  DebateEventSchema,
  ErrorCodeSchema,
  FailureSchema,
  type DebateEvent,
  type Failure,
} from './contracts.ts'
import type {
  ProgressAdapter,
  ProgressContext,
  ProgressMeta,
  PublishProgress as ProgressPublisher,
} from './ProgressReporter.ts'
import { sanitizeError } from '../observability/sanitizeError.ts'

export type PublishProgress = ProgressPublisher<DebateEvent>
type DebateProgressMeta = ProgressMeta<DebateEvent>

/**
 * 토론 코드에서 지정한 오류 코드를 우선하고 스키마 오류와 기타 오류를 분류합니다.
 * Prefers a domain error code, then classifies schema validation and other errors.
 */
function resolveDebateErrorCode(error: unknown): Failure['code'] {
  const code = v.safeParse(ErrorCodeSchema, (error as { code?: unknown })?.code)

  if (code.success) return code.output

  if (error instanceof v.ValiError) return 'INVALID_OUTPUT'

  return 'TOOL_ERROR'
}

/**
 * 토론 실패 메시지를 추출하고 민감한 값을 정제합니다.
 * Extracts a debate failure message and sanitizes sensitive values.
 */
function describeDebateError(error: unknown): string {
  if (error instanceof Error) return sanitizeError(error.message)

  return sanitizeError(String(error))
}

/**
 * 공통 보고기가 전달한 업무 오류를 토론 실패 계약으로 변환합니다.
 * Converts a domain error supplied by the shared reporter into the debate failure contract.
 */
function createDebateFailure(
  error: unknown,
  ctx: ProgressContext,
  meta: DebateProgressMeta,
): Failure {
  return {
    status: 'error',
    runId: meta.runId,
    stage: meta.stage,
    actor: meta.actor,
    code: resolveDebateErrorCode(error),
    message: describeDebateError(error),
    toolCallId: ctx.toolCallId,
  }
}

/**
 * 업무 결과의 status만 읽고 객체가 아닌 값은 상태 없는 결과로 취급합니다.
 * Reads the domain result's status, treating non-object outputs as having no status.
 */
function readResultStatus(output: unknown): unknown {
  if (!output || typeof output !== 'object') return

  if ('status' in output) return output.status
}

/**
 * 토론 결과를 진행 상태로 해석합니다. 범용 보고기는 이 업무 규칙을 알지 못합니다.
 * Maps debate outcomes to progress fields; these business rules remain outside the shared reporter.
 */
function resolveDebateProgress(
  meta: DebateProgressMeta,
  output: unknown,
): DebateProgressMeta {
  const failure = v.safeParse(FailureSchema, output)

  if (failure.success)
    return {
      ...meta,
      status: 'failed' as const,
      runStatus: 'error' as const,
      code: failure.output.code,
      message: failure.output.message,
    }
  const resultStatus = readResultStatus(output)

  if (resultStatus === 'needs_evidence' && meta.actor === 'main') {
    return {
      ...meta,
      stage: 'search' as const,
      status: 'waiting' as const,
      runStatus: 'search' as const,
    }
  }

  if (resultStatus === 'ready')
    return { ...meta, runStatus: 'research' as const }

  if (resultStatus === 'complete')
    return {
      ...meta,
      status: 'completed' as const,
      runStatus: 'complete' as const,
    }

  return meta
}

/**
 * 토론 진행 보고의 단일 구현 진입점입니다. 공통 ProgressAdapter 규약을 컴파일 시 검사합니다.
 * The single implementation entry point for debate progress, checked against ProgressAdapter at compile time.
 */
export const debateProgressAdapter = {
  eventSchema: DebateEventSchema,
  resolveProgress: resolveDebateProgress,
  toFailure: createDebateFailure,
} satisfies ProgressAdapter<typeof DebateEventSchema, Failure>
