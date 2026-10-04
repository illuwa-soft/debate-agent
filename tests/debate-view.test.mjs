import test from 'node:test'
import assert from 'node:assert/strict'
import * as v from 'valibot'
import {
  deriveDebateView,
  argumentSources,
} from '../app/features/debate/debate-view.ts'
import {
  DebateResultSchema,
  FindingSchema,
  hasValidFindingSources,
  identifyEvidence,
} from '../workers/agents/contracts.ts'
import { readDebateView } from '../workers/agents/debateView.ts'
import { createResearchTools } from '../workers/agents/Researcher.ts'
import {
  completedParts,
  evidence,
  finding,
  findingPart,
  messages,
  plan,
  progressPart,
  result,
  settled,
  viewPart,
} from './fixtures/debate-ui.mjs'

test('source identity is replay-stable and duplicate URLs use the same identity', () => {
  assert.deepEqual(identifyEvidence(evidence), evidence)
  const duplicate = identifyEvidence([
    ...evidence,
    { ...evidence[0], query: '다른 검색어' },
  ])
  assert.equal(
    duplicate[0].sources[0].sourceId,
    duplicate[1].sources[0].sourceId,
  )
})

test('citation membership rejects invented IDs and malformed values, but accepts old findings without citations', () => {
  const value = finding('A')
  assert(hasValidFindingSources(value, evidence))
  value.arguments[0].sourceIds = ['invented']
  assert.equal(hasValidFindingSources(value, evidence), false)
  assert.equal(
    v.safeParse(DebateResultSchema, {
      ...result,
      findings: [value, finding('B')],
    }).success,
    false,
  )
  value.arguments.forEach((argument) => delete argument.sourceIds)
  assert(v.safeParse(FindingSchema, value).success)
  assert(hasValidFindingSources(value, []))
  value.arguments[0].sourceIds = 'source-1'
  assert.equal(v.safeParse(FindingSchema, value).success, false)
})

test('A/B can arrive independently and replay without duplicating findings or renumbering sources', () => {
  const parts = [
    viewPart('evidence', { plan, evidence }),
    findingPart('B'),
    progressPart(),
  ]
  const first = deriveDebateView(messages(parts), [])
  assert(first.findings.B)
  assert.equal(first.findings.A, undefined)
  const next = deriveDebateView(
    messages([...parts, findingPart('A'), findingPart('B'), progressPart()]),
    [],
  )
  assert.equal(next.events.length, 1)
  assert.equal(Object.keys(next.findings).length, 2)
  assert.deepEqual(first.sources, next.sources)
  assert.deepEqual(
    argumentSources(next.findings.A.arguments[0], next.sources).map(
      (source) => source.number,
    ),
    [1],
  )
})

test('only root result plus its completed settlement completes the arena, in either arrival order', () => {
  assert.equal(
    deriveDebateView(messages(completedParts), []).phase,
    'validation',
  )
  assert.equal(
    deriveDebateView(messages(completedParts), settled).phase,
    'complete',
  )
  assert.equal(
    deriveDebateView(messages(completedParts.slice(0, -1)), settled).phase,
    'error',
  )
  assert.equal(
    deriveDebateView(messages(completedParts), settled).result.verdict.winner,
    'A',
  )
})

test('late research completion does not erase failure; final findings replace previews', () => {
  const failure = progressPart({
    status: 'failed',
    runStatus: 'error',
    message: 'A 실패',
  })
  const late = progressPart({
    eventId: 'late',
    actor: 'B',
    status: 'completed',
    timestamp: '2026-10-04T10:01:00.000Z',
  })
  assert.equal(
    deriveDebateView(
      messages([...completedParts.slice(0, -1), failure, late]),
      [],
    ).phase,
    'error',
  )
  const preview = findingPart('A')
  preview.data.finding.opening = '판정 이전의 서론'
  const board = deriveDebateView(
    messages([preview, ...completedParts]),
    settled,
  )
  assert.equal(board.findings.A.opening, result.findings[0].opening)
})

test('new submissions never borrow old run data, verdicts, or settlements', () => {
  const latest = messages(
    [viewPart('plan', { plan, queries: [] }, 'run-2')],
    'submission-2',
  )
  const board = deriveDebateView(
    [...messages(completedParts), ...latest],
    settled,
  )
  assert.equal(board.runId, 'run-2')
  assert.equal(board.result, undefined)
  assert.equal(board.sources.length, 0)
  assert.equal(board.phase, 'search')
  const optimistic = { ...latest[0], submissionId: undefined }
  assert.equal(
    deriveDebateView([...messages(completedParts), optimistic], settled).result,
    undefined,
  )
})

test('channel spoofing and mismatched run IDs are not rendered', () => {
  const part = findingPart('A')
  assert.equal(
    readDebateView({ ...part, type: 'data-debate-finding-B' }),
    undefined,
  )
  assert.equal(
    readDebateView(viewPart('result', { result }, 'other-run')),
    undefined,
  )
  const board = deriveDebateView(
    messages([viewPart('evidence', { plan, evidence: [] }), findingPart('A')]),
    [],
  )
  assert.equal(board.sources.length, 0)
  assert.deepEqual(
    argumentSources(finding('A').arguments[0], board.sources),
    [],
  )
})

test('research publishes a validated finding outside its durable checkpoint before the verdict', async (t) => {
  t.mock.method(console, 'info', () => {})
  t.mock.method(console, 'error', () => {})
  let inCheckpoint = false
  const publications = []
  const task = { mode: 'debate', runId: 'run-1', plan, evidence }
  const tools = createResearchTools(
    task,
    'A',
    () => {},
    (view) => {
      assert.equal(inCheckpoint, false)
      publications.push(view)
    },
  )
  const submit = tools.find((tool) => tool.name === 'submit_debate_finding')
  const context = {
    data: finding('A'),
    toolCallId: 'finding',
    log: { info() {}, error() {} },
    step: {
      async do(_name, compute) {
        inCheckpoint = true
        const output = await compute()
        inCheckpoint = false
        return output
      },
    },
  }
  const accepted = await submit.run(context)
  assert.equal(accepted.output.status, 'finding')
  assert.equal(publications[0].kind, 'finding')
  assert.equal(publications[0].side, 'A')
  context.data.arguments[0].sourceIds = ['invented']
  assert.equal((await submit.run(context)).output.status, 'error')
  assert.equal(publications.length, 1)
})
