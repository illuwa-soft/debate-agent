import assert from 'node:assert/strict'
import test from 'node:test'
import { createInstance } from 'i18next'
import ICU from 'i18next-icu'
import ko from '../app/i18n/messages/ko.ts'
import { createModels } from '@earendil-works/pi-ai'
import { createLitellmFetch } from '../workers/providers/litellmFetch.ts'
import { createLitellmProvider } from '../workers/providers/createLitellmProvider.ts'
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

// LiteLLM content filter rejection as the client receives it (HTTP 400).
const guardrailBody = {
  error: {
    message:
      "{'error': \"Content blocked: keyword 'test-only' detected\", 'keyword': 'test-only'}",
    type: 'None',
    param: 'None',
    code: '400',
  },
}
const request = () =>
  new Request('https://litellm.invalid/v1/chat/completions', {
    method: 'POST',
    body: JSON.stringify({ model: 'talk', messages: [] }),
  })
const config = () => ({
  baseUrl: 'https://models.example.test/v1',
  apiKey: 'sk-test',
})
const createFetch = (send) => createLitellmFetch(config, send)
const createRegistry = (litellmFetch) => {
  const registry = createModels({
    authContext: { env: async () => undefined, fileExists: async () => false },
  })
  registry.setProvider(createLitellmProvider(litellmFetch))
  return registry
}

test('only documented policy signals are classified, never generic status codes, dates or topic words', () => {
  for (const error of [
    guardrailBody,
    JSON.stringify(guardrailBody),
    new Error("400 Content blocked: keyword 'test-only' detected"),
    { cause: { code: SERVICE_POLICY_CODE } },
    `403 ${SERVICE_POLICY_CODE}`,
  ])
    assert.equal(isGatewayPolicyBlock(error), true)
  for (const error of [
    '서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.',
    { status: 403, message: 'Forbidden' },
    {
      error: { message: 'Invalid model name passed in model=mix', code: '400' },
    },
    { errors: [{ code: 2016 }] },
    'Prompt blocked due to security configurations',
    { status: 429, code: 'model_cooldown' },
    '2016년 정치·선거 관련 질문',
    'content blocked by my parents',
    JSON.stringify({ status: 403, message: 'Forbidden' }),
    null,
  ])
    assert.equal(isGatewayPolicyBlock(error), false)
  const cycle = {}
  cycle.cause = cycle
  assert.equal(isGatewayPolicyBlock(cycle), false)
})

test('a gateway guardrail 400 normalizes to a non-retryable response', async () => {
  const litellmFetch = createFetch(async () =>
    Response.json(guardrailBody, { status: 400 }),
  )
  const response = await litellmFetch(request())
  assert.equal(response.status, 403)
  assert.deepEqual(await response.json(), {
    error: {
      code: SERVICE_POLICY_CODE,
      type: SERVICE_POLICY_CODE,
      message: 'service_policy_blocked',
    },
  })
})

test('successful JSON payloads and streaming responses pass through unchanged', async () => {
  for (const original of [
    Response.json({ choices: [{ message: { content: 'OK' } }] }),
    new Response('data: [DONE]\n\n', {
      headers: { 'Content-Type': 'text/event-stream' },
    }),
  ]) {
    const litellmFetch = createFetch(async () => original)
    assert.equal(await litellmFetch(request()), original)
    assert.equal(original.bodyUsed, false)
  }
})

test('unrelated 400s and 403s keep their original response and are not labeled as policy blocks', async () => {
  for (const original of [
    Response.json(
      { error: { message: 'Invalid model name passed in model=mix' } },
      { status: 400 },
    ),
    Response.json({ errors: [{ code: 2016 }] }, { status: 403 }),
  ]) {
    const litellmFetch = createFetch(async () => original)
    assert.equal(await litellmFetch(request()), original)
  }
})

test('real provider registry preserves the policy message without retry; settlement, store and UI keep safe copy', async () => {
  let calls = 0
  const litellmFetch = createFetch(async () => {
    calls++
    return Response.json(guardrailBody, { status: 400 })
  })
  const registry = createRegistry(litellmFetch)
  const result = await registry.completeSimple(
    registry.getModel('illuwa', 'talk'),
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
  assert.deepEqual(copy, {
    heading: '상담을 진행할 수 없어요.',
    description: '서비스 안전 정책에 따라 이 요청에 답변할 수 없어요.',
    retry: false,
  })
  assert.equal(copy.description.includes('test-only'), false)
})

test('child-task policy failures are normalized too, while stale settlements cannot block another conversation', () => {
  const view = deriveDebateView(
    messages([
      progressPart({
        status: 'failed',
        runStatus: 'error',
        message: "Content blocked: keyword 'test-only' detected",
      }),
    ]),
    [],
  )
  assert.equal(view.failure, 'service_policy_blocked')
  const current = deriveDebateView(messages([], 'new-submission'), [
    {
      submissionId: 'old-submission',
      outcome: 'failed',
      error: { code: SERVICE_POLICY_CODE },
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
