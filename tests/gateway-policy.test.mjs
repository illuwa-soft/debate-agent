import assert from 'node:assert/strict'
import test from 'node:test'
import { createInstance } from 'i18next'
import ICU from 'i18next-icu'
import ko from '../app/i18n/messages/ko.ts'
import { createModels } from '@earendil-works/pi-ai'
import { createAiBindingFetch } from '../workers/providers/aiBindingFetch.ts'
import { createAiBindingProvider } from '../workers/providers/createAiBindingProvider.ts'
import {
  isGatewayPolicyBlock,
  SERVICE_POLICY_CODE,
} from '../workers/providers/gatewayPolicy.ts'
import { deriveDebateView } from '../app/features/debate/debate-view.ts'
import { createDebateStore } from '../app/features/debate/debate-store.ts'
import { debateErrorCopy } from '../app/features/debate/debate-error-copy.ts'
import { messages, progressPart } from './fixtures/debate-ui.mjs'

const i18n = createInstance()
await i18n.use(ICU).init({
  lng: 'ko',
  resources: { ko: { translation: ko } },
})
const t = i18n.t.bind(i18n)

const metadata = {
  anonymous_id: '613f652c-5817-40c2-ab00-0b38308374a9',
  network_id: 'a'.repeat(64),
}
const request = () =>
  new Request('https://ai-binding.invalid/v1/chat/completions', {
    method: 'POST',
    body: JSON.stringify({ model: 'dynamic/mix', messages: [] }),
  })

test('only documented policy signals are classified, never generic status codes, dates or topic words', () => {
  for (const error of [
    { errors: [{ code: 2016 }] },
    { error: { code: '2017' } },
    new Error('AI_ERROR: 2016: Prompt blocked due to security configurations'),
    new Error('Response blocked due to security configurations'),
    { cause: { code: SERVICE_POLICY_CODE } },
    `403 ${SERVICE_POLICY_CODE}`,
    JSON.stringify({ errors: [{ code: 2016 }] }),
    JSON.stringify({ error: { code: '2017' } }),
  ])
    assert.equal(isGatewayPolicyBlock(error), true)
  for (const error of [
    '서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.',
    { status: 403, message: 'Forbidden' },
    { code: 2042 },
    { status: 429, code: 'model_cooldown' },
    '2016년 정치·선거 관련 질문',
    new Error('Gateway guardrails are temporarily unavailable'),
    JSON.stringify({ status: 403, message: 'Forbidden' }),
    JSON.stringify({ year: 2016 }),
    null,
  ])
    assert.equal(isGatewayPolicyBlock(error), false)
  const cycle = {}
  cycle.cause = cycle
  assert.equal(isGatewayPolicyBlock(cycle), false)
})

test('thrown errors and JSON rejections, including HTTP success envelopes, normalize to a non-retryable response', async () => {
  for (const code of [2016, 2017]) {
    for (const run of [
      async () => {
        throw new Error(
          `${code}: Prompt blocked due to security configurations`,
        )
      },
      async () =>
        Response.json(
          { errors: [{ code, message: 'provider details must not leak' }] },
          { status: 400 },
        ),
      async () =>
        Response.json({ errors: [{ code, message: 'provider details' }] }),
    ]) {
      const bindingFetch = createAiBindingFetch(run, () => metadata)
      const response = await bindingFetch(request())
      assert.equal(response.status, 403)
      assert.deepEqual(await response.json(), {
        error: {
          code: SERVICE_POLICY_CODE,
          type: SERVICE_POLICY_CODE,
          message: 'service_policy_blocked',
        },
      })
    }
  }
})

test('successful JSON payloads and streaming responses pass through unchanged', async () => {
  for (const original of [
    Response.json({ choices: [{ message: { content: 'OK' } }] }),
    new Response('data: [DONE]\n\n', {
      headers: { 'Content-Type': 'text/event-stream' },
    }),
  ]) {
    const bindingFetch = createAiBindingFetch(
      async () => original,
      () => metadata,
    )
    assert.equal(await bindingFetch(request()), original)
    assert.equal(original.bodyUsed, false)
  }
})

