import assert from 'node:assert/strict'
import test from 'node:test'
import { createRequire } from 'node:module'
import * as v from 'valibot'
import {
  DebateEventSchema,
  DebateProgressSchema,
  DebateResultSchema,
  EvidenceSchema,
  FindingSchema,
  PlanSchema,
} from '../workers/agents/contracts.ts'
import { sanitizeError } from '../workers/observability/sanitizeError.ts'
import { createOrchestratorTools } from '../workers/agents/Orchestrator.ts'
import { createResearchTools } from '../workers/agents/Researcher.ts'
import { createMainDebateTools } from '../workers/agents/delegation.ts'
import { createProgressReader } from '../workers/agents/client.ts'
import { summarizeRuntimeEvent } from '../workers/agents/telemetry.ts'

const require = createRequire(import.meta.resolve('@flue/runtime'))
const { toJsonSchema } = require('@valibot/to-json-schema')
const readDebateProgress = createProgressReader({
  dataPartName: 'debate-progress',
  eventSchema: DebateEventSchema,
})
const plan = {
  topic: '원격 근무',
  stances: ['원격 근무 확대', '사무실 근무 유지'],
}
const finding = (stance) => ({
  stance,
  opening: '서론',
  closing: '결론',
  arguments: [1, 2, 3].map((n) => ({
    point: `${stance} 논거 ${n}`,
    reasoning: '가정에 근거한 추론',
  })),
})
const verdict = {
  winner: 'B',
  decisiveArgument: 2,
  opposingArgument: 3,
  explanation: '논거 비교',
  summaryA: 'A 요약',
  summaryB: 'B 요약',
  limitations: '외부 근거 없음',
}

function fixture(t) {
  t.mock.method(console, 'info', () => {})
  t.mock.method(console, 'error', () => {})
  let state = null,
    serial = 0
  const events = []
  const publish = (event) => events.push(event)
  const main = () =>
    createMainDebateTools(
      state,
      (next) => {
        state = next
      },
      publish,
    )
  const ctx = () => ({
    toolCallId: `test-${++serial}`,
    log: { info() {}, error() {} },
    step: {
      async do(_name, fn) {
        return JSON.parse(JSON.stringify(await fn()))
      },
    },
  })
  const call = async (tools, name, data = {}, context = ctx()) => {
    const tool = tools.find((tool) => tool.name === name)
    return (await tool.run({ ...context, data: v.parse(tool.input, data) }))
      .output
  }
  const begin = async (search = 'skip') => {
    const task = await call(main(), 'begin_debate', {
      topic: plan.topic,
      search,
    })
    const tools = createOrchestratorTools(task, publish)
    const result = await call(tools, 'submit_debate_plan', {
      plan,
      queries: search === 'skip' ? [] : ['근거', '반례'],
    })
    await call(main(), 'validate_debate_result', {
      runId: task.runId,
      result: JSON.stringify(result),
    })
    return { task: state.task, result }
  }
  return { events, publish, main, ctx, call, begin, state: () => state }
}

test('every debate tool uses native durable checkpoints without a harness; schemas remain Gemini-compatible', async (t) => {
  const f = fixture(t)
  const planning = {
    mode: 'plan',
    runId: 'run',
    topic: plan.topic,
    search: 'request',
  }
  const debate = { mode: 'debate', runId: 'run', plan, evidence: [] }
  function check(node) {
    if (!node || typeof node !== 'object') return
    if (node.type === 'array') {
      assert.equal(Array.isArray(node.items), false)
      assert.ok(node.items)
    }
    Object.values(node).forEach(check)
  }
  for (const tool of [
    ...f.main(),
    ...createOrchestratorTools(planning, f.publish),
    ...createOrchestratorTools(debate, f.publish),
    ...createResearchTools(debate, 'A', f.publish),
  ]) {
    assert.equal(tool.durable, true, tool.name)
    assert.notEqual(tool.harness, true, tool.name)
    check(toJsonSchema(tool.input, { errorMode: 'ignore' }))
  }
  assert.throws(() =>
    v.parse(PlanSchema, { ...plan, stances: ['A', 'B', 'C'] }),
  )
  assert.throws(() =>
    v.parse(FindingSchema, { ...finding('A'), arguments: [] }),
  )
})

test('validated child packets carry all context and verdict quotations are derived from those packets', async (t) => {
  const f = fixture(t)
  const { task } = await f.begin()
  const results = []
  for (const [index, side] of ['A', 'B'].entries()) {
    const tools = createResearchTools(task, side, f.publish)
    assert.deepEqual(await f.call(tools, 'start_debate_research'), {
      topic: plan.topic,
      stance: plan.stances[index],
      evidence: [],
    })
    results.push(
      await f.call(
        tools,
        'submit_debate_finding',
        finding(plan.stances[index]),
      ),
    )
  }
  const tools = createOrchestratorTools(task, f.publish)
  await f.call(tools, 'prepare_debate_judgment', { findings: results })
  const result = await f.call(tools, 'submit_debate_verdict', {
    findings: results,
    verdict,
  })
  assert.equal(result.status, 'complete')
  assert.equal(result.decisivePoint, results[1].finding.arguments[1].point)
  const accepted = await f.call(f.main(), 'validate_debate_result', {
    runId: task.runId,
    result: JSON.stringify(result),
  })
  assert.equal(v.parse(DebateResultSchema, accepted).status, 'complete')
  assert.deepEqual(f.state().result, accepted)
  assert.ok(
    f.events.some(
      (event) => event.actor === 'A' && event.status === 'completed',
    ),
  )
  assert.ok(
    f.events.some(
      (event) => event.actor === 'B' && event.status === 'completed',
    ),
  )
})

