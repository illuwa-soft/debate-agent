import assert from 'node:assert/strict'
import test from 'node:test'
import * as v from 'valibot'
import { createResearchTools } from '../workers/agents/Researcher.ts'
import { createOrchestratorTools } from '../workers/agents/Orchestrator.ts'
import { deriveDebateView } from '../app/features/debate/debate-view.ts'
import { advocateProgress } from '../app/features/debate/advocate-progress.ts'
import {
  evidence,
  finding,
  findingPart,
  messages,
  plan,
  progressPart,
  viewPart,
} from './fixtures/debate-ui.mjs'

function harness(t, side = 'A') {
  t.mock.method(console, 'info', () => {})
  t.mock.method(console, 'error', () => {})
  const events = []
  const tools = createResearchTools(
    { mode: 'debate', runId: 'run-1', plan, evidence },
    side,
    (event) => events.push(event),
  )
  let serial = 0
  const run = async (name, input = {}, checkpoint) => {
    const tool = tools.find((entry) => entry.name === name)
    const context = {
      data: v.parse(tool.input, input),
      toolCallId: `tool-${++serial}`,
      log: { info() {}, error() {} },
      step: { do: checkpoint ?? (async (_name, compute) => compute()) },
    }
    return (await tool.run(context)).output
  }
  return { events, run }
}

test('judgment publishes its comparison focus in the existing preparation call', async (t) => {
  t.mock.method(console, 'info', () => {})
  const events = []
  const tools = createOrchestratorTools(
    { mode: 'debate', runId: 'run-1', plan, evidence },
    (entry) => events.push(entry),
  )
  const prepare = tools.find((tool) => tool.name === 'prepare_debate_judgment')
  const focus = 'A의 생산성 지표와 B의 교대 인력 제약을 비교합니다.'
  const data = v.parse(prepare.input, {
    focus,
    findings: ['A', 'B'].map((side) => ({
      status: 'finding',
      runId: 'run-1',
      side,
      finding: finding(side),
    })),
  })
  const result = await prepare.run({
    data,
    toolCallId: 'prepare',
    log: { info() {}, error() {} },
    step: {
      async do(_key, compute) {
        return compute()
      },
    },
  })
  assert.equal(result.output.findings.length, 2)
  assert.equal(events[0].message, focus)
  assert.equal(events[0].stage, 'judging')
})

test('a researcher publishes received material, its own focus and selected sources, then submission', async (t) => {
  const a = harness(t)
  await a.run('start_debate_research')
  assert.deepEqual(a.events[0].activity.sourceIds, ['source-1', 'source-2'])
  assert.equal(a.events[0].activity.step, 'received')
  assert.equal(a.events[0].activity.sourceCount, 2)
  await a.run('report_research_progress', {
    focus: '집중도와 성과 지표를 살핍니다.',
    sourceIds: ['source-1', 'source-1'],
  })
  assert.equal(a.events[1].activity.focus, '집중도와 성과 지표를 살핍니다.')
  assert.deepEqual(a.events[1].activity.sourceIds, ['source-1'])
  await a.run('submit_debate_finding', finding('A'))
  assert.equal(a.events[2].activity.step, 'submitted')
  const b = harness(t, 'B')
  await b.run('report_research_progress', {
    focus: '교대 인력과 서비스 제약을 살핍니다.',
    sourceIds: ['source-2'],
  })
  assert.equal(b.events[0].actor, 'B')
  assert.notEqual(a.events[1].activity.focus, b.events[0].activity.focus)
})

test('research reports reject unknown sources and replay the recorded activity', async (t) => {
  const h = harness(t)
  const rejected = await h.run('report_research_progress', {
    focus: '검토',
    sourceIds: ['made-up'],
  })
  assert.equal(rejected.status, 'error')
  assert.equal(h.events[0].status, 'failed')
  assert.equal(h.events[0].activity, undefined)
  let saved
  let computes = 0
  const checkpoint = async (_name, compute) => {
    if (saved) return saved
    computes++
    saved = await compute()
    return saved
  }
  const input = { focus: '재생 가능한 검토 범위', sourceIds: [] }
  await h.run('report_research_progress', input, checkpoint)
  await h.run('report_research_progress', input, checkpoint)
  assert.equal(computes, 1)
  assert.deepEqual(h.events[1], h.events[2])
})

test('shared search requests update both bubbles without pretending each advocate is searching', () => {
  const parts = [
    viewPart('plan', { plan, queries: ['생산성 연구', '교대 업무 제약'] }),
  ]
  const active = {
    type: 'dynamic-tool',
    toolName: 'mcp__web_search__execute',
    toolCallId: 'search-1',
    state: 'input-available',
    input: {},
  }
  const waiting = deriveDebateView(messages([...parts, active]), [])
  assert.deepEqual(waiting.queries, ['생산성 연구', '교대 업무 제약'])
  assert.equal(waiting.searchWork.active, 1)
  for (const side of ['A', 'B'])
    assert.equal(
      advocateProgress(waiting, side).label,
      '참고할 자료를 기다려요',
    )
  const answered = { ...active, state: 'output-available', output: {} }
  const received = deriveDebateView(messages([...parts, answered]), [])
  assert.equal(received.searchWork.responses, 1)
  assert.equal(received.searchWork.active, 0)
  const newRun = messages(
    [viewPart('plan', { plan, queries: [] }, 'run-2')],
    'new-submission',
  )
  assert.equal(
    deriveDebateView([...messages([...parts, answered]), ...newRun], [])
      .searchWork.requests,
    0,
  )
})

test('each bubble restores its milestone history and retains terminal failures', () => {
  const a = progressPart({
    activity: {
      step: 'reviewing',
      focus: 'A의 생산성 검토',
      sourceIds: ['source-1'],
      sourceCount: 1,
    },
  })
  const b = progressPart({
    actor: 'B',
    eventId: 'b',
    activity: {
      step: 'reviewing',
      focus: 'B의 인력 비용 검토',
      sourceIds: ['source-2'],
      sourceCount: 1,
    },
  })
  const board = deriveDebateView(
    messages([viewPart('evidence', { plan, evidence }), a, b, a]),
    [],
  )
  assert.equal(advocateProgress(board, 'A').events.length, 1)
  assert.equal(advocateProgress(board, 'A').activity.focus, 'A의 생산성 검토')
  assert.equal(
    advocateProgress(board, 'B').activity.focus,
    'B의 인력 비용 검토',
  )
  const failed = progressPart({
    eventId: 'a-error',
    actor: 'A',
    status: 'failed',
    runStatus: 'error',
    message: 'A 검토 실패',
  })
  const failure = deriveDebateView(
    messages([a, b, failed, findingPart('B')]),
    [],
  )
  assert.equal(advocateProgress(failure, 'A').active, false)
  assert.match(
    advocateProgress(failure, 'A').message,
    /이야기를 더 이어가기 어려워요/,
  )
  assert(
    advocateProgress(failure, 'A').events.some(
      (entry) => entry.message === 'A 검토 실패',
    ),
  )
  assert(failure.findings.B)
})
