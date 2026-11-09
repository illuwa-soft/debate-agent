import assert from 'node:assert/strict'
import test from 'node:test'
import { createModels } from '@earendil-works/pi-ai'
import { createAiBindingProvider } from '../workers/providers/createAiBindingProvider.ts'
import { createAiBindingFetch } from '../workers/providers/aiBindingFetch.ts'

const metadata = {
  anonymous_id: '613f652c-5817-40c2-ab00-0b38308374a9',
  network_id: 'a'.repeat(64),
}

function createRegistry(bindingFetch) {
  const registry = createModels({
    authContext: {
      env: async () => undefined,
      fileExists: async () => false,
    },
  })
  registry.setProvider(createAiBindingProvider(bindingFetch))

  return registry
}

test('the binding provider is configured in the real registry without any environment API key', async () => {
  const registry = createRegistry(() =>
    assert.fail('auth resolution must not invoke a model'),
  )
  const auth = await registry.getAuth('illuwa')
  assert.equal(auth.source, 'Cloudflare AI binding')
  assert.equal(auth.auth.apiKey, 'binding')
  assert.ok(await registry.checkAuth('illuwa'))
  assert.deepEqual(
    (await registry.getAvailable('illuwa')).map((entry) => entry.id),
    ['dynamic/mix'],
  )
})

test('registry dispatch reaches the binding and decodes its stream with metadata intact', async () => {
  let calls = 0
  const bindingFetch = createAiBindingFetch(
    async (modelId, inputs, options) => {
      calls++
      assert.equal(modelId, 'dynamic/mix')
      assert.equal(inputs.stream, true)
      assert.deepEqual(options.gateway, { id: 'default', metadata })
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
    () => metadata,
  )
  const registry = createRegistry(bindingFetch)
  const requestedModel = registry.getModel('illuwa', 'dynamic/mix')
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
