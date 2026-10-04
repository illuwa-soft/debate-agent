import type { FlueLogger } from '@flue/runtime'
import * as v from 'valibot'

/** 업무별 이벤트가 확장할 공통 진행 형식. / Shared progress fields extended by domain-specific events. */
export const ProgressEventSchema = v.object({
  version: v.literal(1),
  eventId: v.string(),
  runId: v.string(),
  timestamp: v.string(),
  stage: v.string(),
  actor: v.string(),
  status: v.picklist(['started', 'waiting', 'completed', 'failed', 'ignored']),
  runStatus: v.optional(v.string()),
  tool: v.string(),
  toolCallId: v.string(),
  durationMs: v.number(),
  code: v.optional(v.string()),
  message: v.optional(v.string()),
})
export type ProgressEvent = v.InferOutput<typeof ProgressEventSchema>
export type ProgressEventValidator = v.GenericSchema<unknown, ProgressEvent>
export type ProgressMeta<Event extends ProgressEvent> = Omit<
  Event,
  'version' | 'eventId' | 'timestamp' | 'toolCallId' | 'durationMs'
>
export type ProgressContext = {
  toolCallId: string
  log: FlueLogger
  signal?: AbortSignal
}
export type PublishProgress<Event extends ProgressEvent> = (
  event: Event,
) => void
export type ProgressRecord<Output, Event extends ProgressEvent> = {
  output: Output
  event: Event
}
/** 동기 값 또는 비동기 결과를 반환하는 업무 콜백. / Domain callback returning a value or an asynchronous result. */
export type ProgressComputation<Output> = () => Output | PromiseLike<Output>

/** JSON 로그 문자열을 받는 출력 대상. / A destination for JSON log strings. */
export type ProgressLogger = {
  info(message: string): void
  error(message: string): void
}

/** 업무별 진행 보고 구현이 반드시 따르는 규약. / Required contract for domain-specific progress adapters. */
export type ProgressAdapter<Schema extends ProgressEventValidator, Failure> = {
  /** 진행 이벤트의 런타임 검증 스키마. / Runtime validation schema for progress events. */
  readonly eventSchema: Schema
  /** 업무 결과를 진행 필드로 해석합니다. / Maps domain outputs to progress fields. */
  readonly resolveProgress: (
    meta: ProgressMeta<v.InferOutput<Schema>>,
    output: unknown,
  ) => ProgressMeta<v.InferOutput<Schema>>
  /** 처리할 업무 오류를 실패 값으로 변환하며, 처리할 수 없는 오류는 다시 던집니다. / Converts handled domain errors to failures and rethrows unhandled errors. */
  readonly toFailure: (
    error: unknown,
    ctx: ProgressContext,
    meta: ProgressMeta<v.InferOutput<Schema>>,
  ) => Failure
}

/** 어댑터와 전송 설정을 분리한 진행 보고 옵션. / Reporting options separating the adapter from output configuration. */
export type ProgressReporterOptions<
  Schema extends ProgressEventValidator,
  Failure,
> = {
  /** 필수 업무 어댑터. 스키마만 전달하는 우회 경로는 제공하지 않습니다. / Required domain adapter; schema-only configuration is not supported. */
  adapter: ProgressAdapter<Schema, Failure>
  /** FE 전송 등 호출자가 제공하는 발행 함수. / Caller-provided publishing function, such as a client data writer. */
  publish: PublishProgress<v.InferOutput<Schema>>
  /** 로그 분류 이름이며 FE 데이터 이름과는 별개입니다. / Log label, independent of the client data-part name. */
  logLabel?: string
  /** 기본 출력 대상은 console입니다. / Defaults to console. */
  logger?: ProgressLogger
}

/**
 * 지정된 이벤트 스키마로 FE 데이터 봉투를 구성합니다. 기존 최대 200개 형식을 지원합니다.
 * Builds the client envelope schema and supports the existing limit of 200 events.
 */
export function createProgressSchema<Schema extends ProgressEventValidator>(
  eventSchema: Schema,
) {
  return v.object({
    version: v.literal(1),
    events: v.pipe(v.array(eventSchema), v.maxLength(200)),
  })
}

/**
 * 로그 분류 이름을 정규화하고 빈 이름을 거부합니다.
 * Normalizes the log label and rejects empty labels.
 */
function normalizeLogLabel(logLabel: string): string {
  const normalized = logLabel.trim()

  if (!normalized)
    throw new Error('Progress reporter logLabel must not be empty.')

  return normalized
}

/**
 * JavaScript 호출자도 필수 어댑터 항목을 빠뜨리면 생성 시점에 실패하도록 검사합니다.
 * Rejects missing adapter members at construction time, including calls from JavaScript.
 */
function assertProgressAdapter<Schema extends ProgressEventValidator, Failure>(
  adapter: ProgressAdapter<Schema, Failure>,
): void {
  if (!adapter?.eventSchema)
    throw new TypeError('Progress adapter requires eventSchema.')

  if (typeof adapter.resolveProgress !== 'function')
    throw new TypeError('Progress adapter requires resolveProgress().')

  if (typeof adapter.toFailure !== 'function')
    throw new TypeError('Progress adapter requires toFailure().')
}

/**
 * 취소와 시간 초과는 업무 오류 변환기를 거치지 않고 실행 계층에 전파합니다.
 * Propagates cancellation and timeouts without invoking the domain error converter.
 */
function rethrowExecutionInterruption(
  error: unknown,
  ctx: ProgressContext,
): void {
  ctx.signal?.throwIfAborted()

  if (!(error instanceof Error)) return

  if (error.name === 'AbortError' || error.name === 'TimeoutError') throw error
}