test('native step replay restores root writes/events after a crash between checkpoint and tool commit', async (t) => {
  const f = fixture(t)
  const memo = new Map()
  let evaluations = 0,
    interrupt = true
  const ctx = {
    ...f.ctx(),
    step: {
      async do(name, fn) {
        if (!memo.has(name)) {
          evaluations++
          memo.set(name, JSON.parse(JSON.stringify(await fn())))
        }
        if (interrupt) {
          interrupt = false
          throw new Error('simulated process interruption')
        }
        return memo.get(name)
      },
    },
  }
  await assert.rejects(
    () =>
      f.call(
        f.main(),
        'begin_debate',
        { topic: plan.topic, search: 'skip' },
        ctx,
      ),
    /interruption/,
  )
  assert.equal(f.state(), null)
  assert.equal(f.events.length, 0)
  const result = await f.call(
    f.main(),
    'begin_debate',
    { topic: plan.topic, search: 'skip' },
    ctx,
  )
  assert.equal(evaluations, 1)
  assert.equal(f.state().task.runId, result.runId)
  assert.equal(f.events[0].eventId, memo.get('planning-task').event.eventId)
})

test('a research checkpoint is independent of root state and replays the exact receipt and timestamp', async (t) => {
  const f = fixture(t)
  const { task } = await f.begin()
  const memo = new Map()
  let evaluations = 0
  const context = {
    ...f.ctx(),
    step: {
      async do(name, fn) {
        if (!memo.has(name)) {
          evaluations++
          memo.set(name, JSON.parse(JSON.stringify(await fn())))
        }
        return memo.get(name)
      },
    },
  }
  const first = await f.call(
    createResearchTools(task, 'A', f.publish),
    'submit_debate_finding',
    finding(plan.stances[0]),
    context,
  )
  const firstEvent = f.events.at(-1)
  const second = await f.call(
    createResearchTools(structuredClone(task), 'A', f.publish),
    'submit_debate_finding',
    finding('changed'),
    context,
  )
  assert.deepEqual(second, first)
  assert.deepEqual(f.events.at(-1), firstEvent)
  assert.equal(evaluations, 1)
  assert.equal(
    f.state().result,
    undefined,
    'child does not write root business state',
  )
})

test('wrong-side/cross-run findings are rejected and original failure details survive the root', async (t) => {
  const f = fixture(t)
  const { task } = await f.begin()
  const failure = await f.call(
    createResearchTools(task, 'A', f.publish),
    'submit_debate_finding',
    finding('wrong'),
  )
  assert.equal(failure.code, 'STANCE_MISMATCH')
  const result = await f.call(f.main(), 'validate_debate_result', {
    runId: task.runId,
    result: JSON.stringify(failure),
  })
  assert.deepEqual(result, failure)
  const findings = ['A', 'B'].map((side, index) => ({
    status: 'finding',
    runId: 'other-run',
    side,
    finding: finding(plan.stances[index]),
  }))
  const rejected = await f.call(
    createOrchestratorTools(task, f.publish),
    'submit_debate_verdict',
    { findings, verdict },
  )
  assert.equal(rejected.code, 'INVALID_INPUT')
})

test('search errors are preserved; exact requested query results are required before resuming', async (t) => {
  const f = fixture(t)
  const { task } = await f.begin('request')
  const resumed = await f.call(f.main(), 'provide_debate_evidence', {
    runId: task.runId,
    evidence: [
      { query: '근거', status: 'error', sources: [] },
      { query: '반례', status: 'empty', sources: [] },
    ],
  })
  assert.equal(resumed.mode, 'debate')
  assert.equal(resumed.evidence[0].status, 'error')
  assert.deepEqual(f.state().task, resumed)
  const repeat = await f.call(f.main(), 'provide_debate_evidence', {
    runId: task.runId,
    evidence: [],
  })
  assert.equal(repeat.code, 'INVALID_INPUT')
  assert.throws(() =>
    v.parse(EvidenceSchema, { query: '근거', status: 'found', sources: [] }),
  )
})

test('FE reads per-stage durable data parts and runtime summaries exclude sensitive bodies', async (t) => {
  const f = fixture(t)
  await f.begin()
  const snapshot = v.parse(DebateProgressSchema, {
    version: 1,
    events: [f.events[0]],
  })
  assert.deepEqual(
    readDebateProgress({
      type: 'data-part',
      name: 'debate-progress-planning-main',
      data: snapshot,
    }),
    snapshot.events,
  )
  assert.deepEqual(
    readDebateProgress({
      type: 'data-debate-progress-planning-main',
      data: snapshot,
    }),
    snapshot.events,
  )
  assert.match(sanitizeError('password=hello'), /REDACTED/)
  const summary = summarizeRuntimeEvent({
    type: 'tool',
    toolName: 'task',
    toolCallId: 'call-1',
    conversationId: 'conv-1',
    taskId: 'task-1',
    isError: true,
    durationMs: 25,
    args: { prompt: 'private prompt' },
    result: 'private result',
    errorInfo: { type: 'upstream', message: 'failed Bearer confidential' },
  })
  assert.equal(summary.taskId, 'task-1')
  assert.doesNotMatch(JSON.stringify(summary), /private|confidential/)
})
