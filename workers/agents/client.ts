import * as v from 'valibot'
import {
  createProgressSchema,
  type ProgressEventValidator,
} from './ProgressReporter.ts'

/** 진행 데이터 이름과 업무별 스키마 설정. / Progress data-part name and domain event schema. */
export type ProgressReaderOptions<Schema extends ProgressEventValidator> = {
  dataPartName: string
  eventSchema: Schema
}

/**
 * 원시 스트림과 복원된 메시지 파트에서 데이터 이름을 추출합니다.
 * Extracts the data-part name from raw stream chunks or materialized message parts.
 */
function extractDataPartName(part: {
  type?: unknown
  name?: unknown
}): unknown {
  if (part.type === 'data-part') return part.name

  if (typeof part.type !== 'string' || !part.type.startsWith('data-')) return

  return part.type.slice(5)
}

/**
 * 기본 데이터 이름 또는 단계별 하위 이름인지 확인합니다.
 * Matches the configured data-part name or one of its stage-specific names.
 */
function matchesDataPartName(partName: unknown, dataPartName: string): boolean {
  if (typeof partName !== 'string') return false

  return partName === dataPartName || partName.startsWith(`${dataPartName}-`)
}

/**
 * 업무별 데이터 이름과 스키마로 브라우저에서도 사용할 수 있는 진행 파서를 생성합니다.
 * Creates a browser-safe progress reader with a configurable data-part name and event schema.
 */
export function createProgressReader<Schema extends ProgressEventValidator>(
  options: ProgressReaderOptions<Schema>,
) {
  const dataPartName = options.dataPartName.trim()

  if (!dataPartName)
    throw new Error('Progress reader dataPartName must not be empty.')
  const envelopeSchema = createProgressSchema(options.eventSchema)

  /**
   * 이름과 형식이 일치하는 진행 이벤트를 반환하며, 잘못된 입력은 undefined로 처리합니다.
   * Returns matching validated progress events, or undefined for unrelated or invalid input.
   */
  return function readProgress(
    value: unknown,
  ): v.InferOutput<Schema>[] | undefined {
    if (!value || typeof value !== 'object') return
    const part = value as { type?: unknown; name?: unknown; data?: unknown }

    if (!matchesDataPartName(extractDataPartName(part), dataPartName)) return
    const result = v.safeParse(envelopeSchema, part.data)

    if (!result.success) return

    return result.output.events
  }
}
