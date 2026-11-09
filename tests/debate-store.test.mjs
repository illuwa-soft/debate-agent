import test from 'node:test'
import assert from 'node:assert/strict'
import { createDebateStore } from '../app/features/debate/debate-store.ts'
import { deriveDebateView } from '../app/features/debate/debate-view.ts'
import { completedParts, messages, settled } from './fixtures/debate-ui.mjs'
import { consultationRetryAt } from '../app/features/debate/consultation-error.ts'

test('route stores isolate drafts, sources, and sessions across SSR requests', () => {
  const first = createDebateStore('first')
  const second = createDebateStore('second')
  first.getState().setInput('첫 번째 질문')
  first.getState().sync({
    conversationId: 'first',
    view: deriveDebateView(messages(completedParts), settled),
    status: 'idle',
  })
  first.getState().openSource('source-1')
  assert.equal(second.getState().input, '')
  assert.equal(second.getState().view.sources.length, 0)
  assert.equal(second.getState().selection, undefined)
  assert.deepEqual(first.getState().selection, {
    runId: 'run-1',
    sourceId: 'source-1',
  })
})

test('admission stays busy until settlement; restart ignores late old-session updates', async () => {
  const store = createDebateStore('current')
  let sends = 0
  store.getState().connect(async () => {
    sends++
  })
  store.getState().setInput('  주제  ')
  await store.getState().submit()
  assert.equal(store.getState().busy, true)
  assert.equal(store.getState().topic, '주제')
  await store.getState().submit()
  store.getState().restart()
  assert.equal(store.getState().conversationId, 'current')
  assert.equal(sends, 1)
  const view = deriveDebateView(messages(completedParts), settled)
  store.getState().sync({ conversationId: 'current', view, status: 'idle' })
  assert.equal(store.getState().busy, false)
  store.getState().restart()
  assert.notEqual(store.getState().conversationId, 'current')
  store
    .getState()
    .sync({ conversationId: 'current', view, status: 'streaming' })
  assert.equal(store.getState().view.result, undefined)
  assert.equal(store.getState().busy, false)
  assert.equal(store.getState().input, '')
})

test('failed send preserves the draft and a stale bridge cleanup cannot disconnect a newer sender', async () => {
  const store = createDebateStore('current')
  const oldDisconnect = store.getState().connect(async () => {})
  const failing = async () => {
    throw new Error('네트워크 오류')
  }
  store.getState().connect(failing)
  oldDisconnect()
  assert.equal(store.getState().sender, failing)
  store.getState().setInput('보존할 입력')
  await store.getState().submit()
  assert.equal(store.getState().input, '보존할 입력')
  assert.equal(store.getState().busy, false)
  assert.equal(store.getState().board.phase, 'error')
  assert.equal(store.getState().error, '네트워크 오류')
})

test('quota admission preserves retry time and editable draft without treating supplier 429 as consultation limit', async () => {
  const retryAt = '2026-11-10T01:00:00.000Z'
  const cause = Object.assign(new Error('quota'), {
    status: 429,
    body: { error: { code: 'consultation_limit', retryAt } },
  })
  const store = createDebateStore('current')
  store.getState().connect(async () => {
    throw cause
  })
  store.getState().setInput('보존할 고민')
  await store.getState().submit()
  assert.equal(store.getState().quotaRetryAt, retryAt)
  assert.equal(store.getState().startedAt, undefined)
  assert.equal(store.getState().input, '보존할 고민')
  assert.equal(store.getState().busy, false)
  assert.equal(
    consultationRetryAt({
      status: 429,
      body: { error: { code: 'model_cooldown', retryAt } },
    }),
    undefined,
  )
  assert.equal(
    consultationRetryAt({
      status: 429,
      body: { error: { code: 'consultation_limit', retryAt: 'bad' } },
    }),
    undefined,
  )
  store.getState().restart()
  assert.equal(store.getState().quotaRetryAt, undefined)
})