/**
 * 동기·비동기 업무 계산의 완료를 기다리고 처리 가능한 오류만 어댑터로 전달합니다.
 * Awaits synchronous or asynchronous domain work and delegates recoverable error conversion to the adapter.
 */
async function computeProgressOutput<
  Output,
  Schema extends ProgressEventValidator,
  Failure,
>(
  adapter: ProgressAdapter<Schema, Failure>,
  ctx: ProgressContext,
  meta: ProgressMeta<v.InferOutput<Schema>>,
  compute: ProgressComputation<Output>,
): Promise<Output | Failure> {
  ctx.signal?.throwIfAborted()
  try {
    const output = await compute()
    ctx.signal?.throwIfAborted()

    return output
  } catch (error) {
    rethrowExecutionInterruption(error, ctx)

    return adapter.toFailure(error, ctx, meta)
  }
}

/**
 * 결과와 검증된 이벤트를 묶습니다. 저장·로그·발행은 수행하지 않아 step.do 안에서 사용할 수 있습니다.
 * Pairs an output with a validated event without storage, logging, or publishing, for use inside step.do.
 *
 * @param eventSchema 어댑터가 제공한 이벤트 스키마. / Event schema supplied by the adapter.
 * @param ctx 도구 실행 식별자. / Tool execution identity.
 * @param meta 어댑터가 해석한 진행 필드. / Progress fields resolved by the adapter.
 * @param output 업무 결과 또는 실패 값. / Domain output or failure value.
 * @param startedAt 처리 시작 시각. / Processing start time in milliseconds.
 */
function createProgressRecord<Output, Schema extends ProgressEventValidator>(
  eventSchema: Schema,
  ctx: Pick<ProgressContext, 'toolCallId'>,
  meta: ProgressMeta<v.InferOutput<Schema>>,
  output: Output,
  startedAt = Date.now(),
): ProgressRecord<Output, v.InferOutput<Schema>> {
  const progressEvent = v.parse(eventSchema, {
    ...meta,
    version: 1,
    eventId: `${ctx.toolCallId}:${meta.stage}:${meta.actor}:${meta.status}`,
    toolCallId: ctx.toolCallId,
    timestamp: new Date(startedAt).toISOString(),
    durationMs: Math.max(0, Date.now() - startedAt),
  })

  return { output, event: progressEvent }
}

/**
 * 진행 상태에 맞는 수준으로 Flue 로그와 설정된 JSON 로그를 기록합니다.
 * Writes the Flue log and configured JSON log at the level appropriate for the progress status.
 */
function writeProgressLog(
  log: FlueLogger,
  logger: ProgressLogger,
  logLabel: string,
  progressEvent: ProgressEvent,
): void {
  const line = JSON.stringify({ ...progressEvent, event: logLabel })

  if (progressEvent.status === 'failed') {
    log.error(logLabel, progressEvent)
    logger.error(line)

    return
  }
  log.info(logLabel, progressEvent)
  logger.info(line)
}

/**
 * 필수 어댑터로 업무 처리를 일원화하고 로그·발행 설정을 연결합니다.
 * Centralizes domain processing through a required adapter and connects logging and publishing options.
 */
export function createProgressReporter<
  Schema extends ProgressEventValidator,
  Failure,
>(options: ProgressReporterOptions<Schema, Failure>) {
  const adapter = options.adapter
  assertProgressAdapter(adapter)
  const logLabel = normalizeLogLabel(options.logLabel ?? 'agent.progress')
  const logger = options.logger ?? console

  /**
   * 이벤트를 검증한 후 로그와 발행 함수로 전달합니다. 취소·검증·출력 오류는 호출자에게 전파합니다.
   * Validates and sends an event to the logs and publisher, propagating cancellation, validation, and sink errors.
   */
  function reportProgress(
    ctx: ProgressContext,
    progressEvent: v.InferOutput<Schema>,
  ): void {
    ctx.signal?.throwIfAborted()
    const value = v.parse(adapter.eventSchema, progressEvent)
    writeProgressLog(ctx.log, logger, logLabel, value)
    options.publish(value)
  }

  /**
   * 체크포인트 밖에서 저장된 이벤트를 재발행하고 업무 결과를 그대로 반환합니다.
   * Republishes a recorded event outside its checkpoint and returns the domain output unchanged.
   */
  function publishResult<Output>(
    ctx: ProgressContext,
    record: ProgressRecord<Output, v.InferOutput<Schema>>,
  ) {
    reportProgress(ctx, record.event)

    return { output: record.output }
  }

  /**
   * 콜백 완료 후 오류 변환·상태 해석·검증을 거쳐 체크포인트 기록을 생성하며 발행하지 않습니다.
   * Awaits the callback, converts errors, resolves progress, and validates a checkpoint record without publishing it.
   *
   * @returns 동기 콜백에서도 await해야 하는 기록 Promise. / A record Promise that must be awaited even for synchronous callbacks.
   */
  async function recordResult<Output>(
    ctx: ProgressContext,
    meta: ProgressMeta<v.InferOutput<Schema>>,
    compute: ProgressComputation<Output>,
  ) {
    const startedAt = Date.now()
    const output = await computeProgressOutput(adapter, ctx, meta, compute)
    ctx.signal?.throwIfAborted()
    const progress = adapter.resolveProgress(meta, output)

    return createProgressRecord(
      adapter.eventSchema,
      ctx,
      progress,
      output,
      startedAt,
    )
  }

  return { recordResult, reportProgress, publishResult }
}
