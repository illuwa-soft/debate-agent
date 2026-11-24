import assert from 'node:assert/strict'
import test from 'node:test'
import { webSearchTool } from '../workers/agents/webSearch.ts'
import { bindConversationData } from '../workers/identity/conversationData.ts'

const search = (queries, locale = 'ko') => {
  const storage = {}
  bindConversationData(storage, {
    anonymous_id: '613f652c-5817-40c2-ab00-0b38308374a9',
    network_id: 'a'.repeat(64),
    locale,
  })
  return webSearchTool(storage).run({ data: { queries } })
}

const withFetch = async (fake, body) => {
  const original = globalThis.fetch
  process.env.BRAVE_API_KEY = 'test-key'
  globalThis.fetch = fake
  try {
    return await body()
  } finally {
    globalThis.fetch = original
    delete process.env.BRAVE_API_KEY
  }
}

test('every Brave query uses the bound conversation language and all countries', async () => {
  for (const [locale, searchLang] of [
    ['ko', 'ko'],
    ['en', 'en'],
    ['ja', 'ja'],
    ['zh-Hant', 'zh-hant'],
    ['zh-Hans', 'zh-hans'],
  ]) {
    const requests = []
    await withFetch(
      async (url) => {
        requests.push(new URL(url))
        return Response.json({ web: { results: [] } })
      },
      () => search(['첫 검색어', '다음 검색어'], locale),
    )
    assert.equal(requests.length, 2)
    for (const { searchParams } of requests) {
      assert.equal(searchParams.get('search_lang'), searchLang)
      assert.equal(searchParams.get('country'), 'ALL')
      assert.equal(searchParams.has('ui_lang'), false)
    }
  }
})

// 검색 서버에 닿지 못해도 상담 전체가 실패하지 않아야 합니다. (search.illuwa.click DNS 장애 회귀)
test('unreachable search service becomes a per-query error instead of throwing', async () => {
  const { output } = await withFetch(
    async () => {
      throw new TypeError('fetch failed: getaddrinfo ENOTFOUND')
    },
    () => search(['재택근무 연구']),
  )

  assert.equal(output.length, 1)
  assert.equal(output[0].query, '재택근무 연구')
  assert.match(output[0].error, /연결하지 못했어요/)
})

test('missing key and HTTP failures are reported, not thrown', async () => {
  assert.match((await search(['a'])).output[0].error, /검색 설정/)

  const { output } = await withFetch(
    async () => new Response('busy', { status: 429 }),
    () => search(['a']),
  )
  assert.match(output[0].error, /429/)
})

test('Brave results map to query results with title, url and excerpt', async () => {
  const { output } = await withFetch(
    async (url, init) => {
      assert.match(
        String(url),
        /api\.search\.brave\.com\/res\/v1\/web\/search\?q=a/,
      )
      assert.equal(init.headers['x-subscription-token'], 'test-key')

      return Response.json({
        web: {
          results: [
            {
              title: 'T',
              url: 'https://e.com',
              description: 'D',
              extra_snippets: ['S'],
              language: 'ja',
            },
            {
              title: 'Original',
              url: 'https://e.com/other',
              description: 'Text',
            },
            { title: 'no url' },
          ],
        },
      })
    },
    () => search(['a']),
  )

  assert.deepEqual(output, [
    {
      query: 'a',
      results: [
        { title: 'T', url: 'https://e.com', excerpt: 'D\nS', language: 'ja' },
        { title: 'Original', url: 'https://e.com/other', excerpt: 'Text' },
      ],
    },
  ])
})
