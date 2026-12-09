import assert from 'node:assert/strict'
import test from 'node:test'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'
import { createLitellmFetch as createFetch } from '../workers/providers/litellmFetch.ts'
import { createDebateStore } from '../app/features/debate/debate-store.ts'

const config = {
  baseUrl: 'https://models.example.test/v1/',
  apiKey: 'sk-test-app-key',
}

function createLitellmFetch(send) {
  return createFetch(() => config, send)
}

function completionRequest(body, signal) {
  return new Request('https://litellm.invalid/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer app-key' },
    body: JSON.stringify(body),
    signal,
  })
}

test('LiteLLM fetch sends chat/tool inputs to the gateway with the app key and preserves the SSE response', async () => {
  const inputs = {
    messages: [{ role: 'user', content: '안녕하세요' }],
    tools: [{ type: 'function', function: { name: 'search', parameters: {} } }],
    stream: true,
    stream_options: { include_usage: true },
  }
  const response = new Response('data: [DONE]\n\n', {
    headers: {
      'Content-Type': 'text/event-stream',
    },
  })
  const litellmFetch = createLitellmFetch(async (url, init) => {
    assert.equal(url, 'https://models.example.test/v1/chat/completions')
    assert.equal(init.method, 'POST')
    assert.equal(init.headers.get('authorization'), 'Bearer sk-test-app-key')
    assert.deepEqual(JSON.parse(init.body), { model: 'talk', ...inputs })

    return response
  })
  const result = await litellmFetch(
    completionRequest({ model: 'talk', ...inputs }),
  )
  assert.equal(result, response)
  assert.equal(await result.text(), 'data: [DONE]\n\n')
})

test('LiteLLM fetch rejects unexpected models and a missing key without calling the gateway', async () => {
  const litellmFetch = createLitellmFetch(() =>
    assert.fail('must not call the gateway'),
  )
  await assert.rejects(
    litellmFetch(completionRequest({ model: 'other' })),
    /only supports talk/,
  )
  const unconfigured = createFetch(
    () => ({ baseUrl: config.baseUrl, apiKey: '' }),
    () => assert.fail('must not call the gateway'),
  )
  await assert.rejects(
    unconfigured(completionRequest({ model: 'talk', messages: [] })),
    /not configured/,
  )
})

test('LiteLLM fetch propagates network failures', async () => {
  const failingFetch = createLitellmFetch(async () => {
    throw new Error('gateway unavailable')
  })
  await assert.rejects(
    failingFetch(completionRequest({ model: 'talk', messages: [] })),
    /gateway unavailable/,
  )
})

test('LiteLLM fetch does not dispatch an already cancelled request', async () => {
  const controller = new AbortController()
  controller.abort()
  const litellmFetch = createLitellmFetch(() =>
    assert.fail('must not call the gateway'),
  )
  await assert.rejects(
    litellmFetch(completionRequest({ model: 'talk' }, controller.signal)),
    { name: 'AbortError' },
  )
})

test('LiteLLM fetch preserves 429, retry guidance and error body without turning provider quota into an anonymous-user limit', async () => {
  const response = Response.json(
    { error: { code: 'model_cooldown', message: 'Provider quota exhausted' } },
    {
      status: 429,
      headers: { 'Retry-After': '60' },
    },
  )
  const litellmFetch = createLitellmFetch(async () => response)
  const result = await litellmFetch(
    completionRequest({ model: 'talk', messages: [] }),
  )
  assert.equal(result.status, 429)
  assert.equal(result.headers.get('retry-after'), '60')
  assert.equal((await result.json()).error.code, 'model_cooldown')
})

test('the existing FE alert state preserves a Gateway limit error', async () => {
  const store = createDebateStore('limit-test')
  store.getState().connect(async () => {
    throw new Error('429: request limit exceeded')
  })
  store.getState().setInput('상담 요청')
  await store.getState().submit()
  assert.equal(store.getState().error, '429: request limit exceeded')
  assert.equal(store.getState().board.phase, 'error')
  assert.equal(store.getState().busy, false)
})

test('the existing SDK decodes gateway SSE tool calls and usage', async () => {
  const litellmFetch = createLitellmFetch(async (_url, init) => {
    const inputs = JSON.parse(init.body)
    assert.equal(inputs.model, 'talk')
    assert.equal(inputs.stream, true)
    assert.equal(inputs.tools[0].function.name, 'search')
    const chunks = [
      {
        choices: [
          {
            index: 0,
            delta: {
              role: 'assistant',
              tool_calls: [
                {
                  index: 0,
                  id: 'call-1',
                  type: 'function',
                  function: { name: 'search', arguments: '{"query":"test"}' },
                },
              ],
            },
            finish_reason: null,
          },
        ],
      },
      {
        choices: [{ index: 0, delta: {}, finish_reason: 'tool_calls' }],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
      },
    ]

    return new Response(
      chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join('') +
        'data: [DONE]\n\n',
      { headers: { 'Content-Type': 'text/event-stream' } },
    )
  })
  const events = openAICompletionsApi().streamSimple(
    {
      id: 'talk',
      name: 'Mix',
      api: 'openai-completions',
      provider: 'illuwa',
      baseUrl: 'https://litellm.invalid/v1',
      reasoning: false,
      input: ['text'],
      contextWindow: 1_048_576,
      maxTokens: 65_536,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    },
    {
      messages: [
        {
          role: 'system',
          content: '',
          timestamp: Date.now(),
          toolsAdded: [
            {
              name: 'search',
              description: 'Search',
              parameters: {
                type: 'object',
                properties: { query: { type: 'string' } },
                required: ['query'],
              },
            },
          ],
        },
        { role: 'user', content: 'Search', timestamp: Date.now() },
      ],
    },
    { apiKey: 'app-key', fetch: litellmFetch },
  )
  const result = await events.result()
  assert.equal(result.stopReason, 'toolUse', result.errorMessage)
  assert.deepEqual(result.content[0].arguments, { query: 'test' })
  assert.equal(result.usage.input, 10)
  assert.equal(result.usage.output, 5)
})
