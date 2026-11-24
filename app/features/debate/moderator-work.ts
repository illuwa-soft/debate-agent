import type { FlueConversationPart } from '@flue/react'
import type { Messages } from '../../i18n/messages/ko.ts'

type SearchReport = {
  query: string
  message: `searchReport.${keyof Messages['searchReport']}`
  count?: number
  failed: boolean
}

export type WorkEntry = {
  id: string
  title: string
  state: 'working' | 'done' | 'error'
  details: SearchReport[]
}

/** JSON 결과만 읽고 코드/임의 텍스트는 실행하거나 표시하지 않습니다. / Reads bounded JSON without evaluating tool code. */
function decodeResult(output: unknown): unknown {
  if (typeof output !== 'string') return output

  if (output.length > 200_000) return
  try {
    return JSON.parse(output)
  } catch {
    return
  }
}

/** 원시 오류를 노출하지 않고 확인 가능한 상태만 설명합니다. / Summarizes errors without leaking raw response bodies. */
function searchError(error: unknown): SearchReport['message'] | undefined {
  if (!error) return

  if (typeof error !== 'string') return 'searchReport.unavailable'
  const normalized = error.toLowerCase()

  if (normalized.includes('no results')) return 'searchReport.empty'

  if (normalized.includes('unauthorized') || normalized.includes('401'))
    return 'searchReport.unauthorized'

  if (normalized.includes('500')) return 'searchReport.failed'

  return 'searchReport.unavailable'
}

/** Code Mode가 반환한 검색어별 결과만 추립니다. / Extracts only recognized per-query search reports. */
function searchReports(output: unknown): SearchReport[] {
  const decoded = decodeResult(output)

  if (!Array.isArray(decoded)) return []

  return decoded.slice(0, 4).flatMap((entry: unknown): SearchReport[] => {
    if (
      !entry ||
      typeof entry !== 'object' ||
      !('query' in entry) ||
      typeof entry.query !== 'string'
    )
      return []
    const error = searchError('error' in entry && entry.error)
    const query = entry.query.slice(0, 500)

    if (error) return [{ query, message: error, failed: true }]

    if ('results' in entry && Array.isArray(entry.results))
      return [
        {
          query,
          message: 'searchReport.found',
          count: entry.results.length,
          failed: false,
        },
      ]

    return [
      {
        query,
        message: 'searchReport.reviewing',
        failed: false,
      },
    ]
  })
}

/** HTTP 성공 안에 담긴 검색 실패도 구분합니다. / Recognizes reported search failures inside successful transport responses. */
export function hasSearchErrors(output: unknown) {
  return searchReports(output).some((entry) => entry.failed)
}

/** 성공한 HTTP 응답 안의 업무 실패를 구분합니다. / Recognizes a domain failure inside a delivered tool result. */
function hasDomainFailure(output: unknown) {
  const result = decodeResult(output)

  return Boolean(
    result &&
    typeof result === 'object' &&
    'status' in result &&
    result.status === 'error',
  )
}

const toolTitles: Record<string, string> = {
  begin_debate: '주제와 두 입장 구성',
  task: '대변인·중재 작업 위임',
  validate_debate_result: '위임 결과와 근거 검증',
  provide_debate_evidence: '공유 검색 자료 정리',
  report_debate_dispatch_failure: '위임 오류 확인',
}

/** 알려진 공개 작업만 사람이 읽을 수 있는 이름으로 표시합니다. / Labels recognized public operations only. */
function operationTitle(toolName: string) {
  if (toolName === 'web_search') return '검색 서비스 호출'

  if (Object.hasOwn(toolTitles, toolName)) return toolTitles[toolName]
}

/** 기존 스트림에서 공개 메모와 작업 내역을 읽습니다. / Projects public text and tool activity, never reasoning parts. */
export function moderatorWork(parts: FlueConversationPart[]) {
  const entries = new Map<string, WorkEntry>()
  const tools = parts.filter((part) => part.type === 'dynamic-tool')
  tools.forEach((tool) => {
    const title = operationTitle(tool.toolName)

    if (!title) return
    const entry: WorkEntry = {
      id: tool.toolCallId,
      title,
      state: 'working',
      details: [],
    }

    if (tool.state === 'output-error') entry.state = 'error'

    if (tool.state === 'output-available') {
      entry.state = 'done'

      if (tool.toolName === 'web_search')
        entry.details = searchReports(tool.output)

      if (hasSearchErrors(tool.output) || hasDomainFailure(tool.output))
        entry.state = 'error'
    }
    entries.set(entry.id, entry)
  })
  const text = parts.filter((part) => part.type === 'text').at(-1)
  let note = text?.text.trim()

  if (note && ['{', '['].includes(note[0])) note = undefined

  return {
    entries: [...entries.values()],
    note: note?.slice(-280),
    streaming: text?.state === 'streaming',
  }
}