test('HTTP-success policy errors reach the real SDK and UI without losing the rejection reason', async () => {
  let calls = 0
  const bindingFetch = createAiBindingFetch(
    async () => {
      calls++
      return Response.json({ errors: [{ code: 2017 }] })
    },
    () => metadata,
  )
  const registry = createModels({
    authContext: { env: async () => undefined, fileExists: async () => false },
  })
  registry.setProvider(createAiBindingProvider(bindingFetch))
  const result = await registry.completeSimple(
    registry.getModel('illuwa', 'dynamic/mix'),
    { messages: [{ role: 'user', content: 'test', timestamp: Date.now() }] },
  )
  assert.equal(result.stopReason, 'error')
  assert.ok(result.errorMessage.includes('service_policy_blocked'))
  assert.equal(calls, 1)
  const view = deriveDebateView(messages([]), [
    {
      submissionId: 'submission-1',
      outcome: 'failed',
      error: { type: 'operation_failed', message: result.errorMessage },
    },
  ])
  const store = createDebateStore('current')
  store.getState().sync({ conversationId: 'current', view, status: 'idle' })
  assert.deepEqual(debateErrorCopy(store.getState().error, t), {
    heading: '상담을 진행할 수 없어요.',
    description: '서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.',
    retry: false,
  })
})

test('unrelated 403s and supplier failures keep their original response and are not labeled as policy blocks', async () => {
  const original = Response.json(
    {
      errors: [
        { code: 2042, message: 'AI Gateway is not enabled for this account' },
      ],
    },
    { status: 403 },
  )
  const bindingFetch = createAiBindingFetch(
    async () => original,
    () => metadata,
  )
  assert.equal(await bindingFetch(request()), original)
  assert.equal((await original.json()).errors[0].code, 2042)
})

test('real provider registry preserves the policy message without retry; settlement, store and UI keep safe copy', async () => {
  let calls = 0
  const bindingFetch = createAiBindingFetch(
    async () => {
      calls++
      throw new Error(
        'AI_ERROR: 2016: Prompt blocked due to security configurations',
      )
    },
    () => metadata,
  )
  const registry = createModels({
    authContext: { env: async () => undefined, fileExists: async () => false },
  })
  registry.setProvider(createAiBindingProvider(bindingFetch))
  const result = await registry.completeSimple(
    registry.getModel('illuwa', 'dynamic/mix'),
    {
      messages: [
        { role: 'user', content: 'test-only prompt', timestamp: Date.now() },
      ],
    },
  )
  assert.equal(result.stopReason, 'error')
  assert.ok(result.errorMessage.includes('service_policy_blocked'))
  assert.equal(calls, 1)
  const view = deriveDebateView(messages([]), [
    {
      submissionId: 'submission-1',
      outcome: 'failed',
      error: {
        type: 'operation_failed',
        message: `direct failed: ${result.errorMessage}`,
      },
    },
  ])
  assert.equal(view.phase, 'error')
  assert.equal(view.failure, 'service_policy_blocked')
  const store = createDebateStore('current')
  store.getState().sync({ conversationId: 'current', view, status: 'idle' })
  assert.equal(store.getState().error, 'service_policy_blocked')
  const copy = debateErrorCopy(store.getState().error, t)
  assert.equal(
    copy.description,
    '서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.',
  )
  assert.equal(copy.retry, false)
  assert.equal(copy.description.includes('2016'), false)
})

test('child-task policy failures are normalized too, while stale settlements cannot block another conversation', () => {
  const view = deriveDebateView(
    messages([
      progressPart({
        status: 'failed',
        runStatus: 'error',
        message: 'Response blocked due to security configurations',
      }),
    ]),
    [],
  )
  assert.equal(view.failure, 'service_policy_blocked')
  const current = deriveDebateView(messages([], 'new-submission'), [
    {
      submissionId: 'old-submission',
      outcome: 'failed',
      error: { code: 2016 },
    },
  ])
  assert.equal(current.failure, undefined)
})

test('quota and transient failure copy retain their existing retry guidance', () => {
  assert.equal(debateErrorCopy('429', t, '2026-11-10T01:00:00Z').retry, true)
  assert.equal(debateErrorCopy('model_cooldown', t).retry, true)
  assert.equal(
    debateErrorCopy('Forbidden', t).description.includes('안전 정책'),
    false,
  )
})
