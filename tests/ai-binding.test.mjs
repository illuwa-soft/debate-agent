import assert from 'node:assert/strict'
import test from 'node:test'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'
import { createAiBindingFetch as createBindingFetch } from '../workers/providers/aiBindingFetch.ts'
import { createDebateStore } from '../app/features/debate/debate-store.ts'

const metadata = {
  anonymous_id: '613f652c-5817-40c2-ab00-0b38308374a9',
  network_id: 'a'.repeat(64),
}

function createAiBindingFetch(run) {
  return createBindingFetch(run, () => metadata)
}

function completionRequest(body, signal) {
  return new Request('https://ai-binding.invalid/v1/chat/completions', {
    method: 'POST',
    body: JSON.stringify(body),
    signal,
  })
}

test('AI binding forwards chat/tool inputs to default and preserves the SSE response', async () => {
  const inputs = {
    messages: [{ role: 'user', content: '안녕하세요' }],
    tools: [{ type: 'function', function: { name: 'search', parameters: {} } }],
    stream: true,
    stream_options: { include_usage: true },
  }
  const response = new Response('data: [DONE]\n\n', {
    headers: {
      'Content-Type': 'text/event-stream',
      'cf-aig-model': 'routed-model',
    },
  })
  const bindingFetch = createAiBindingFetch(async (model, body, options) => {
    assert.equal(model, 'dynamic/mix')
    assert.deepEqual(body, inputs)
    assert.deepEqual(options, {
      gateway: { id: 'default', metadata },
      returnRawResponse: true,
    })

    return response
  })
  const result = await bindingFetch(
    completionRequest({ model: 'dynamic/mix', ...inputs }),
  )
  assert.equal(result, response)
  assert.equal(await result.text(), 'data: [DONE]\n\n')
})

test('AI binding rejects unexpected models without calling the binding', async () => {
  const bindingFetch = createAiBindingFetch(() =>
    assert.fail('must not call AI'),
  )
  await assert.rejects(
    bindingFetch(completionRequest({ model: 'other' })),
    /dynamic\/mix/,
  )
})

test('AI binding propagates failures and rejects non-response results', async () => {
  const request = () =>
    completionRequest({ model: 'dynamic/mix', messages: [] })
  const failingFetch = createAiBindingFetch(async () => {
    throw new Error('gateway unavailable')
  })
  await assert.rejects(failingFetch(request()), /gateway unavailable/)
  const invalidFetch = createAiBindingFetch(async () => ({}))
  await assert.rejects(invalidFetch(request()), /raw response/)
})

test('AI binding does not dispatch an already cancelled request', async () => {
  const controller = new AbortController()
  controller.abort()
  const bindingFetch = createAiBindingFetch(() =>
    assert.fail('must not call AI'),
  )
  await assert.rejects(
    bindingFetch(
      completionRequest({ model: 'dynamic/mix' }, controller.signal),
    ),
    { name: 'AbortError' },
  )
})

test('binding preserves 429, retry guidance and error body without turning provider quota into an anonymous-user limit', async () => {
  const response = Response.json(
    { error: { code: 'model_cooldown', message: 'Provider quota exhausted' } },
    {
      status: 429,
      headers: { 'Retry-After': '60' },
    },
  )
  const bindingFetch = createAiBindingFetch(async () => response)
  const result = await bindingFetch(
    completionRequest({ model: 'dynamic/mix', messages: [] }),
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

test('the existing SDK decodes binding SSE tool calls and usage', async () => {
  const bindingFetch = createAiBindingFetch(async (modelId, inputs) => {
    assert.equal(modelId, 'dynamic/mix')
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
      id: 'dynamic/mix',
      name: 'Mix',
      api: 'openai-completions',
      provider: 'illuwa',
      baseUrl: 'https://ai-binding.invalid/v1',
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
    { apiKey: 'binding', fetch: bindingFetch },
  )
  const result = await events.result()
  assert.equal(result.stopReason, 'toolUse', result.errorMessage)
  assert.deepEqual(result.content[0].arguments, { query: 'test' })
  assert.equal(result.usage.input, 10)
  assert.equal(result.usage.output, 5)
})
