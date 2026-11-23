import test from 'node:test'
import assert from 'node:assert/strict'
import { moderatorWork } from '../app/features/debate/moderator-work.ts'
import { deriveDebateView } from '../app/features/debate/debate-view.ts'
import { messages } from './fixtures/debate-ui.mjs'

const request = {
  type: 'dynamic-tool',
  toolName: 'web_search',
  toolCallId: 'request-1',
  state: 'input-available',
  input: { code: 'PRIVATE CODE: never show this' },
}

test('moderator journal updates existing requests rather than inventing or duplicating work', () => {
  assert.equal(moderatorWork([request]).entries[0].state, 'working')
  const response = {
    ...request,
    state: 'output-available',
    output: JSON.stringify([
      { query: '생산성과 근무 시간', results: [{ title: 'result' }] },
    ]),
  }
  const work = moderatorWork([request, response])
  assert.equal(work.entries.length, 1)
  assert.equal(work.entries[0].state, 'done')
  assert.equal(work.entries[0].details[0].query, '생산성과 근무 시간')
  assert.equal(work.entries[0].details[0].message, 'searchReport.found')
  assert.equal(work.entries[0].details[0].count, 1)
  assert(!JSON.stringify(work).includes('PRIVATE CODE'))
})

test('Code Mode query errors are visible even when HTTP/tool transport succeeded, without raw secrets', () => {
  const response = {
    ...request,
    state: 'output-available',
    output: JSON.stringify([
      {
        query: '주 4일제',
        error: 'API failed: 500 No results found. Bearer private-token',
      },
    ]),
  }
  const view = deriveDebateView(messages([response]), [])
  assert.equal(view.searchWork.failures, 1)
  assert.equal(view.moderator.entries[0].state, 'error')
  assert.equal(
    view.moderator.entries[0].details[0].message,
    'searchReport.empty',
  )
  assert(!view.moderator.entries[0].details[0].message.includes('500'))
  assert(!JSON.stringify(view.moderator).includes('private-token'))
})

test('public progress text is streamed, while user input, reasoning and JSON control output are excluded', () => {
  assert.equal(
    deriveDebateView(messages([request]), []).moderator.note,
    undefined,
  )
  const publicText = {
    type: 'text',
    text: '검색 결과가 없어 요청한 근거의 한계를 정리하고 있습니다.',
    state: 'streaming',
  }
  const reasoning = {
    type: 'reasoning',
    text: 'PRIVATE REASONING',
    state: 'streaming',
  }
  const view = deriveDebateView(messages([publicText, reasoning, request]), [])
  assert.equal(view.moderator.note, publicText.text)
  assert.equal(view.moderator.streaming, true)
  assert(!JSON.stringify(view.moderator).includes('PRIVATE REASONING'))
  assert.equal(
    moderatorWork([
      { type: 'text', text: '{"internal":"packet"}', state: 'done' },
    ]).note,
    undefined,
  )
})

test('unrecognized or oversized responses do not become made-up result counts', () => {
  const work = moderatorWork([
    { ...request, state: 'output-available', output: { arbitrary: 'data' } },
  ])
  assert.deepEqual(work.entries[0].details, [])
  assert.equal(
    moderatorWork([
      { ...request, state: 'output-available', output: 'x'.repeat(200001) },
    ]).entries[0].details.length,
    0,
  )
  assert.equal(
    moderatorWork([{ ...request, toolName: 'toString' }]).entries.length,
    0,
  )
})

test('root validation failures are marked as errors rather than successful responses', () => {
  const work = moderatorWork([
    {
      ...request,
      toolName: 'validate_debate_result',
      state: 'output-available',
      output: JSON.stringify({
        status: 'error',
        code: 'INVALID_OUTPUT',
        message: 'Invalid length',
      }),
    },
  ])
  assert.equal(work.entries[0].state, 'error')
  assert.equal(work.entries[0].title, '위임 결과와 근거 검증')
})
