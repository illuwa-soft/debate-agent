import { defineTool } from '@flue/runtime'
import * as v from 'valibot'

const BRAVE_URL = 'https://api.search.brave.com/res/v1/web/search'
const TIMEOUT_MS = 10_000

type Source = { title: string; url: string; excerpt: string }
type BraveResult = {
  title?: string
  url?: string
  description?: string
  extra_snippets?: string[]
}

const requestSignal = (signal?: AbortSignal) => {
  if (!signal) {
    return AbortSignal.timeout(TIMEOUT_MS)
  }

  return AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])
}

const toSources = (results: BraveResult[]): Source[] =>
  results
    .filter((item) => Boolean(item.url && item.title))
    .slice(0, 5)
    .map((item) => ({
      title: item.title ?? '',
      url: item.url ?? '',
      excerpt: [item.description, ...(item.extra_snippets ?? [])]
        .filter(Boolean)
        .join('\n')
        .slice(0, 4000),
    }))

/** 검색어 하나를 Brave로 검색합니다. 실패는 던지지 않고 결과로 돌려줍니다. / Never throws: failures become `{query, error}`. */
const searchOne = async (query: string, signal?: AbortSignal) => {
  const key = process.env.BRAVE_API_KEY

  if (!key) {
    return { query, error: '검색 설정이 없어 검색하지 못했어요.' }
  }

  try {
    const params = new URLSearchParams({
      q: query,
      count: '5',
      extra_snippets: 'true',
    })
    const response = await fetch(`${BRAVE_URL}?${params}`, {
      headers: { accept: 'application/json', 'x-subscription-token': key },
      signal: requestSignal(signal),
    })

    if (!response.ok) {
      return { query, error: `검색 서비스 오류 (${response.status})` }
    }
    const body = (await response.json()) as {
      web?: { results?: BraveResult[] }
    }

    return { query, results: toSources(body.web?.results ?? []) }
  } catch (error) {
    signal?.throwIfAborted()

    return {
      query,
      error: `검색 서비스에 연결하지 못했어요: ${String(error).slice(0, 200)}`,
    }
  }
}

/** 메인이 사용할 Brave 웹 검색 도구입니다. / Brave web-search tool owned by the main agent. */
export const webSearchTool = defineTool({
  name: 'web_search',
  description:
    '검색어 목록을 웹에서 검색한다. 검색어마다 {query, results: [{title, url, excerpt}]} 또는 실패 시 {query, error}를 반환한다.',
  input: v.object({
    queries: v.pipe(
      v.array(v.pipe(v.string(), v.minLength(1))),
      v.minLength(1),
      v.maxLength(5),
    ),
  }),
  async run(ctx) {
    const output = await Promise.all(
      ctx.data.queries.map((query) => searchOne(query, ctx.signal)),
    )

    return { output }
  },
})
