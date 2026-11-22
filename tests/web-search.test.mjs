import assert from 'node:assert/strict'
import test from 'node:test'
import { webSearchTool } from '../workers/agents/webSearch.ts'

const search = (queries) => webSearchTool.run({ data: { queries } })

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
      results: [{ title: 'T', url: 'https://e.com', excerpt: 'D\nS' }],
    },
  ])
})
