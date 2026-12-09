import assert from 'node:assert/strict'
import test from 'node:test'
import { createModels } from '@earendil-works/pi-ai'
import { createLitellmProvider } from '../workers/providers/createLitellmProvider.ts'
import { createLitellmFetch } from '../workers/providers/litellmFetch.ts'

function createRegistry(litellmFetch) {
  const registry = createModels({
    authContext: {
      env: async () => undefined,
      fileExists: async () => false,
    },
  })
  registry.setProvider(createLitellmProvider(litellmFetch))

  return registry
}

test('the LiteLLM provider is configured in the real registry without any environment API key', async () => {
  const registry = createRegistry(() =>
    assert.fail('auth resolution must not invoke a model'),
  )
  const auth = await registry.getAuth('illuwa')
  assert.equal(auth.source, 'LiteLLM app key')
  assert.equal(auth.auth.apiKey, 'app-key')
  assert.ok(await registry.checkAuth('illuwa'))
  assert.deepEqual(
    (await registry.getAvailable('illuwa')).map((entry) => entry.id),
    ['talk'],
  )
})

test('registry dispatch reaches the gateway with the app key and decodes its stream', async () => {
  let calls = 0
  const litellmFetch = createLitellmFetch(
    () => ({ baseUrl: 'https://models.example.test/v1', apiKey: 'sk-test' }),
    async (url, init) => {
      calls++
      assert.equal(url, 'https://models.example.test/v1/chat/completions')
      assert.equal(init.headers.get('authorization'), 'Bearer sk-test')
      const body = JSON.parse(init.body)
      assert.equal(body.model, 'talk')
      assert.equal(body.stream, true)
      const chunks = [
        {
          choices: [
            {
              index: 0,
              delta: { role: 'assistant', content: 'OK' },
              finish_reason: null,
            },
          ],
        },
        {
          choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        },
      ]

      return new Response(
        chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join('') +
          'data: [DONE]\n\n',
        {
          headers: { 'Content-Type': 'text/event-stream' },
        },
      )
    },
  )
  const registry = createRegistry(litellmFetch)
  const requestedModel = registry.getModel('illuwa', 'talk')
  const result = await registry.completeSimple(
    requestedModel,
    {
      messages: [{ role: 'user', content: 'Hello', timestamp: Date.now() }],
    },
    { maxRetries: 0 },
  )
  assert.equal(result.stopReason, 'stop', result.errorMessage)
  assert.equal(result.content[0].text, 'OK')
  assert.equal(calls, 1)
})
